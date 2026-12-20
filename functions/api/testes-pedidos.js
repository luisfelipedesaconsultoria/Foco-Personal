// Testes sugeridos pela anamnese e testes pedidos ao aluno de consultoria online.
//   GET  /api/testes-pedidos                 aluno: { pedido } os testes que ele pode fazer agora (null se não há)
//   GET  /api/testes-pedidos?alunoId=<id>    personal: { ativo, tipo, sugestao, pedido, regras } a sugestão para este aluno e o pedido aberto
//   POST /api/testes-pedidos { acao:'pedir', alunoId, testes? }   personal: pede ao aluno online (sem `testes`, usa o pacote sugerido)
//   POST /api/testes-pedidos { acao:'enviar', alunoId }           personal: envia o pedido que esperava a sua aprovação
//   POST /api/testes-pedidos { acao:'dispensar', alunoId }        personal: cancela o pedido aberto
//   POST /api/testes-pedidos { acao:'registrar', pedidoId, resultados:[{ nome, valor }], pulados:[nome] }   aluno: manda os resultados
// A regra de quais testes está em lib/testes-sugeridos.js; o resultado entra no mesmo histórico dos testes do atendimento.

const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth, assertAlunoDoTreinador, requireRole } = require('../lib/auth-server');
const { exigirAcesso } = require('../lib/bloqueio');
const { efetivas } = require('../lib/regras');
const { sugestaoDoAluno, pedidoAberto, formatar, criarPedido, avisarPedido, registrarDoAluno, lerAluno, lerTreinador, feitoSozinho, erro } = require('../lib/testes-pedidos');
const { decidirPedido } = require('../lib/testes-sugeridos');

module.exports = async (req, res) => {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.status(500).json({ error: 'Supabase não configurado' });
    return;
  }
  try {
    const auth = await verifyRequestAuth(req, supabase);
    requireRole(auth, 'aluno', 'treinador');
    const body = req.body || {};

    if (req.method === 'GET') {
      if (auth.role === 'aluno') {
        const p = await pedidoAberto(supabase, auth.alunoId);
        res.status(200).json({ pedido: p && p.status === 'pendente' ? formatar(p) : null });
        return;
      }
      const alunoId = req.query.alunoId;
      if (!alunoId) throw erro(400, 'alunoId é obrigatório');
      await assertAlunoDoTreinador(supabase, auth.treinadorId, alunoId);
      const [aluno, trein] = await Promise.all([lerAluno(supabase, alunoId, auth.treinadorId), lerTreinador(supabase, auth.treinadorId)]);
      if (!aluno) throw erro(404, 'Aluno não encontrado');
      const { testes: regras } = efetivas(trein, aluno);
      if (!regras.sugerir) {
        res.status(200).json({ ativo: false, tipo: aluno.tipo, regras });
        return;
      }
      const [sugestao, pedido] = await Promise.all([sugestaoDoAluno(supabase, aluno), pedidoAberto(supabase, alunoId)]);
      res.status(200).json({ ativo: true, tipo: aluno.tipo, regras, sugestao, pedido: formatar(pedido) });
      return;
    }

    if (req.method !== 'POST') {
      res.status(405).json({ error: 'Method not allowed' });
      return;
    }

    if (auth.role === 'aluno') {
      if (body.acao !== 'registrar') throw erro(400, 'Ação inválida.');
      await exigirAcesso(supabase, auth);
      const aluno = await lerAluno(supabase, auth.alunoId);
      if (!aluno) throw erro(404, 'Aluno não encontrado');
      res.status(200).json(await registrarDoAluno(supabase, aluno, body.pedidoId, { resultados: body.resultados, pulados: body.pulados }));
      return;
    }

    if (!['pedir', 'enviar', 'dispensar'].includes(body.acao)) throw erro(400, 'Ação inválida.');
    if (!body.alunoId) throw erro(400, 'alunoId é obrigatório');
    await assertAlunoDoTreinador(supabase, auth.treinadorId, body.alunoId);
    const aluno = await lerAluno(supabase, body.alunoId, auth.treinadorId);
    if (!aluno) throw erro(404, 'Aluno não encontrado');
    const aberto = await pedidoAberto(supabase, aluno.id);

    if (body.acao === 'dispensar') {
      if (!aberto) throw erro(404, 'Não há pedido aberto.');
      const { error } = await supabase.from('testes_pedidos').update({ status: 'dispensado', concluido_em: new Date().toISOString() }).eq('id', aberto.id);
      if (error) throw error;
      res.status(200).json({ success: true });
      return;
    }
    if (body.acao === 'enviar') {
      if (!aberto || aberto.status !== 'aguardando_aprovacao') throw erro(404, 'Não há pedido esperando o seu OK.');
      await avisarPedido(supabase, aluno, aberto);
      res.status(200).json({ success: true });
      return;
    }

    // pedir
    if (aluno.tipo !== 'consultoria') throw erro(400, 'Pedir testes pelo app vale para aluno de consultoria online. Com o aluno presencial, aplique no atendimento.');
    if (aberto) throw erro(409, 'Este aluno já tem um pedido de testes aberto. Dispense o atual para pedir outro.');
    const sug = await sugestaoDoAluno(supabase, aluno);
    let nomes;
    if (Array.isArray(body.testes) && body.testes.length) {
      nomes = [...new Set(body.testes.filter((n) => typeof n === 'string'))].slice(0, 6);
      const ruins = nomes.filter((n) => !feitoSozinho(n));
      if (!nomes.length || ruins.length) throw erro(400, `O aluno só faz sozinho os testes simples e seguros. Aplique no atendimento: ${ruins.slice(0, 2).join(', ') || 'teste inválido'}.`);
    } else {
      const d = decidirPedido(sug, { tipo: aluno.tipo, automatico: true, menor: sug.menor });
      if (!d.criar) throw erro(400, d.motivo === 'saude' ? 'A saúde do aluno pede a liberação médica antes de qualquer teste.' : 'Não há testes simples e seguros para sugerir a este aluno agora.');
      nomes = d.testes;
    }
    if (sug.avisos.some((a) => /liberação médica/.test(a))) throw erro(400, 'A saúde do aluno pede a liberação médica antes de qualquer teste.');
    const motivos = Object.fromEntries(sug.sugestoes.map((s) => [s.nome, s.motivo]));
    const prioridades = Object.fromEntries(sug.sugestoes.map((s) => [s.nome, s.prioridade]));
    const p = await criarPedido(supabase, aluno, { nomes, motivos, prioridades, origem: 'personal', enviar: true });
    res.status(200).json({ success: true, pedido: formatar(p) });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};
