// GET /api/admin/erros?limite=50 — erros do app e falhas de tarefas automáticas (só o admin lê), do mais recente ao mais antigo.
const { getSupabaseAdmin } = require('../../lib/supabase-admin');
const { verifyRequestAuth, requireRole } = require('../../lib/auth-server');
const { listarErros } = require('../../lib/erros');

module.exports = async (req, res) => {
  if (req.method !== 'GET') {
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
    requireRole(auth, 'admin');
    res.status(200).json({ erros: await listarErros(supabase, { limite: (req.query || {}).limite }) });
  } catch (err) {
    // Tabela ainda não criada (migração em supabase/aguardando-autorizacao/erros_sistema.sql): avisa em vez de falhar sem explicação.
    if (err.code === '42P01' || err.code === 'PGRST205') {
      res.status(503).json({ error: 'A captura de erros ainda não foi ativada (falta a tabela erros_sistema).' });
      return;
    }
    res.status(err.status || 500).json({ error: err.message });
  }
};
