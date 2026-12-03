// Endpoint: /api/save-push-token — chamado depois que o aluno ativa push e
// recebe o token do FCM. Usa o mesmo verifyRequestAuth de todo o resto da
// API — o ID token vem do header Authorization (já anexado por lib/api.js),
// nunca de um alunoId mandado direto pelo cliente.

const { getSupabaseAdmin } = require('../lib/supabase-admin');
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
    const auth = await verifyRequestAuth(req, supabase);
    if (auth.role !== 'aluno') {
      res.status(403).json({ error: 'Só o aluno salva token de push' });
      return;
    }

    // Ao sair do app, o aparelho deixa de receber os avisos desta conta.
    if (req.query.acao === 'remover') {
      const { error: removeError } = await supabase.from('alunos').update({ push_token: null }).eq('id', auth.alunoId);
      if (removeError) throw removeError;
      res.status(200).json({ success: true });
      return;
    }

    const { token } = req.body || {};
    if (typeof token !== 'string' || !token || token.length > 4096) {
      res.status(400).json({ error: 'token é obrigatório' });
      return;
    }

    // Um aparelho só recebe os avisos de uma conta: se outro aluno usou este
    // mesmo celular antes, tira o token dele (senão ele receberia os avisos
    // de quem está logado agora).
    await supabase.from('alunos').update({ push_token: null }).eq('push_token', token).neq('id', auth.alunoId);
    const { error } = await supabase.from('alunos').update({ push_token: token }).eq('id', auth.alunoId);
    if (error) throw error;
    res.status(200).json({ success: true });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};
