// Verifica o Firebase ID token de toda requisição autenticada às rotas /api.
// Resolve o papel de quem está chamando em 3 níveis:
//   1. admin      — e-mail bate com ADMIN_EMAIL (dono da plataforma, sem linha própria no banco)
//   2. treinador  — firebase_uid bate em `treinadores` (multi-tenant: cada treinador tem a própria linha)
//   3. aluno      — firebase_uid bate em `alunos`

const admin = require('firebase-admin');

if (!admin.apps.length && process.env.FIREBASE_SERVICE_ACCOUNT) {
  admin.initializeApp({
    credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)),
  });
}

async function verifyRequestAuth(req, supabase) {
  const authHeader = req.headers.authorization || '';
  const idToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
  if (!idToken) {
    const err = new Error('Não autenticado');
    err.status = 401;
    throw err;
  }
  if (!admin.apps.length) {
    const err = new Error('Firebase não configurado no servidor');
    err.status = 500;
    throw err;
  }

  const decoded = await admin.auth().verifyIdToken(idToken);

  const adminEmail = process.env.ADMIN_EMAIL;
  if (adminEmail && decoded.email && decoded.email.toLowerCase() === adminEmail.toLowerCase()) {
    return { role: 'admin', uid: decoded.uid, email: decoded.email };
  }

  const { data: treinador } = await supabase
    .from('treinadores')
    .select('id')
    .eq('firebase_uid', decoded.uid)
    .maybeSingle();
  if (treinador) {
    return { role: 'treinador', treinadorId: treinador.id, uid: decoded.uid };
  }

  const { data: aluno } = await supabase.from('alunos').select('id, treinador_id').eq('firebase_uid', decoded.uid).maybeSingle();
  if (aluno) {
    return { role: 'aluno', treinadorId: aluno.treinador_id, alunoId: aluno.id, uid: decoded.uid };
  }

  const err = new Error('Usuário não encontrado — peça pro seu treinador (ou pro admin) te cadastrar.');
  err.status = 403;
  throw err;
}

// Confere que `alunoId` é mesmo um aluno do `treinadorId` chamando — usado
// por todo endpoint em que o treinador passa um alunoId pela query/body
// (evita vazamento entre tenants).
async function assertAlunoDoTreinador(supabase, treinadorId, alunoId) {
  const { data } = await supabase.from('alunos').select('id').eq('id', alunoId).eq('treinador_id', treinadorId).maybeSingle();
  if (!data) {
    const err = new Error('Aluno não encontrado');
    err.status = 404;
    throw err;
  }
}

function requireRole(auth, ...roles) {
  if (!roles.includes(auth.role)) {
    const err = new Error('Sem permissão para esta ação');
    err.status = 403;
    throw err;
  }
}

module.exports = { verifyRequestAuth, assertAlunoDoTreinador, requireRole };
