// O que o sistema já preparou para o personal (lib/assistente.js): mensagens, dicas, encaixe na agenda e renovação de ciclo, cada um em um toque.
// GET  /api/assistente — o treinador vê o que está pronto (só o que ele deixou em "perguntar"; "sozinho" sai pelo job diário).
// POST /api/assistente?acao=enviar|whatsapp|dispensar — { alunoId, tipo, chave }
//      enviar: o app faz a ação (avisa o aluno; no encaixe, grava os horários e a agenda acompanha) · whatsapp: o personal conversa por fora
//      (só registra o contato) · dispensar: tira da lista sem falar com o aluno.
// O texto e os horários nunca vêm do cliente: o servidor confere que a ação existe e usa o que ele mesmo preparou.

const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth, requireRole } = require('../lib/auth-server');
const { carregar, executar, registrar, TIPOS } = require('../lib/assistente');

const erro = (status, msg) => Object.assign(new Error(msg), { status });

module.exports = async (req, res) => {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.status(500).json({ error: 'Supabase não configurado' });
    return;
  }
  try {
    const auth = await verifyRequestAuth(req, supabase);
    requireRole(auth, 'treinador');

    if (req.method === 'GET') {
      const { itens, feitos7d } = await carregar(supabase, auth.treinadorId);
      res.status(200).json({ itens: itens.filter((i) => i.modo !== 'sozinho'), feitos7d });
      return;
    }
    if (req.method !== 'POST') throw erro(405, 'Method not allowed');

    const acao = req.query.acao;
    if (!['enviar', 'whatsapp', 'dispensar'].includes(acao)) throw erro(400, 'Ação inválida.');
    const { alunoId, tipo, chave } = req.body || {};
    if (!alunoId || !TIPOS.includes(tipo) || !chave) throw erro(400, 'Sugestão inválida.');
    const { itens, alunos } = await carregar(supabase, auth.treinadorId);
    const alvo = itens.find((i) => i.alunoId === alunoId && i.tipo === tipo && i.chave === String(chave));
    if (!alvo) throw erro(404, 'Essa sugestão já foi tratada.');
    if (acao !== 'dispensar' && !alvo.mensagem) throw erro(400, 'Essa sugestão abre outra tela: use o botão dela.');
    if (acao === 'whatsapp' && alvo.tipo === 'agenda') throw erro(400, 'O encaixe só vale pelo app.');

    let enviado = false;
    if (acao === 'enviar') {
      const aluno = alunos.find((a) => a.id === alunoId);
      enviado = (await executar(supabase, { treinadorId: auth.treinadorId, item: alvo, aluno })).enviado;
    } else {
      await registrar(supabase, { treinadorId: auth.treinadorId, alunoId, tipo, chave: alvo.chave, dispensado: acao === 'dispensar' });
      if (acao === 'whatsapp') await supabase.from('contatos').insert({ treinador_id: auth.treinadorId, aluno_id: alunoId, canal: 'whatsapp', motivo: `assistente_${tipo}` });
    }
    if (acao === 'enviar') await supabase.from('contatos').insert({ treinador_id: auth.treinadorId, aluno_id: alunoId, canal: 'app', motivo: `assistente_${tipo}` });

    res.status(200).json({ success: true, enviado, itens: itens.filter((i) => i !== alvo && i.modo !== 'sozinho') });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};
