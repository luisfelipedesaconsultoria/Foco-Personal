// Aula ao vivo.
// GET  /api/aulas            treinador: { ativa, aulas[], semana } · aluno: { ativa, aulas[] } (as que ele fez)
// GET  /api/aulas?id=<id>    detalhe: treinador vê o ranking inteiro; o aluno só a própria posição
// POST /api/aulas?acao=iniciar    { titulo, roomCode?, meta?, aviso? } (treinador) abre a SALA da aula (preparação: alunos e braceletes se conectam
//        e conferem tudo, sem relógio); se já houver uma aberta, devolve ela. NÃO avisa ninguém por conta própria: o aviso no sininho é
//        opção do personal, aviso = { ativo: true, texto?, alunoIds? } (alunoIds ausente = todos os ativos; o texto aparece na notificação).
// POST /api/aulas?acao=comecar    { id, aviso? } (treinador) o comando de iniciar (aviso opcional de que começou, igual ao de cima): só a partir dele o relógio e a medição contam (comecouEm).
//        meta = { tipo: 'calorias'|'pontos'|'intensa', alvo }: a meta da aula (gamificação); bater a meta rende XP extra a cada aluno (lib/metas.js).
// POST /api/aulas?acao=convidar  { id, alunoIds[] } (treinador) inclui alunos escolhidos na aula (antes ou depois do comando de iniciar):
//        cada um recebe o aviso de que foi incluído e, ao tocar, entra com o bracelete dele. Só alunos ativos do próprio treinador.
// POST /api/aulas?acao=finalizar  { id } (treinador) encerra e devolve o resultado
// POST /api/aulas?acao=descartar  { id } (treinador) encerra SEM registrar: apaga a aula e as sessões dela (até 24 h depois de aberta ou fechada).
//        Os alunos que ainda estavam na aula e tentarem gravar a sessão recebem { descartada: true } e nada é salvo.
// Os totais saem das sessões de cardio gravadas com aula_id (ver lib/aulas.js).

const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth, requireRole } = require('../lib/auth-server');
const { ranking, totais, encerrarVencidas, perfilCardio } = require('../lib/aulas');
const { notificarVarios } = require('../lib/notificar');
const { lerMeta, metaGravada, avaliarMeta } = require('../lib/metas');
const { efetivas } = require('../lib/regras');

const CAMPOS_SESSAO = 'aula_id, aluno_id, xp, esforco, calorias, duracao_seg, avg_bpm, max_bpm, zonas_seg, meta_atingida';
const COLUNAS_AULA = 'id, titulo, room_code, iniciada_em, comecou_em, encerrada_em, meta';

// Segunda-feira 00:00 (Brasília) como instante.
function inicioDaSemana(agora = Date.now()) {
  const br = new Date(agora - 3 * 60 * 60 * 1000);
  const dow = (br.getUTCDay() + 6) % 7;
  return Date.UTC(br.getUTCFullYear(), br.getUTCMonth(), br.getUTCDate() - dow) + 3 * 60 * 60 * 1000;
}

// A duração conta do comando de iniciar; sala que nunca começou tem duração zero.
const duracao = (a) => (a.comecou_em ? Math.max(0, Math.round(((a.encerrada_em ? new Date(a.encerrada_em).getTime() : Date.now()) - new Date(a.comecou_em).getTime()) / 1000)) : 0);
const formatar = (a) => ({ id: a.id, titulo: a.titulo, roomCode: a.room_code, iniciadaEm: a.iniciada_em, comecouEm: a.comecou_em || null, comecou: !!a.comecou_em, encerradaEm: a.encerrada_em, ativa: !a.encerrada_em, duracaoSeg: duracao(a), meta: metaGravada(a.meta) });

// A meta da aula contra o que o aluno fez (somando as sessões dele). Bateu = alguma sessão bateu, que é o que rendeu o bônus.
function metaDoAluno(meta, a) {
  const av = avaliarMeta(meta, { calorias: a.calorias, zonasSeg: a.zonasSeg });
  if (!av) return null;
  return a.metaAtingida ? { ...av, atingida: true, pct: 100 } : { ...av, atingida: false, pct: Math.min(av.pct, 99) };
}

async function nomesDos(supabase, ids) {
  if (!ids.length) return {};
  const { data } = await supabase.from('alunos').select('id, nome, foto_url').in('id', ids);
  return Object.fromEntries((data || []).map((a) => [a.id, { nome: a.nome, fotoUrl: a.foto_url || null }]));
}

// Aviso da aula no sininho dos alunos. Só acontece se o personal pediu (aviso.ativo). `alunoIds` ausente = todos os alunos ativos.
// Devolve { avisados, push } ou { erro } quando o pedido não faz sentido.
async function avisarAlunos(supabase, treinadorId, aviso, { titulo, corpoPadrao }) {
  if (!aviso || aviso.ativo !== true) return { avisados: 0, push: 0, semAviso: true };
  const texto = String(aviso.texto || '').trim().slice(0, 240);
  const escolha = Array.isArray(aviso.alunoIds) ? [...new Set(aviso.alunoIds.map((x) => String(x)))].slice(0, 500) : null;
  if (escolha && !escolha.length) return { erro: 'Escolha ao menos um aluno para avisar.' };
  let q = supabase.from('alunos').select('id, nome, push_token').eq('treinador_id', treinadorId).eq('status', 'ativo');
  if (escolha) q = q.in('id', escolha);
  const { data: alunos, error } = await q;
  if (error) throw error;
  if (!alunos || !alunos.length) return { avisados: 0, push: 0 };
  const r = await notificarVarios(supabase, { treinadorId, alunos, titulo, corpo: texto || corpoPadrao, tipo: 'aula', caminho: '/aluno/cardio', regra: 'aula_ao_vivo' });
  return { avisados: r.avisados, push: r.push || 0 };
}

async function detalhe(supabase, aula, { completo, alunoId, podioAberto = false }) {
  const { data, error } = await supabase.from('foco_hr_sessions').select(CAMPOS_SESSAO).eq('aula_id', aula.id);
  if (error) throw error;
  const lista = ranking(data || []);
  const resumo = { ...formatar(aula), ...totais(lista) };
  if (completo) {
    const nomes = await nomesDos(supabase, lista.map((a) => a.alunoId));
    return { aula: resumo, ranking: lista.map((a) => ({ ...a, nome: nomes[a.alunoId]?.nome || 'Aluno', fotoUrl: nomes[a.alunoId]?.fotoUrl || null, meta: metaDoAluno(resumo.meta, a) })) };
  }
  const eu = lista.find((a) => a.alunoId === alunoId);
  // O pódio só vai para o aluno se o personal liberou (regra aula.podioAoAluno): primeiro nome, foto e XP dos três primeiros.
  let podio = null;
  if (podioAberto && eu) {
    const top = lista.filter((a) => a.posicao >= 1 && a.posicao <= 3);
    const nomes = await nomesDos(supabase, top.map((a) => a.alunoId));
    podio = top.map((a) => ({ posicao: a.posicao, nome: String(nomes[a.alunoId]?.nome || 'Aluno').trim().split(/\s+/)[0], fotoUrl: nomes[a.alunoId]?.fotoUrl || null, xp: a.xp, eu: a.alunoId === alunoId }));
  }
  return { podio, aula: { id: resumo.id, titulo: resumo.titulo, iniciadaEm: resumo.iniciadaEm, comecouEm: resumo.comecouEm, encerradaEm: resumo.encerradaEm, ativa: resumo.ativa, participantes: resumo.participantes, meta: resumo.meta }, eu: eu ? { ...eu, meta: metaDoAluno(resumo.meta, eu) } : null };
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
    requireRole(auth, 'treinador', 'aluno');
    const ehTreinador = auth.role === 'treinador';
    await encerrarVencidas(supabase, auth.treinadorId);

    if (req.method === 'GET') {
      const { data: abertaLinha, error: e0 } = await supabase.from('aulas').select(COLUNAS_AULA).eq('treinador_id', auth.treinadorId).is('encerrada_em', null).maybeSingle();
      if (e0) throw e0;
      const ativa = abertaLinha ? formatar(abertaLinha) : null;

      // Consulta leve (o app do aluno pergunta a cada poucos segundos se a aula ainda está aberta).
      if (req.query.ativa) {
        res.status(200).json({ ativa: ativa && { id: ativa.id, titulo: ativa.titulo, roomCode: ativa.roomCode, iniciadaEm: ativa.iniciadaEm, comecouEm: ativa.comecouEm, meta: ativa.meta } });
        return;
      }

      if (req.query.id) {
        const { data: aula, error } = await supabase.from('aulas').select(COLUNAS_AULA).eq('id', req.query.id).eq('treinador_id', auth.treinadorId).maybeSingle();
        if (error) throw error;
        if (!aula) {
          res.status(404).json({ error: 'Aula não encontrada' });
          return;
        }
        let podioAberto = false;
        if (!ehTreinador) {
          const [{ data: trein }, { data: alu }] = await Promise.all([
            supabase.from('treinadores').select('regras, tolerancia_atraso_dias, gamificacao').eq('id', auth.treinadorId).maybeSingle(),
            supabase.from('alunos').select('regras').eq('id', auth.alunoId).maybeSingle(),
          ]);
          podioAberto = !!efetivas(trein || {}, alu || {}).aula.podioAoAluno;
        }
        const d = await detalhe(supabase, aula, { completo: ehTreinador, alunoId: auth.alunoId, podioAberto });
        if (!ehTreinador && !d.eu) {
          res.status(404).json({ error: 'Aula não encontrada' });
          return;
        }
        res.status(200).json(d);
        return;
      }

      if (ehTreinador) {
        const { data: aulas, error } = await supabase.from('aulas').select(COLUNAS_AULA).eq('treinador_id', auth.treinadorId).order('iniciada_em', { ascending: false }).limit(30);
        if (error) throw error;
        const ids = (aulas || []).map((a) => a.id);
        const { data: sessoes, error: e2 } = ids.length ? await supabase.from('foco_hr_sessions').select(CAMPOS_SESSAO).in('aula_id', ids) : { data: [] };
        if (e2) throw e2;
        const rankings = new Map(ids.map((id) => [id, ranking((sessoes || []).filter((s) => s.aula_id === id))]));
        const nomes = await nomesDos(supabase, [...new Set([...rankings.values()].flatMap((l) => l.slice(0, 3).map((a) => a.alunoId)))]);
        const lista = (aulas || []).map((a) => {
          const r = rankings.get(a.id);
          return { ...formatar(a), ...totais(r), top: r.slice(0, 3).map((x) => ({ alunoId: x.alunoId, nome: nomes[x.alunoId]?.nome || 'Aluno', xp: x.xp, posicao: x.posicao })) };
        });
        const inicio = inicioDaSemana();
        const daSemana = lista.filter((a) => new Date(a.iniciadaEm).getTime() >= inicio);
        res.status(200).json({
          ativa,
          aulas: lista,
          semana: { aulas: daSemana.length, presencas: daSemana.reduce((t, a) => t + a.participantes, 0), calorias: daSemana.reduce((t, a) => t + a.calorias, 0) },
        });
        return;
      }

      // Aluno: as aulas em que ele tem sessão, com a posição dele.
      const perfil = await perfilCardio(supabase, auth.alunoId);
      const ids = Object.keys(perfil.posicoes);
      const { data: aulas, error } = ids.length ? await supabase.from('aulas').select(COLUNAS_AULA).in('id', ids).order('iniciada_em', { ascending: false }) : { data: [] };
      if (error) throw error;
      const { data: minhas } = ids.length ? await supabase.from('foco_hr_sessions').select('aula_id, calorias, duracao_seg').eq('aluno_id', auth.alunoId).in('aula_id', ids) : { data: [] };
      res.status(200).json({
        ativa: ativa ? { id: ativa.id, titulo: ativa.titulo, roomCode: ativa.roomCode, iniciadaEm: ativa.iniciadaEm, comecouEm: ativa.comecouEm, meta: ativa.meta } : null,
        perfil: { aulas: perfil.aulas, podios: perfil.podios, vitorias: perfil.vitorias },
        aulas: (aulas || []).slice(0, 20).map((a) => {
          const p = perfil.posicoes[a.id];
          const meus = (minhas || []).filter((s) => s.aula_id === a.id);
          return {
            id: a.id,
            titulo: a.titulo,
            iniciadaEm: a.iniciada_em,
            encerradaEm: a.encerrada_em,
            xp: p.xp,
            posicao: p.posicao,
            participantes: p.participantes,
            calorias: meus.reduce((t, s) => t + (s.calorias || 0), 0),
            duracaoSeg: meus.reduce((t, s) => t + (s.duracao_seg || 0), 0),
          };
        }),
      });
      return;
    }

    // POST: só o treinador abre e fecha a aula.
    requireRole(auth, 'treinador');
    const acao = req.query.acao;
    const body = req.body || {};

    if (acao === 'iniciar') {
      const { data: aberta } = await supabase.from('aulas').select(COLUNAS_AULA).eq('treinador_id', auth.treinadorId).is('encerrada_em', null).maybeSingle();
      if (aberta) {
        res.status(200).json({ aula: formatar(aberta), jaAtiva: true });
        return;
      }
      const lida = lerMeta(body.meta);
      if (lida.erro) {
        res.status(400).json({ error: lida.erro });
        return;
      }
      if (body.aviso && body.aviso.ativo === true && Array.isArray(body.aviso.alunoIds) && !body.aviso.alunoIds.length) {
        res.status(400).json({ error: 'Escolha ao menos um aluno para avisar.' });
        return;
      }
      const titulo = String(body.titulo || '').trim().slice(0, 80) || 'Aula ao vivo';
      const roomCode = typeof body.roomCode === 'string' && /^[A-Za-z0-9]{4,12}$/.test(body.roomCode) ? body.roomCode.toUpperCase() : null;
      const { data, error } = await supabase
        .from('aulas')
        .insert({ treinador_id: auth.treinadorId, titulo, room_code: roomCode, iniciada_em: new Date().toISOString(), ...(lida.meta ? { meta: lida.meta } : {}) })
        .select(COLUNAS_AULA)
        .single();
      if (error) throw error;
      // O aviso no sininho é opção do personal (aviso.ativo), com texto e destinatários dele. Sem pedido, ninguém é avisado.
      let avisados = 0;
      try {
        const r = await avisarAlunos(supabase, auth.treinadorId, body.aviso, {
          titulo: `${titulo}: sala aberta`,
          corpoPadrao: lida.meta ? 'Entre e conecte o bracelete. A aula tem meta (rende XP extra) e começa quando o personal der o comando.' : 'Entre e conecte o bracelete para conferir se está tudo pronto. A aula começa quando o personal der o comando.',
        });
        avisados = r.avisados || 0;
      } catch (err) {
        console.error('Falha ao avisar sobre a aula', err.message);
      }
      res.status(200).json({ aula: formatar(data), jaAtiva: false, avisados });
      return;
    }

    if (acao === 'convidar') {
      const { data: aula, error } = await supabase.from('aulas').select(COLUNAS_AULA).eq('id', String(body.id || '')).eq('treinador_id', auth.treinadorId).maybeSingle();
      if (error) throw error;
      if (!aula) {
        res.status(404).json({ error: 'Aula não encontrada' });
        return;
      }
      if (aula.encerrada_em) {
        res.status(400).json({ error: 'Esta aula já terminou.' });
        return;
      }
      const ids = Array.isArray(body.alunoIds) ? [...new Set(body.alunoIds.map((x) => String(x)))].slice(0, 100) : [];
      if (!ids.length) {
        res.status(400).json({ error: 'Escolha ao menos um aluno.' });
        return;
      }
      const { data: alunos, error: e1 } = await supabase.from('alunos').select('id, nome, push_token').eq('treinador_id', auth.treinadorId).eq('status', 'ativo').in('id', ids);
      if (e1) throw e1;
      if (!alunos || !alunos.length) {
        res.status(404).json({ error: 'Esses alunos não foram encontrados.' });
        return;
      }
      const rolando = !!aula.comecou_em;
      let r = { avisados: 0, push: 0 };
      try {
        r = await notificarVarios(supabase, {
          treinadorId: auth.treinadorId,
          alunos,
          titulo: rolando ? `${aula.titulo}: entre agora` : `${aula.titulo}: você foi incluído`,
          corpo: rolando ? 'Seu personal incluiu você na aula que está rolando. Toque, entre e conecte o bracelete.' : 'Seu personal incluiu você na aula. Toque, entre e conecte o bracelete; a aula começa quando ele der o comando.',
          tipo: 'aula',
          caminho: '/aluno/cardio',
          regra: 'aula_ao_vivo',
        });
      } catch (err) {
        console.error('Falha ao avisar os alunos incluídos na aula', err.message);
      }
      res.status(200).json({ convidados: alunos.map((a) => ({ id: a.id, nome: a.nome })), avisados: r.avisados, push: r.push || 0 });
      return;
    }

    if (acao === 'comecar') {
      const { data: aula, error } = await supabase.from('aulas').select(COLUNAS_AULA).eq('id', String(body.id || '')).eq('treinador_id', auth.treinadorId).maybeSingle();
      if (error) throw error;
      if (!aula) {
        res.status(404).json({ error: 'Aula não encontrada' });
        return;
      }
      if (aula.encerrada_em) {
        res.status(400).json({ error: 'Essa aula já foi encerrada.' });
        return;
      }
      // Repetir o comando não muda a hora em que a aula começou.
      if (aula.comecou_em) {
        res.status(200).json({ aula: formatar(aula), jaComecou: true });
        return;
      }
      const agora = new Date().toISOString();
      const { error: e2 } = await supabase.from('aulas').update({ comecou_em: agora }).eq('id', aula.id).is('comecou_em', null);
      if (e2) throw e2;
      // Quem já está na sala vê o relógio começar na hora. O aviso de que começou só vai se o personal pediu. Best-effort.
      let avisados = 0;
      try {
        const r = await avisarAlunos(supabase, auth.treinadorId, body.aviso, { titulo: `${aula.titulo} começou`, corpoPadrao: 'A aula começou. Entre e conecte o bracelete para contar seus pontos.' });
        avisados = r.avisados || 0;
      } catch (err) {
        console.error('Falha ao avisar que a aula começou', err.message);
      }
      res.status(200).json({ aula: formatar({ ...aula, comecou_em: agora }), jaComecou: false, avisados });
      return;
    }

    if (acao === 'finalizar') {
      const { data: aula, error } = await supabase.from('aulas').select(COLUNAS_AULA).eq('id', String(body.id || '')).eq('treinador_id', auth.treinadorId).maybeSingle();
      if (error) throw error;
      if (!aula) {
        res.status(404).json({ error: 'Aula não encontrada' });
        return;
      }
      let atual = aula;
      if (!aula.encerrada_em) {
        const fim = new Date().toISOString();
        const { error: e2 } = await supabase.from('aulas').update({ encerrada_em: fim }).eq('id', aula.id).is('encerrada_em', null);
        if (e2) throw e2;
        atual = { ...aula, encerrada_em: fim };
      }
      res.status(200).json(await detalhe(supabase, atual, { completo: true }));
      return;
    }

    if (acao === 'descartar') {
      const { data: aula, error } = await supabase.from('aulas').select(COLUNAS_AULA).eq('id', String(body.id || '')).eq('treinador_id', auth.treinadorId).maybeSingle();
      if (error) throw error;
      if (!aula) {
        res.status(404).json({ error: 'Aula não encontrada' });
        return;
      }
      const referencia = aula.encerrada_em || aula.iniciada_em;
      if (Date.now() - new Date(referencia).getTime() > 24 * 60 * 60 * 1000) {
        res.status(400).json({ error: 'Essa aula é antiga demais para descartar.' });
        return;
      }
      // As sessões saem primeiro: se só a aula fosse apagada, elas ficariam soltas no histórico dos alunos.
      const r1 = await supabase.from('foco_hr_sessions').delete().eq('aula_id', aula.id).eq('treinador_id', auth.treinadorId);
      if (r1.error) throw r1.error;
      const r2 = await supabase.from('aulas').delete().eq('id', aula.id).eq('treinador_id', auth.treinadorId);
      if (r2.error) throw r2.error;
      res.status(200).json({ success: true });
      return;
    }

    res.status(400).json({ error: 'Ação inválida' });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};
