// Vercel Serverless Function — cadastra um aluno para o treinador que está
// chamando (treinadorId vem do próprio auth.treinadorId, nunca de um
// singleton bootstrap — cada treinador só cadastra alunos no próprio tenant).

const admin = require('firebase-admin');
const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth } = require('../lib/auth-server');

if (!admin.apps.length && process.env.FIREBASE_SERVICE_ACCOUNT) {
  admin.initializeApp({
    credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)),
  });
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  if (!admin.apps.length) {
    res.status(200).json({ warning: 'Firebase ainda não configurado (FIREBASE_SERVICE_ACCOUNT ausente).' });
    return;
  }

  const supabase = getSupabaseAdmin();
  let treinadorId = null;

  if (supabase) {
    try {
      const auth = await verifyRequestAuth(req, supabase);
      if (auth.role !== 'treinador') {
        res.status(403).json({ error: 'Só o treinador pode cadastrar alunos' });
        return;
      }
      treinadorId = auth.treinadorId;
    } catch (err) {
      res.status(err.status || 401).json({ error: err.message });
      return;
    }
  }

  const { nome, email, telefone, tipo, modalidade } = req.body || {};

  if (!nome || !email) {
    res.status(400).json({ error: 'nome e email são obrigatórios' });
    return;
  }

  try {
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
      url: process.env.APP_URL || `https://${req.headers.host}`,
      handleCodeInApp: true,
    };
    const link = await admin.auth().generateSignInWithEmailLink(email, actionCodeSettings);

    if (supabase && treinadorId) {
      const { error: upsertError } = await supabase.from('alunos').upsert(
        {
          treinador_id: treinadorId,
          nome,
          email,
          telefone: telefone || null,
          tipo: tipo === 'Presencial' ? 'presencial' : 'consultoria',
          modalidade: modalidade || null,
          firebase_uid: user.uid,
          status: 'convite_enviado',
        },
        { onConflict: 'email' }
      );
      if (upsertError) throw upsertError;
    }

    res.status(200).json({ success: true, uid: user.uid, link, savedToDatabase: !!(supabase && treinadorId) });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};
