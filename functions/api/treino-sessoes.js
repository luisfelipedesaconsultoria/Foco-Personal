// Sessões de treino da musculação.
// GET  /api/treino-sessoes            estatísticas do aluno (o treinador passa ?alunoId=<id> de um aluno dele):
//                                     resumo, 12 semanas, últimas sessões, exercícios mais pesados/parciais e alertas de dor.
// GET  /api/treino-sessoes?id=<id>    detalhe de uma sessão: cada exercício com o feedback e as séries feitas.
// GET  /api/treino-sessoes?aberta=1   a sessão em andamento do aluno (ou null).
// POST /api/treino-sessoes?acao=iniciar     (aluno) abre a sessão do treino de hoje; se já houver uma aberta, devolve ela.
// POST /api/treino-sessoes?acao=finalizar   (aluno) fecha a sessão: { esforco (1 a 10), comentario }. Os totais saem das
//                                     séries gravadas. Treino pela metade vale: a sessão fica "parcial".

const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth, assertAlunoDoTreinador, comoAluno, requireRole } = require('../lib/auth-server');
const { abrirSessao, sessaoAberta, fecharSessao, estatisticas, detalheSessao, formatarSessao } = require('../lib/sessoes');
const { pushTreinador } = require('../lib/notificar');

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
        if (auth.registradoPor !== 'treinador') await pushTreinador(supabase, auth.treinadorId, { titulo: 'Aluno relatou dor no treino', corpo: `${nome}: ${lista}.`, caminho: `/treinador/alunos/${auth.alunoId}` });
      }
      res.status(200).json(detalhe);
      return;
    }

    res.status(400).json({ error: 'Ação inválida' });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};
