// Falta e reposição (só funciona para o aluno que o personal deixou com essa regra ligada, em Combinados).
// GET  /api/faltas[?alunoId=]                    faltas dos últimos 120 dias e as reposições em aberto.
//        aluno: as dele · treinador: de todos os alunos (ou de um, com alunoId).
// POST /api/faltas?acao=faltar    (aluno)      { agendaId, ocorrencia (ISO), motivo?, sugestoes?: [ISO, ISO] } — "não vou poder ir",
//        com até 2 horários sugeridos para remarcar (o personal aceita um com `repor`).
// POST /api/faltas?acao=registrar (treinador)  { alunoId?, agendaId, ocorrencia, tipo?: 'avisada' | 'sem_aviso', motivo? } — o aluno faltou.
// POST /api/faltas?acao=ajustar   (treinador)  { id, reposicao: boolean } — dá ou tira o direito à reposição desta aula.
// POST /api/faltas?acao=repor     (treinador)  { id, inicio (ISO), duracaoMin?, forcar? } — marca a reposição na agenda.
// POST /api/faltas?acao=desfazer  (treinador)  { id } — apaga o registro (marcou sem querer).

const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth, requireRole } = require('../lib/auth-server');
const { hojeBR, somarDias, diaDe } = require('../lib/agenda');
const { efetivas } = require('../lib/regras');
const { ocorrenciaExiste, classificar, estadoDaFalta, limparSugestoes } = require('../lib/faltas');
const { notificarAluno, avisarTreinador } = require('../lib/notificar');
const { modoDoCompromisso, modoTemReposicao } = require('../lib/tipo-aluno');

const erro = (status, msg) => Object.assign(new Error(msg), { status });
const ID = /^[A-Za-z0-9_-]{1,60}$/;
const JANELA_DIAS = 120;

const dataBR = (dia) => `${dia.slice(8, 10)}/${dia.slice(5, 7)}`;
const horaBR = (iso) => new Date(Date.parse(iso) - 3 * 3600 * 1000).toISOString().slice(11, 16);
const primeiroNome = (n) => String(n || '').trim().split(/\s+/)[0] || 'O aluno';

// A regra de falta que vale para este aluno (a dele, senão a padrão do personal).
async function regraDeFalta(supabase, alunoId) {
  const { data: aluno } = await supabase.from('alunos').select('id, nome, treinador_id, tipo, regras').eq('id', alunoId).maybeSingle();
  if (!aluno) throw erro(404, 'Aluno não encontrado.');
  const { data: t } = await supabase.from('treinadores').select('id, regras, tolerancia_atraso_dias, gamificacao').eq('id', aluno.treinador_id).maybeSingle();
  return { aluno, regra: efetivas(t, aluno).falta };
}

// Como este compromisso trata a falta, pelo tipo do aluno e o tipo do item da agenda (lib/tipo-aluno.js). Sem regra própria, vale a presencial de sempre.
const modoDaFalta = (aluno, item) => modoDoCompromisso(aluno.tipo, item.tipo) || 'presencial';
// Falta de sessão de consultoria: só avisa e remarca. Sem prazo de reposição, sem crédito, sem regra de aviso do aluno.
const SEM_CREDITO = (c) => ({ ...c, reposicaoAte: null });

function formatar(f, agenda, nomes, hoje) {
  return {
    id: f.id,
    alunoId: f.aluno_id,
    alunoNome: nomes[f.aluno_id] || null,
    agendaId: f.agenda_id,
    titulo: (agenda[f.agenda_id] && agenda[f.agenda_id].titulo) || 'Atendimento',
    ocorrencia: new Date(f.ocorrencia).toISOString(),
    tipo: f.tipo,
    origem: f.origem,
    motivo: f.motivo || null,
    // Horários que o aluno sugeriu para remarcar (só os que ainda não passaram).
    sugestoes: (Array.isArray(f.sugestoes) ? f.sugestoes : []).filter((s) => Date.parse(s) > Date.now()),
    reposicaoAte: f.reposicao_ate ? String(f.reposicao_ate).slice(0, 10) : null,
    reposicaoAgendaId: f.reposicao_agenda_id || null,
    estado: estadoDaFalta(f, hoje),
  };
}

module.exports = async (req, res) => {
  if (req.method !== 'GET' && req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.status(500).json({ error: 'Supabase não configurado' });
    return;
  }

  try {
    const auth = await verifyRequestAuth(req, supabase);
    requireRole(auth, 'aluno', 'treinador');
    const hoje = hojeBR();

    if (req.method === 'GET') {
      const desde = new Date(Date.now() - JANELA_DIAS * 86400000).toISOString();
      let q = supabase.from('agenda_faltas').select('*').gte('ocorrencia', desde);
      if (auth.role === 'aluno') q = q.eq('aluno_id', auth.alunoId);
      else {
        q = q.eq('treinador_id', auth.treinadorId);
        if (req.query.alunoId) {
          if (!ID.test(String(req.query.alunoId))) throw erro(400, 'Aluno inválido.');
          q = q.eq('aluno_id', req.query.alunoId);
        }
      }
      const { data, error } = await q.order('ocorrencia', { ascending: false }).limit(300);
      if (error) throw error;
      const linhas = data || [];
      const agenda = {};
      const nomes = {};
      if (linhas.length) {
        const { data: ag } = await supabase.from('agenda').select('id, titulo').in('id', [...new Set(linhas.map((l) => l.agenda_id))]);
        for (const a of ag || []) agenda[a.id] = a;
        if (auth.role === 'treinador') {
          const { data: als } = await supabase.from('alunos').select('id, nome').in('id', [...new Set(linhas.map((l) => l.aluno_id))]);
          for (const a of als || []) nomes[a.id] = a.nome;
        }
      }
      const faltas = linhas.map((l) => formatar(l, agenda, nomes, hoje));
      res.status(200).json({ hoje, faltas, abertas: faltas.filter((f) => f.estado === 'aberta').length });
      return;
    }

    const acao = req.query.acao;
    const b = req.body || {};

    // ---- o aluno avisa que não vai ----
    if (acao === 'faltar') {
      requireRole(auth, 'aluno');
      if (!ID.test(String(b.agendaId || ''))) throw erro(400, 'Atendimento inválido.');
      const { aluno, regra } = await regraDeFalta(supabase, auth.alunoId);
      const { data: item } = await supabase.from('agenda').select('id, titulo, inicio, repete, ate, aluno_id, treinador_id, status, tipo').eq('id', b.agendaId).eq('aluno_id', auth.alunoId).maybeSingle();
      if (!item || item.status === 'cancelado') throw erro(404, 'Atendimento não encontrado.');
      const modo = modoDaFalta(aluno, item);
      if (modoTemReposicao(modo) && !regra.ativo) throw erro(403, 'Seu personal não usa o aviso de falta pelo app. Fale com ele.');
      if (!ocorrenciaExiste(item, b.ocorrencia)) throw erro(400, 'Esse horário não existe neste atendimento.');
      const quando = new Date(Date.parse(b.ocorrencia)).toISOString();
      if (Date.parse(quando) <= Date.now()) throw erro(400, 'O horário já passou. Fale com seu personal.');
      const { data: ja } = await supabase.from('agenda_faltas').select('id').eq('agenda_id', item.id).eq('ocorrencia', quando).maybeSingle();
      if (ja) throw erro(409, 'Você já avisou sobre este horário.');

      const c = modoTemReposicao(modo) ? classificar(regra, quando) : SEM_CREDITO(classificar({ ...regra, avisoHoras: 0 }, quando));
      const motivo = b.motivo ? String(b.motivo).trim().slice(0, 200) : null;
      const { sugestoes, erro: erroSugestoes } = limparSugestoes(b.sugestoes);
      if (erroSugestoes) throw erro(400, erroSugestoes);
      const { data: nova, error } = await supabase
        .from('agenda_faltas')
        .insert({ treinador_id: item.treinador_id, aluno_id: auth.alunoId, agenda_id: item.id, ocorrencia: quando, tipo: c.tipo, origem: 'aluno', motivo, reposicao_ate: c.reposicaoAte, ...(sugestoes.length ? { sugestoes } : {}) })
        .select('id')
        .single();
      if (error) throw error;
      const dia = diaDe(quando);
      await avisarTreinador(supabase, item.treinador_id, {
        regra: 't_falta',
        alunoId: auth.alunoId,
        titulo: modo === 'sessao' ? 'Aluno pede para remarcar a sessão' : 'Aluno vai faltar',
        corpo: `${primeiroNome(aluno.nome)} avisou que não vai ${modo === 'sessao' ? 'à sessão' : ''} em ${dataBR(dia)} às ${horaBR(quando)}${c.tipo === 'avisada' ? '' : ' (em cima da hora)'}${motivo ? `: ${motivo}` : '.'}${sugestoes.length ? ` Sugere ${sugestoes.map((s) => `${dataBR(diaDe(s))} às ${horaBR(s)}`).join(' ou ')}.` : ''}`,
        tipo: 'aluno_faltou',
        caminho: '/treinador/atencao',
      }).catch(() => {});
      res.status(200).json({ success: true, id: nova && nova.id, tipo: c.tipo, reposicaoAte: c.reposicaoAte, modo });
      return;
    }

    // ---- daqui para baixo, só o personal ----
    requireRole(auth, 'treinador');

    if (acao === 'registrar') {
      if (!ID.test(String(b.agendaId || ''))) throw erro(400, 'Atendimento inválido.');
      const { data: item } = await supabase.from('agenda').select('id, titulo, inicio, repete, ate, aluno_id, treinador_id, status, tipo').eq('id', b.agendaId).eq('treinador_id', auth.treinadorId).maybeSingle();
      if (!item || item.status === 'cancelado') throw erro(404, 'Atendimento não encontrado.');
      if (!item.aluno_id) throw erro(400, 'Este atendimento não tem aluno.');
      if (!ocorrenciaExiste(item, b.ocorrencia)) throw erro(400, 'Esse horário não existe neste atendimento.');
      if (b.tipo !== undefined && !['avisada', 'sem_aviso'].includes(b.tipo)) throw erro(400, 'Tipo de falta inválido.');
      const { aluno: alunoDaFalta, regra } = await regraDeFalta(supabase, item.aluno_id);
      const modo = modoDaFalta(alunoDaFalta, item);
      if (modoTemReposicao(modo) && !regra.ativo) throw erro(403, 'Ligue “Faltas e reposição” para este aluno em Combinados antes de registrar faltas.');
      const quando = new Date(Date.parse(b.ocorrencia)).toISOString();
      const { data: ja } = await supabase.from('agenda_faltas').select('id').eq('agenda_id', item.id).eq('ocorrencia', quando).maybeSingle();
      if (ja) throw erro(409, 'Esta aula já tem falta registrada.');
      const c = modoTemReposicao(modo) ? classificar(regra, quando, Date.now(), b.tipo || 'sem_aviso') : SEM_CREDITO(classificar(regra, quando, Date.now(), b.tipo || 'sem_aviso'));
      const motivo = b.motivo ? String(b.motivo).trim().slice(0, 200) : null;
      const { data: nova, error } = await supabase
        .from('agenda_faltas')
        .insert({ treinador_id: auth.treinadorId, aluno_id: item.aluno_id, agenda_id: item.id, ocorrencia: quando, tipo: c.tipo, origem: 'treinador', motivo, reposicao_ate: c.reposicaoAte })
        .select('id')
        .single();
      if (error) throw error;
      const corpo = modo === 'sessao' ? `A sessão de ${dataBR(diaDe(quando))} não aconteceu. Combine uma nova data com seu personal.` : c.reposicaoAte ? `Sua aula de ${dataBR(diaDe(quando))} virou reposição: marque com seu personal até ${dataBR(c.reposicaoAte)}.` : `A aula de ${dataBR(diaDe(quando))} foi registrada como falta.`;
      await notificarAluno(supabase, { treinadorId: auth.treinadorId, alunoId: item.aluno_id, titulo: modo === 'sessao' ? 'Sessão para remarcar' : c.reposicaoAte ? 'Reposição disponível' : 'Falta registrada', corpo, tipo: 'aula', caminho: '/aluno/agenda', regra: 'agenda_marcou' }).catch(() => {});
      res.status(200).json({ success: true, id: nova && nova.id, tipo: c.tipo, reposicaoAte: c.reposicaoAte });
      return;
    }

    if (!ID.test(String(b.id || ''))) throw erro(400, 'Falta inválida.');
    const { data: f } = await supabase.from('agenda_faltas').select('*').eq('id', b.id).eq('treinador_id', auth.treinadorId).maybeSingle();
    if (!f) throw erro(404, 'Falta não encontrada.');

    if (acao === 'desfazer') {
      const { error } = await supabase.from('agenda_faltas').delete().eq('id', f.id).eq('treinador_id', auth.treinadorId);
      if (error) throw error;
      res.status(200).json({ success: true });
      return;
    }

    if (acao === 'ajustar') {
      if (typeof b.reposicao !== 'boolean') throw erro(400, 'Informe se o aluno tem direito à reposição.');
      if (f.reposicao_agenda_id) throw erro(409, 'Esta aula já foi reposta.');
      let campos;
      if (b.reposicao) {
        const { aluno: dono, regra } = await regraDeFalta(supabase, f.aluno_id);
        const { data: orig } = await supabase.from('agenda').select('tipo').eq('id', f.agenda_id).maybeSingle();
        if (!modoTemReposicao(modoDaFalta(dono, orig || {}))) throw erro(400, 'Sessão de consultoria não tem reposição: marque uma nova sessão na agenda.');
        let ate = somarDias(diaDe(f.ocorrencia), regra.reporDias);
        if (ate < hoje) ate = somarDias(hoje, regra.reporDias); // o prazo já tinha passado: conta a partir de hoje
        campos = { reposicao_ate: ate, dispensada: false };
      } else {
        campos = { reposicao_ate: null, dispensada: true };
      }
      const { error } = await supabase.from('agenda_faltas').update(campos).eq('id', f.id).eq('treinador_id', auth.treinadorId);
      if (error) throw error;
      res.status(200).json({ success: true, reposicaoAte: campos.reposicao_ate });
      return;
    }

    if (acao === 'repor') {
      if (f.reposicao_agenda_id) throw erro(409, 'Esta aula já tem reposição marcada.');
      if (f.dispensada || !f.reposicao_ate) throw erro(400, 'Esta aula não dá direito a reposição. Dê o direito antes de marcar.');
      const t = Date.parse(b.inicio);
      if (Number.isNaN(t) || t <= Date.now()) throw erro(400, 'Escolha um dia e hora que ainda não passaram.');
      if (t > Date.now() + 2 * 365 * 86400000) throw erro(400, 'Data fora do intervalo permitido.');
      const inicio = new Date(t).toISOString();
      if (diaDe(inicio) > String(f.reposicao_ate).slice(0, 10) && b.forcar !== true) {
        throw erro(400, `O prazo da reposição vai até ${dataBR(String(f.reposicao_ate).slice(0, 10))}. Escolha uma data dentro do prazo ou confirme para marcar mesmo assim.`);
      }
      const dur = b.duracaoMin === undefined ? 60 : Number(b.duracaoMin);
      if (!Number.isInteger(dur) || dur < 5 || dur > 600) throw erro(400, 'A duração vai de 5 a 600 minutos.');
      const { data: orig } = await supabase.from('agenda').select('id, titulo').eq('id', f.agenda_id).maybeSingle();
      const titulo = `Reposição · ${((orig && orig.titulo) || 'Atendimento').slice(0, 60)}`;
      const { data: nova, error } = await supabase
        .from('agenda')
        .insert({ treinador_id: auth.treinadorId, aluno_id: f.aluno_id, titulo, inicio, duracao_min: dur, repete: 'nenhuma' })
        .select('id')
        .single();
      if (error) throw error;
      const { error: e2 } = await supabase.from('agenda_faltas').update({ reposicao_agenda_id: nova.id }).eq('id', f.id).eq('treinador_id', auth.treinadorId);
      if (e2) throw e2;
      await notificarAluno(supabase, { treinadorId: auth.treinadorId, alunoId: f.aluno_id, titulo: 'Reposição marcada', corpo: `${titulo}: ${dataBR(diaDe(inicio))} às ${horaBR(inicio)}.`, tipo: 'aula', caminho: '/aluno/agenda', regra: 'agenda_marcou' }).catch(() => {});
      res.status(200).json({ success: true, agendaId: nova.id });
      return;
    }

    res.status(400).json({ error: 'acao inválida' });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message || 'Erro interno' });
  }
};
