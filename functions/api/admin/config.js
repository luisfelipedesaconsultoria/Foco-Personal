// Configurações da plataforma (só o admin).
// GET  /api/admin/config — { pixChave } a chave Pix que recebe a assinatura dos treinadores.
// POST /api/admin/config — { pixChave } grava (vazio apaga). A chave aparece para o treinador na tela "Plano e assinatura".

const { getSupabaseAdmin } = require('../../lib/supabase-admin');
const { verifyRequestAuth, requireRole } = require('../../lib/auth-server');
const { pixPlataforma } = require('../../lib/config-plataforma');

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
    requireRole(auth, 'admin');

    if (req.method === 'GET') {
      res.status(200).json({ pixChave: (await pixPlataforma(supabase)) || '' });
      return;
    }

    const chave = String((req.body || {}).pixChave ?? '').trim();
    if (chave.length > 140 || /[\r\n]/.test(chave)) {
      res.status(400).json({ error: 'Chave Pix inválida (até 140 caracteres, em uma linha).' });
      return;
    }
    if (!chave) {
      const { error } = await supabase.from('plataforma_config').delete().eq('chave', 'pix_chave');
      if (error) throw error;
    } else {
      const { error } = await supabase.from('plataforma_config').upsert({ chave: 'pix_chave', valor: chave, atualizado_em: new Date().toISOString() });
      if (error) throw error;
    }
    res.status(200).json({ success: true, pixChave: chave });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};
