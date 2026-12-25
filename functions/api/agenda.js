// Calendário de tudo que acontece e atendimentos agendados.
// GET  /api/agenda?de=AAAA-MM-DD&ate=AAAA-MM-DD[&alunoId=]   eventos do período (até 93 dias).
//        treinador: todos os alunos dele (ou um, com alunoId) · aluno: só os dele.
// POST /api/agenda?acao=criar        (treinador) { titulo, inicio (ISO), tipo?, alunoId?, paraTodos?, local?, avisar?, duracaoMin?, repete?: 'semanal', ate?, obs? }
//        tipo: atendimento (padrão) | aula | aula_grupo | avaliacao (pede aluno) | evento (sem aluno vale para todos) | outro.
//        paraTodos: aparece para todos os alunos do personal (só sem aluno específico). avisar (padrão sim): manda aviso ao aluno / aos alunos.
// POST /api/agenda?acao=atualizar    (treinador) { id, ...campos } · status: agendado | feito | cancelado
// POST /api/agenda?acao=excluir      (treinador) { id }
// Vagas e lista de espera (só eventos para todos): criar/atualizar aceitam { vagas } (1 a 500, null tira o limite).
// GET  /api/agenda?inscritos=1&agendaId=&ocorrencia=   (treinador) quem está confirmado e quem espera, em ordem de chegada.
// POST /api/agenda?acao=inscrever    (aluno) { agendaId, ocorrencia }  → { situacao: 'confirmada' | 'espera' }
// POST /api/agenda?acao=desistir     (aluno) { agendaId, ocorrencia }  libera a vaga e promove o primeiro da espera
// POST /api/agenda?acao=remover      (treinador) { agendaId, ocorrencia, alunoId }

const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth, assertAlunoDoTreinador, requireRole } = require('../lib/auth-server');
const { eventosDeCorrida } = require('../lib/agenda-corrida');
const { eventosDoPeriodo, dataValida, hojeBR, diaDe, somarDias, diasEntre, TIPOS_AGENDA } = require('../lib/agenda');
const { tipoDe, compromissosDoTipo } = require('../lib/tipo-aluno');

// Cada tipo de aluno tem os seus compromissos: atendimento é do presencial, sessão é da consultoria e aula avulsa é de qualquer um.
const MENSAGEM_COMPROMISSO = {
  consultoria: { atendimento: 'Aluno de consultoria não tem atendimento presencial: marque uma sessão (ou uma aula avulsa, se ele comprou).' },
  avulso: { atendimento: 'Aluno avulso compra aulas: marque uma aula avulsa.', sessao: 'Sessão é de aluno de consultoria. Para aluno avulso marque uma aula avulsa.' },
  presencial: { sessao: 'Sessão é de aluno de consultoria. Para aluno presencial marque um atendimento.' },
};
const { notificarAluno, notificarVarios } = require('../lib/notificar');
const { inscrever, sair, ajustarVagas, inscritosDaOcorrencia, anexarVagas } = require('../lib/vagas');

const erro = (status, msg) => Object.assign(new Error(msg), { status });
const UUID = /^[A-Za-z0-9_-]{1,60}$/; // formato do id; quem não é do personal cai no 404 da conferência de dono

function lerCampos(b, { parcial = false } = {}) {
  const c = {};
  if (!parcial || b.titulo !== undefined) {
    const t = String(b.titulo || '').trim();
    if (!t || t.length > 80) throw erro(400, 'Dê um título de até 80 letras.');
    c.titulo = t;
  }
  if (!parcial || b.inicio !== undefined) {
    const t = Date.parse(b.inicio);
    if (Number.isNaN(t)) throw erro(400, 'Escolha o dia e a hora.');
    if (t < Date.parse('2020-01-01') || t > Date.now() + 2 * 365 * 86400000) throw erro(400, 'Data fora do intervalo permitido.');
    c.inicio = new Date(t).toISOString();
  }
  if (b.duracaoMin !== undefined) {
    const d = Number(b.duracaoMin);
    if (!Number.isInteger(d) || d < 5 || d > 600) throw erro(400, 'A duração vai de 5 a 600 minutos.');
    c.duracao_min = d;
  }
  if (b.repete !== undefined) {
    if (!['nenhuma', 'semanal'].includes(b.repete)) throw erro(400, 'Repetição inválida.');
    c.repete = b.repete;
  }
  if (b.ate !== undefined) {
    if (b.ate !== null && !dataValida(b.ate)) throw erro(400, 'Data final inválida.');
    c.ate = b.ate;
  }
  if (b.local !== undefined) {
    const l = b.local === null ? null : String(b.local).trim().slice(0, 80);
    c.local = l || null;
  }
  if (b.vagas !== undefined) {
    if (b.vagas !== null && (!Number.isInteger(b.vagas) || b.vagas < 1 || b.vagas > 500)) throw erro(400, 'As vagas vão de 1 a 500.');
    c.vagas = b.vagas;
  }
  if (b.obs !== undefined) {
    const o = b.obs === null ? null : String(b.obs).trim().slice(0, 300);
    c.obs = o || null;
  }
  if (b.status !== undefined) {
    if (!['agendado', 'feito', 'cancelado'].includes(b.status)) throw erro(400, 'Situação inválida.');
    c.status = b.status;
  }
  return c;
}

// Título do aviso para quem recebe, de acordo com o que foi marcado.
const AVISO_DO_TIPO = {
  atendimento: 'Atendimento marcado',
  sessao: 'Sessão de consultoria marcada',
  aula: 'Aula marcada',
  aula_grupo: 'Aula em grupo marcada',
  avaliacao: 'Avaliação física marcada',
  evento: 'Novo evento',
  outro: 'Compromisso marcado',
};

const horaBR = (iso) => new Date(Date.parse(iso) - 3 * 3600 * 1000).toISOString().slice(11, 16);
const diaBR = (iso) => {
  const d = diaDe(iso);
  return `${d.slice(8, 10)}/${d.slice(5, 7)}`;
};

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

    if (req.method === 'GET') {
      const hoje = hojeBR();
      if (req.query.inscritos) {
        requireRole(auth, 'treinador');
        if (!UUID.test(String(req.query.agendaId || ''))) throw erro(400, 'Evento inválido.');
        const inscritos = await inscritosDaOcorrencia(supabase, { treinadorId: auth.treinadorId, agendaId: req.query.agendaId, ocorrencia: req.query.ocorrencia });
        res.status(200).json({ inscritos });
        return;
      }
      const de = req.query.de || `${hoje.slice(0, 8)}01`;
      const ate = req.query.ate || somarDias(`${hoje.slice(0, 8)}01`, 31).slice(0, 8) + '01';
      if (!dataValida(de) || !dataValida(ate) || ate < de) throw erro(400, 'Período inválido.');
      if (diasEntre(de, ate) > 93) throw erro(400, 'Peça no máximo 93 dias por vez.');
      let alunoId = auth.role === 'aluno' ? auth.alunoId : null;
      if (auth.role === 'treinador' && req.query.alunoId) {
        if (!UUID.test(String(req.query.alunoId))) throw erro(400, 'Aluno inválido.');
        await assertAlunoDoTreinador(supabase, auth.treinadorId, req.query.alunoId);
        alunoId = req.query.alunoId;
      }
      const eventos = await eventosDoPeriodo(supabase, { papel: auth.role, treinadorId: auth.treinadorId, alunoId, de, ate });
      // Corridas: as feitas e as do plano (o aluno só vê a semana liberada). Uma falha aqui não derruba o calendário.
      try {
        eventos.push(...(await eventosDeCorrida(supabase, { papel: auth.role, treinadorId: auth.treinadorId, alunoId, de, ate, hoje })));
        eventos.sort((a, b) => (a.quando < b.quando ? -1 : a.quando > b.quando ? 1 : 0));
      } catch (e) {
        console.error('Falha ao juntar as corridas na agenda:', e.message);
      }
      await anexarVagas(supabase, eventos, { alunoId: auth.role === 'aluno' ? auth.alunoId : null });
      res.status(200).json({ de, ate, hoje, eventos });
      return;
    }

    const acao = req.query.acao;
    const b = req.body || {};

    // O aluno entra e sai da lista de um evento com vagas.
    if (auth.role === 'aluno') {
      if (acao !== 'inscrever' && acao !== 'desistir') throw erro(403, 'Acesso negado.');
      if (!UUID.test(String(b.agendaId || ''))) throw erro(400, 'Evento inválido.');
      const { data: aluno, error: eAluno } = await supabase.from('alunos').select('id, treinador_id, status, regras').eq('id', auth.alunoId).maybeSingle();
      if (eAluno) throw eAluno;
      if (!aluno) throw erro(404, 'Aluno não encontrado.');
      if (acao === 'desistir') {
        const r = await sair(supabase, { treinadorId: aluno.treinador_id, agendaId: b.agendaId, ocorrencia: b.ocorrencia, alunoId: aluno.id });
        res.status(200).json({ success: true, ...r });
        return;
      }
      const { data: treinador, error: eTreinador } = await supabase.from('treinadores').select('id, regras').eq('id', aluno.treinador_id).maybeSingle();
      if (eTreinador) throw eTreinador;
      const r = await inscrever(supabase, { aluno, treinador, agendaId: b.agendaId, ocorrencia: b.ocorrencia });
      res.status(200).json({ success: true, ...r });
      return;
    }

    requireRole(auth, 'treinador');

    if (acao === 'remover') {
      if (!UUID.test(String(b.agendaId || '')) || !UUID.test(String(b.alunoId || ''))) throw erro(400, 'Inscrição inválida.');
      await assertAlunoDoTreinador(supabase, auth.treinadorId, b.alunoId);
      const r = await sair(supabase, { treinadorId: auth.treinadorId, agendaId: b.agendaId, ocorrencia: b.ocorrencia, alunoId: b.alunoId });
      res.status(200).json({ success: true, ...r });
      return;
    }

    if (acao === 'criar') {
      const campos = lerCampos(b);
      const tipo = b.tipo === undefined || b.tipo === null ? 'atendimento' : String(b.tipo);
      const regra = TIPOS_AGENDA[tipo];
      if (!regra) throw erro(400, 'Tipo de compromisso inválido.');
      campos.tipo = tipo;
      if (b.alunoId) {
        if (!UUID.test(String(b.alunoId))) throw erro(400, 'Aluno inválido.');
        await assertAlunoDoTreinador(supabase, auth.treinadorId, b.alunoId);
        campos.aluno_id = b.alunoId;
        if (tipo === 'atendimento' || tipo === 'sessao' || tipo === 'aula') {
          const { data: dono } = await supabase.from('alunos').select('tipo').eq('id', b.alunoId).maybeSingle();
          const tipoAluno = tipoDe(dono);
          if (!compromissosDoTipo(tipoAluno).includes(tipo)) throw erro(400, (MENSAGEM_COMPROMISSO[tipoAluno] || {})[tipo] || 'Este compromisso não vale para o tipo do aluno.');
        }
      } else if (regra.aluno === 'sim') {
        throw erro(400, `Escolha o aluno: ${regra.rotulo.toLowerCase()} é sempre de um aluno.`);
      }
      // Para todos os alunos: só sem aluno específico. Evento e aula em grupo sem aluno valem para todos, a não ser que o personal diga que não.
      const quer = b.paraTodos === undefined || b.paraTodos === null ? (tipo === 'evento' || tipo === 'aula_grupo') && !campos.aluno_id : b.paraTodos === true;
      if (quer && campos.aluno_id) throw erro(400, 'Para todos os alunos, não escolha um aluno específico.');
      if (quer && !regra.paraTodos) throw erro(400, `${regra.rotulo} é sempre de um aluno.`);
      campos.para_todos = quer;
      if (campos.vagas && !(tipo === 'evento' && quer)) throw erro(400, 'Só evento para todos os alunos tem vagas.');
      const { data, error } = await supabase.from('agenda').insert({ ...campos, treinador_id: auth.treinadorId }).select('id').single();
      if (error) throw error;
      let avisados = 0;
      if (b.avisar !== false && Date.parse(campos.inicio) > Date.now()) {
        const aviso = {
          treinadorId: auth.treinadorId,
          titulo: AVISO_DO_TIPO[tipo],
          corpo: `${campos.titulo}: ${diaBR(campos.inicio)} às ${horaBR(campos.inicio)}${campos.local ? ` · ${campos.local}` : ''}${campos.repete === 'semanal' ? ', toda semana' : ''}.`,
          tipo: 'aula',
          caminho: '/aluno/agenda',
          regra: 'agenda_marcou',
        };
        if (campos.aluno_id) {
          await notificarAluno(supabase, { ...aviso, alunoId: campos.aluno_id }).catch(() => {});
          avisados = 1;
        } else if (quer) {
          const { data: ativos } = await supabase.from('alunos').select('id, nome, push_token').eq('treinador_id', auth.treinadorId).eq('status', 'ativo').limit(1000);
          const r = await notificarVarios(supabase, { ...aviso, alunos: ativos || [] }).catch(() => null);
          avisados = r?.avisados || 0;
        }
      }
      res.status(200).json({ success: true, id: data?.id, avisados });
      return;
    }

    if (acao === 'atualizar' || acao === 'excluir') {
      if (!UUID.test(String(b.id || ''))) throw erro(400, 'Atendimento inválido.');
      const { data: item } = await supabase.from('agenda').select('id, titulo, local, tipo, para_todos, vagas').eq('id', b.id).eq('treinador_id', auth.treinadorId).maybeSingle();
      if (!item) throw erro(404, 'Atendimento não encontrado.');
      if (acao === 'excluir') {
        const { error } = await supabase.from('agenda').delete().eq('id', b.id).eq('treinador_id', auth.treinadorId);
        if (error) throw error;
        res.status(200).json({ success: true });
        return;
      }
      const campos = lerCampos(b, { parcial: true });
      if (!Object.keys(campos).length) throw erro(400, 'Nada para atualizar.');
      if (campos.vagas && !(item.tipo === 'evento' && item.para_todos)) throw erro(400, 'Só evento para todos os alunos tem vagas.');
      const { error } = await supabase.from('agenda').update(campos).eq('id', b.id).eq('treinador_id', auth.treinadorId);
      if (error) throw error;
      // Mudou o número de vagas: quem esperava é promovido (ou volta para a espera), sem apagar ninguém.
      if (campos.vagas !== undefined && campos.vagas) await ajustarVagas(supabase, { treinadorId: auth.treinadorId, item: { ...item, ...campos, id: item.id }, vagas: campos.vagas });
      res.status(200).json({ success: true });
      return;
    }

    res.status(400).json({ error: 'acao inválida' });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message || 'Erro interno' });
  }
};
