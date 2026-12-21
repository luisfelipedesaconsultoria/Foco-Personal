// Registro de ações da administração (só o admin lê).
// GET /api/admin/auditoria?limite=100&acao=estorno&treinadorId=…

const { getSupabaseAdmin } = require('../../lib/supabase-admin');
const { verifyRequestAuth, requireRole } = require('../../lib/auth-server');
const { listarAuditoria } = require('../../lib/auditoria');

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
    const { limite, acao, treinadorId } = req.query || {};
    res.status(200).json({ registros: await listarAuditoria(supabase, { limite, acao, alvoId: treinadorId }) });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};
