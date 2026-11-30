// Vercel Serverless Function — Endpoint: /api/save-push-token
// Chamado pelo app.js depois que o aluno ativa push (setupPush()) e recebe
// o token do FCM. Usa o mesmo verifyRequestAuth de todo o resto da API —
// o ID token vem do header Authorization (já anexado por lib/api.js), nunca
// de um alunoId mandado direto pelo cliente.

const { getSupabaseAdmin, getOrCreateDefaultTreinador } = require('../lib/supabase-admin');
const { verifyRequestAuth } = require('../lib/auth-server');

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.status(200).json({ warning: 'Supabase ainda não configurado (SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY ausentes).' });
    return;
  }

  try {
    const auth = await verifyRequestAuth(req, supabase, getOrCreateDefaultTreinador);
    if (auth.role !== 'aluno') {
      res.status(403).json({ error: 'Só o aluno salva token de push' });
      return;
    }

    const { token } = req.body || {};
    if (!token) {
      res.status(400).json({ error: 'token é obrigatório' });
      return;
    }

    const { error } = await supabase.from('alunos').update({ push_token: token }).eq('id', auth.alunoId);
    if (error) throw error;
    res.status(200).json({ success: true });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};
