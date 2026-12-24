// Endpoint: /api/save-push-token — chamado depois que a pessoa ativa os avisos e recebe o token
// do FCM. Serve ao aluno e ao treinador, cada um com o próprio token. Usa o mesmo
// verifyRequestAuth de todo o resto da API — o ID token vem do header Authorization (já anexado
// por lib/api.js), nunca de um id mandado direto pelo cliente.
//
// Regra de ouro: um aparelho serve a UMA conta. O token é do navegador, não da pessoa; se o
// celular for usado por outra conta (aluno, treinador ou o admin testando), o token sai da
// conta anterior. O admin não tem linha no banco: os aparelhos dele ficam em admin_aparelhos e só recebem
// os avisos do suporte (chamado novo ou respondido).

const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth } = require('../lib/auth-server');

const PLATAFORMAS = ['web', 'ios', 'android'];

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
    if (auth.role === 'admin') {
      const t = req.body && req.body.token;
      if (typeof t !== 'string' || !t || t.length > 4096) {
        // Sair do app sem token no corpo: nada a remover (o aparelho do admin só é identificado pelo token).
        if (req.query.acao === 'remover') {
          res.status(200).json({ success: true });
          return;
        }
        res.status(400).json({ error: 'token é obrigatório' });
        return;
      }
      await Promise.all([supabase.from('alunos').update({ push_token: null }).eq('push_token', t), supabase.from('treinadores').update({ push_token: null }).eq('push_token', t)]);
      await supabase.from('admin_aparelhos').delete().eq('token', t);
      if (req.query.acao !== 'remover') {
        const { error: erroAdmin } = await supabase.from('admin_aparelhos').insert({ token: t, atualizado_em: new Date().toISOString() });
        if (erroAdmin) throw erroAdmin;
      }
      res.status(200).json({ success: true });
      return;
    }
    if (auth.role !== 'aluno' && auth.role !== 'treinador') {
      res.status(403).json({ error: 'Conta sem permissão para receber avisos.' });
      return;
    }
    const tabela = auth.role === 'aluno' ? 'alunos' : 'treinadores';
    const meuId = auth.role === 'aluno' ? auth.alunoId : auth.treinadorId;

    // Ao sair do app, o aparelho deixa de receber os avisos desta conta.
    if (req.query.acao === 'remover') {
      const { error: removeError } = await supabase.from(tabela).update({ push_token: null }).eq('id', meuId);
      if (removeError) throw removeError;
      res.status(200).json({ success: true });
      return;
    }

    const { token, plataforma } = req.body || {};
    if (typeof token !== 'string' || !token || token.length > 4096) {
      res.status(400).json({ error: 'token é obrigatório' });
      return;
    }
    // De onde veio o token: navegador (web) ou app nativo. Só as três palavras valem; o que faltar é "web" (app antigo).
    // Ainda não há coluna para guardar (mudança de banco só com autorização); a validação já fica pronta para o app nativo.
    if (plataforma !== undefined && !PLATAFORMAS.includes(plataforma)) {
      res.status(400).json({ error: 'plataforma deve ser web, ios ou android' });
      return;
    }

    // Tira o token de quem usava este aparelho antes (de qualquer papel, inclusive a administração).
    await supabase.from('admin_aparelhos').delete().eq('token', token);
    const outroAluno = supabase.from('alunos').update({ push_token: null }).eq('push_token', token);
    const outroTreinador = supabase.from('treinadores').update({ push_token: null }).eq('push_token', token);
    await Promise.all([auth.role === 'aluno' ? outroAluno.neq('id', meuId) : outroAluno, auth.role === 'treinador' ? outroTreinador.neq('id', meuId) : outroTreinador]);
    const { error } = await supabase.from(tabela).update({ push_token: token }).eq('id', meuId);
    if (error) throw error;
    res.status(200).json({ success: true });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};
