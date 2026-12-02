// POST /api/config-treinador — o treinador liga/desliga os lembretes
// automáticos de push para os alunos que sumiram.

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

    const { lembretesAuto } = req.body || {};
    if (typeof lembretesAuto !== 'boolean') {
      res.status(400).json({ error: 'lembretesAuto deve ser true ou false' });
      return;
    }
    const { error } = await supabase.from('treinadores').update({ lembretes_auto: lembretesAuto }).eq('id', auth.treinadorId);
    if (error) throw error;
    res.status(200).json({ success: true, lembretesAuto });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};
