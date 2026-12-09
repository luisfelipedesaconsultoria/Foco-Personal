// POST /api/foto  { url } — guarda a foto de perfil de quem está logado
//      (aluno, treinador ou admin). { url: null } remove a foto.
//      { url, destino: 'logo' } — só o treinador: guarda a logo da marca dele (aparece nos cartões dos alunos).
// A imagem em si sobe direto do navegador para o Storage (avatars/<uid>/...).
// Aqui só se confere que o link aponta para a pasta da própria pessoa no nosso
// bucket, para ninguém gravar um endereço qualquer como "foto".

const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth } = require('../lib/auth-server');
const admin = require('../lib/firebase-admin');

const BUCKET = process.env.STORAGE_BUCKET || undefined;

function linkValido(url, uid) {
  if (typeof url !== 'string' || url.length > 600) return false;
  const base = BUCKET ? `https://firebasestorage.googleapis.com/v0/b/${BUCKET}/o/avatars%2F${uid}%2F` : null;
  if (base) return url.startsWith(base);
  // Sem o bucket configurado, aceita só o formato do Firebase Storage para a pasta da pessoa.
  return new RegExp(`^https://firebasestorage\\.googleapis\\.com/v0/b/[a-z0-9._-]+/o/avatars%2F${uid}%2F`).test(url);
}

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
    const url = (req.body || {}).url;
    if (url !== null && !linkValido(url, auth.uid)) {
      res.status(400).json({ error: 'Link de foto inválido.' });
      return;
    }

    if ((req.body || {}).destino === 'logo') {
      if (auth.role !== 'treinador') {
        res.status(403).json({ error: 'Só o personal tem logo.' });
        return;
      }
      const { error } = await supabase.from('treinadores').update({ logo_url: url }).eq('id', auth.treinadorId);
      if (error) throw error;
      res.status(200).json({ success: true, logoUrl: url });
      return;
    }

    if (auth.role === 'admin') {
      await admin.auth().updateUser(auth.uid, { photoURL: url });
    } else if (auth.role === 'treinador') {
      const { error } = await supabase.from('treinadores').update({ foto_url: url }).eq('id', auth.treinadorId);
      if (error) throw error;
    } else {
      const { error } = await supabase.from('alunos').update({ foto_url: url }).eq('id', auth.alunoId);
      if (error) throw error;
    }
    res.status(200).json({ success: true, fotoUrl: url });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};
