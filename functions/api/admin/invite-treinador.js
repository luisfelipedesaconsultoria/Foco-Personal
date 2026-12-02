// POST /api/admin/invite-treinador — o admin cadastra um novo treinador:
// cria o usuário no Firebase, gera o link mágico e cria a linha em
// `treinadores` com firebase_uid já preenchido (mesmo padrão de
// invite-student.js, um nível acima na hierarquia).

const admin = require('../../lib/firebase-admin');
const { getSupabaseAdmin } = require('../../lib/supabase-admin');
const { verifyRequestAuth, requireRole } = require('../../lib/auth-server');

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
    requireRole(auth, 'admin');
  } catch (err) {
    res.status(err.status || 401).json({ error: err.message });
    return;
  }

  const { nome, marca, mensalidade, diasTrial } = req.body || {};
  const email = String((req.body || {}).email || '').trim().toLowerCase();
  if (!nome || !email) {
    res.status(400).json({ error: 'nome e email são obrigatórios' });
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400).json({ error: 'E-mail inválido' });
    return;
  }

  try {
    const adminEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
    if (adminEmail && email === adminEmail) {
      res.status(409).json({ error: 'Este e-mail é o do admin da plataforma.' });
      return;
    }
    const { data: alunoMesmoEmail } = await supabase.from('alunos').select('id').eq('email', email).maybeSingle();
    if (alunoMesmoEmail) {
      res.status(409).json({ error: 'Este e-mail já está cadastrado como aluno.' });
      return;
    }

    let user;
    try {
      user = await admin.auth().createUser({ email, displayName: nome });
    } catch (err) {
      if (err.code === 'auth/email-already-exists') {
        user = await admin.auth().getUserByEmail(email);
      } else {
        throw err;
      }
    }

    const actionCodeSettings = {
      url: `${process.env.APP_URL || `https://${req.headers.host}`}/confirmando`,
      handleCodeInApp: true,
    };
    const link = await admin.auth().generateSignInWithEmailLink(email, actionCodeSettings);

    const trialTerminaEm = new Date(Date.now() + (diasTrial || 14) * 24 * 60 * 60 * 1000).toISOString();

    const { data: treinador, error: upsertError } = await supabase
      .from('treinadores')
      .upsert(
        {
          nome,
          email,
          marca: marca || null,
          mensalidade: mensalidade || null,
          plano: 'trial',
          trial_termina_em: trialTerminaEm,
          firebase_uid: user.uid,
        },
        { onConflict: 'email' }
      )
      .select('id')
      .single();
    if (upsertError) throw upsertError;

    res.status(200).json({ success: true, uid: user.uid, treinadorId: treinador.id, link });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};
