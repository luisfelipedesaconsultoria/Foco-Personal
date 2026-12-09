// Verifica o Firebase ID token de toda requisição autenticada às rotas /api.
// Resolve o papel de quem está chamando em 3 níveis:
//   1. admin      — e-mail bate com ADMIN_EMAIL (dono da plataforma, sem linha própria no banco)
//   2. treinador  — firebase_uid bate em `treinadores` (multi-tenant: cada treinador tem a própria linha)
//   3. aluno      — firebase_uid bate em `alunos`

const admin = require('./firebase-admin');
const { situacaoAssinatura } = require('./planos');

// Assinatura do treinador sem direito a gravar: teste vencido ou mês pago vencido além da carência.
// (O nome vem de quando só o teste vencia; os jobs diários usam isto para não avisar quem está só em consulta.)
function trialVencido(treinador) {
  return !!treinador && situacaoAssinatura(treinador).somenteLeitura;
}

async function verifyRequestAuth(req, supabase) {
  const authHeader = req.headers.authorization || '';
  const idToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
  if (!idToken) {
    const err = new Error('Não autenticado');
    err.status = 401;
    throw err;
  }

  let decoded;
  try {
    decoded = await admin.auth().verifyIdToken(idToken);
  } catch (e) {
    console.warn('Token recusado:', e.code || e.message); // vai para o log do servidor (diagnóstico)
    // Token vencido, adulterado ou de outro projeto: é falta de login (401), não erro do servidor.
    const err = new Error('Sua sessão expirou. Entre de novo.');
    err.status = 401;
    throw err;
  }

  const adminEmail = process.env.ADMIN_EMAIL;
  // Só trata como admin se o e-mail estiver verificado — o login por link
  // mágico verifica o e-mail, mas outro provedor poderia expor um e-mail
  // não verificado igual ao do admin.
  if (adminEmail && decoded.email_verified === true && decoded.email && decoded.email.toLowerCase() === adminEmail.toLowerCase()) {
    return { role: 'admin', uid: decoded.uid, email: decoded.email };
  }

  const { data: treinador } = await supabase
    .from('treinadores')
    .select('id, plano, trial_termina_em, plano_ate, mensalidade')
    .eq('firebase_uid', decoded.uid)
    .maybeSingle();
  if (treinador) {
    // Teste vencido ou mês pago vencido (passada a carência) = só leitura: o treinador continua vendo tudo,
    // mas não cria nem altera nada até regularizar. Só o pedido de assinatura passa.
    const situacao = situacaoAssinatura(treinador);
    const somenteLeitura = situacao.somenteLeitura;
    if (somenteLeitura && !['GET', 'HEAD', 'OPTIONS'].includes(req.method) && req.path !== '/api/assinatura') {
      const err = new Error(
        situacao.estado === 'vencido'
          ? 'Sua assinatura venceu. Você pode consultar seus dados, mas para criar ou alterar é preciso renovar.'
          : 'Seu período de teste terminou. Você pode consultar seus dados, mas para criar ou alterar é preciso assinar.'
      );
      err.status = 402;
      throw err;
    }
    return { role: 'treinador', treinadorId: treinador.id, uid: decoded.uid, somenteLeitura };
  }

  const { data: aluno } = await supabase.from('alunos').select('id, treinador_id, status').eq('firebase_uid', decoded.uid).maybeSingle();
  if (aluno) {
    // Aluno inativo perde o acesso: antes "inativo" era só um rótulo e a
    // pessoa continuava usando o app normalmente.
    if (aluno.status === 'inativo') {
      const err = new Error('Seu acesso está desativado. Fale com seu treinador.');
      err.status = 403;
      throw err;
    }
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

// Atendimento presencial: o treinador age em nome de um aluno dele (cabeçalho X-Aluno-Id). Devolve o contexto
// como se fosse o aluno, marcando `registradoPor: 'treinador'`. Só vale para aluno do próprio treinador (senão 404);
// sem o cabeçalho, ou para quem não é treinador, devolve a autenticação como está.
async function comoAluno(supabase, auth, req) {
  if (!auth || auth.role !== 'treinador') return auth;
  // O cabeçalho X-Aluno-Id é o caminho principal; `?atendendo=` vai junto como reserva, porque nem todo caminho entre o
  // aparelho e a função repassa cabeçalhos próprios, e sem o aluno o personal via "alunoId é obrigatório" no atendimento.
  const doCabecalho = req && req.headers ? String(req.headers['x-aluno-id'] || '') : '';
  const daUrl = req && req.query && typeof req.query.atendendo === 'string' ? req.query.atendendo : '';
  const alunoId = doCabecalho || daUrl;
  if (!alunoId) return auth;
  await assertAlunoDoTreinador(supabase, auth.treinadorId, alunoId);
  return { ...auth, role: 'aluno', alunoId, registradoPor: 'treinador' };
}

function requireRole(auth, ...roles) {
  if (!roles.includes(auth.role)) {
    const err = new Error('Sem permissão para esta ação');
    err.status = 403;
    throw err;
  }
}

module.exports = { verifyRequestAuth, assertAlunoDoTreinador, comoAluno, requireRole, trialVencido };
