// POST /api/assinatura — o treinador (em trial, vencido ou não) avisa o admin
// que quer assinar. Só registra o pedido; o admin ativa o plano pelo painel.
// É a única escrita permitida a um treinador com trial vencido.

const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth, requireRole } = require('../lib/auth-server');

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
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
    requireRole(auth, 'treinador');

    const { error } = await supabase.from('treinadores').update({ assinatura_solicitada_em: new Date().toISOString() }).eq('id', auth.treinadorId);
    if (error) throw error;
    res.status(200).json({ success: true });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};
