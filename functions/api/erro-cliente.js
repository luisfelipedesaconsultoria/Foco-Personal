// POST /api/erro-cliente — o app manda aqui o erro que quebrou uma tela (ErrorBoundary, window.onerror, promessa sem tratamento).
// Rota pública de propósito: o erro pode acontecer antes do login. Proteções: o limite de requisições da API (40/min por IP sem login),
// corpo pequeno, campos cortados e limpos de dado pessoal (lib/erros.js) e teto de linhas na tabela. Sempre responde 200 {ok}: quem reporta não precisa de detalhe.
const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { registrarErro } = require('../lib/erros');

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }
  const b = req.body && typeof req.body === 'object' ? req.body : {};
  const supabase = getSupabaseAdmin();
  if (supabase) await registrarErro(supabase, { origem: 'cliente', area: b.area, mensagem: b.mensagem, pilha: b.pilha, rota: b.rota, papel: b.papel, versao: b.versao });
  res.status(200).json({ ok: true });
};
