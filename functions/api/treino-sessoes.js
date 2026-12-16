// Sessões de treino da musculação.
// GET  /api/treino-sessoes            estatísticas do aluno (o treinador passa ?alunoId=<id> de um aluno dele):
//                                     resumo, 12 semanas, últimas sessões, exercícios mais pesados/parciais e alertas de dor.
// GET  /api/treino-sessoes?id=<id>    detalhe de uma sessão: cada exercício com o feedback e as séries feitas.
// GET  /api/treino-sessoes?aberta=1   a sessão em andamento do aluno (ou null).
// POST /api/treino-sessoes?acao=iniciar     (aluno) abre a sessão do treino de hoje; se já houver uma aberta, devolve ela.
// POST /api/treino-sessoes?acao=testes      (atendimento) registra testes de carga: { exercicios: [{ nome, series: [{ carga, reps }], execucao 1-5,
//                                     dificuldade 1-5, comentario }], observacao }. Vira uma sessão já encerrada, no mesmo banco das cargas.
// POST /api/treino-sessoes?acao=descartar   (aluno) apaga a sessão aberta (ou, com { id }, o último treino registrado, até 24 h depois)
//                                     junto com as séries e feedbacks dela, e zera o progresso do dia. Para quem finalizou sem querer.
// POST /api/treino-sessoes?acao=finalizar   (aluno) fecha a sessão: { esforco (1 a 10), comentario }. Os totais saem das
//                                     séries gravadas. Treino pela metade vale: a sessão fica "parcial".

const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth, assertAlunoDoTreinador, comoAluno, requireRole } = require('../lib/auth-server');
const { exigirAcesso } = require('../lib/bloqueio');
const { abrirSessao, registrarTestes, sessaoAberta, fecharSessao, estatisticas, detalheSessao, formatarSessao } = require('../lib/sessoes');
const { pushTreinador, avisarTreinador } = require('../lib/notificar');

async function treinoAtual(supabase, alunoId) {
  const { data, error } = await supabase.from('treinos_atribuidos').select('*').eq('aluno_id', alunoId).order('created_at', { ascending: false }).limit(1).maybeSingle();
  if (error) throw error;
  return data;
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
    let auth = await verifyRequestAuth(req, supabase);
    requireRole(auth, 'aluno', 'treinador');
    // Atendimento presencial: com o cabeçalho X-Aluno-Id o treinador vê e registra como o aluno dele.
    auth = await comoAluno(supabase, auth, req);

    if (req.method === 'GET') {
      let alunoId = auth.alunoId;
      if (auth.role === 'treinador') {
        alunoId = req.query.alunoId;
        if (!alunoId) {
          res.status(400).json({ error: 'alunoId é obrigatório' });
          return;
        }
        await assertAlunoDoTreinador(supabase, auth.treinadorId, alunoId);
      }

      if (req.query.aberta) {
        const s = await sessaoAberta(supabase, alunoId);
        res.status(200).json({ sessao: s ? formatarSessao(s) : null });
        return;
      }
      if (req.query.id) {
        const { data: s, error } = await supabase.from('treino_sessoes').select('*').eq('id', req.query.id).eq('aluno_id', alunoId).maybeSingle();
        if (error) throw error;
        if (!s) {
          res.status(404).json({ error: 'Sessão não encontrada' });
          return;
        }
        res.status(200).json(await detalheSessao(supabase, s));
        return;
      }
      res.status(200).json(await estatisticas(supabase, alunoId));
      return;
    }

    // POST: o aluno treina; no atendimento presencial o treinador registra em nome do aluno dele (X-Aluno-Id).
    auth = await comoAluno(supabase, auth, req);
    requireRole(auth, 'aluno');
    await exigirAcesso(supabase, auth); // mensalidade vencida (e bloqueio ligado para este aluno): não inicia nem registra treino
    const acao = req.query.acao;
    const body = req.body || {};

    if (acao === 'iniciar') {
      const treino = await treinoAtual(supabase, auth.alunoId);
      if (!treino) {
        res.status(404).json({ error: 'Nenhum treino atribuído' });
        return;
      }
      const { sessao, nova } = await abrirSessao(supabase, auth.alunoId, treino, { registradaPor: auth.registradoPor, checkin: body.checkin });
      res.status(200).json({ sessao: formatarSessao(sessao), nova });
      return;
    }

    if (acao === 'testes') {
      // Só o personal lança testes, em nome do aluno que está atendendo (X-Aluno-Id).
      if (auth.registradoPor !== 'treinador') {
        res.status(403).json({ error: 'Os testes de carga são registrados pelo personal, no atendimento.' });
        return;
      }
      const sessao = await registrarTestes(supabase, auth.alunoId, { exercicios: body.exercicios, observacao: body.observacao, registradaPor: 'treinador' });
      res.status(200).json({ sessao: formatarSessao(sessao) });
      return;
    }

    if (acao === 'finalizar') {
      const aberta = await sessaoAberta(supabase, auth.alunoId);
      if (!aberta) {
        res.status(200).json({ sessao: null });
        return;
      }
      const treino = await treinoAtual(supabase, auth.alunoId);
      const fechada = await fecharSessao(supabase, aberta, { treinoHoje: treino && treino.treino_hoje, esforco: body.esforco, comentario: body.comentario });
      if (!fechada) {
        res.status(200).json({ sessao: null });
        return;
      }
      const detalhe = await detalheSessao(supabase, fechada);

      // Dor relatada: o treinador fica sabendo (caixa de entrada + push).
      const comDor = detalhe.exercicios.filter((e) => e.dor);
      if (comDor.length) {
        const { data: quem } = await supabase.from('alunos').select('nome').eq('id', auth.alunoId).maybeSingle();
        const nome = (quem && quem.nome) || 'Aluno';
        const lista = comDor.map((e) => `${e.nome}${e.dorLocal ? ` (${e.dorLocal})` : ''}`).join(', ').slice(0, 200);
        await supabase.from('notificacoes').insert({ treinador_id: auth.treinadorId, aluno_id: auth.alunoId, titulo: 'Aluno relatou dor no treino', corpo: `${nome} sentiu dor em: ${lista}.`, tipo: 'dor_relatada' });
        // Quando o próprio treinador está lançando o treino, não há por que avisá-lo por push.
        if (auth.registradoPor !== 'treinador') await pushTreinador(supabase, auth.treinadorId, { titulo: 'Aluno relatou dor no treino', corpo: `${nome}: ${lista}.`, caminho: `/treinador/alunos/${auth.alunoId}`, regra: 't_dor' });
      }
      // Aviso de "aluno treinou" (desligado por padrão): só quando o próprio aluno treinou, não no atendimento do personal.
      if (auth.registradoPor !== 'treinador') {
        const { data: quem } = await supabase.from('alunos').select('nome').eq('id', auth.alunoId).maybeSingle();
        await avisarTreinador(supabase, auth.treinadorId, { regra: 't_treinou', alunoId: auth.alunoId, titulo: 'Aluno treinou', corpo: `${(quem && quem.nome) || 'Aluno'} terminou ${fechada.titulo || 'o treino'}: ${fechada.series_feitas} séries.`, tipo: 'aluno_treinou', caminho: `/treinador/alunos/${auth.alunoId}` }).catch(() => {});
      }
      res.status(200).json(detalhe);
      return;
    }

    if (acao === 'descartar') {
      let alvo = null;
      if (body.id) {
        const { data: ultima, error } = await supabase.from('treino_sessoes').select('*').eq('aluno_id', auth.alunoId).order('iniciada_em', { ascending: false }).limit(1).maybeSingle();
        if (error) throw error;
        if (!ultima || ultima.id !== body.id) {
          res.status(404).json({ error: 'Só dá para desfazer o último treino registrado.' });
          return;
        }
        if (Date.now() - new Date(ultima.iniciada_em).getTime() > 24 * 3600 * 1000) {
          res.status(400).json({ error: 'Esse treino é antigo demais para desfazer.' });
          return;
        }
        alvo = ultima;
      } else {
        alvo = await sessaoAberta(supabase, auth.alunoId);
      }
      if (!alvo) {
        res.status(200).json({ success: true, descartada: false });
        return;
      }
      // As séries ficam com sessao_id nulo se só a sessão for apagada: por isso saem junto, explicitamente.
      const r1 = await supabase.from('treino_registros').delete().eq('sessao_id', alvo.id).eq('aluno_id', auth.alunoId);
      if (r1.error) throw r1.error;
      // O bracelete medido nesse treino também sai: quem descarta o treino não quer nada dele registrado.
      const rc = await supabase.from('foco_hr_sessions').delete().eq('treino_sessao_id', alvo.id).eq('aluno_id', auth.alunoId);
      if (rc.error) throw rc.error;
      const r2 = await supabase.from('treino_feedbacks').delete().eq('sessao_id', alvo.id);
      if (r2.error) throw r2.error;
      const r3 = await supabase.from('treino_sessoes').delete().eq('id', alvo.id).eq('aluno_id', auth.alunoId);
      if (r3.error) throw r3.error;
      // O dia volta a ficar como novo (nenhum exercício feito).
      const treino = await treinoAtual(supabase, auth.alunoId);
      if (treino && treino.treino_hoje) {
        const hoje = treino.treino_hoje;
        hoje.exercicios = (hoje.exercicios || []).map((e, i) => ({ ...e, concluido: false, parcial: false, atual: i === 0, series: (e.series || []).map((s) => ({ ...s, feita: false })) }));
        const { error } = await supabase.from('treinos_atribuidos').update({ treino_hoje: hoje, updated_at: new Date().toISOString() }).eq('id', treino.id);
        if (error) throw error;
      }
      res.status(200).json({ success: true, descartada: true });
      return;
    }

    res.status(400).json({ error: 'Ação inválida' });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};
