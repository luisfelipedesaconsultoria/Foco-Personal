// Verifica o Firebase ID token de toda requisição autenticada às rotas /api.
// Resolve o papel de quem está chamando em 3 níveis:
//   1. admin      — e-mail bate com ADMIN_EMAIL (dono da plataforma, sem linha própria no banco)
//   2. treinador  — firebase_uid bate em `treinadores` (multi-tenant: cada treinador tem a própria linha)
//   3. aluno      — firebase_uid bate em `alunos`

const admin = require('./firebase-admin');
const { situacaoAssinatura } = require('./planos');
const { configPlano } = require('./config-plataforma');

// Assinatura do treinador sem direito a gravar: teste vencido ou mês pago vencido além da carência.
// (O nome vem de quando só o teste vencia; os jobs diários usam isto para não avisar quem está só em consulta.)
function trialVencido(treinador) {
  return !!treinador && situacaoAssinatura(treinador).somenteLeitura;
}

// Rotas em que o personal sem direito a gravar ainda pode escrever: pedir a assinatura e falar com o suporte (a dúvida de cobrança
// é justamente de quem está com a assinatura vencida).
const ROTAS_LIVRES_EM_LEITURA = ['/api/assinatura', '/api/suporte'];

// O que um aluno pode fazer conforme o status da ficha. Inativo perde o acesso; quem se cadastrou sozinho e espera a
// aprovação do personal ('aguardando') só passa onde a rota pede `permitirAguardando` (o /api/me, que mostra a tela de espera).
function acessoDoAluno(aluno, uid, opcoes = {}) {
  // Aluno inativo perde o acesso: antes "inativo" era só um rótulo e a
  // pessoa continuava usando o app normalmente.
  if (aluno.status === 'inativo') {
    const err = new Error('Seu acesso está desativado. Fale com seu treinador.');
    err.status = 403;
    throw err;
  }
  if (aluno.status === 'aguardando') {
    if (!opcoes.permitirAguardando) {
      const err = new Error('Seu cadastro está aguardando a aprovação do seu personal.');
      err.status = 403;
      throw err;
    }
    return { role: 'aluno', aguardando: true, treinadorId: aluno.treinador_id, alunoId: aluno.id, uid };
  }
  return { role: 'aluno', treinadorId: aluno.treinador_id, alunoId: aluno.id, uid };
}

// Teste vencido ou mês pago vencido (passada a carência) = só leitura: o treinador continua vendo tudo,
// mas não cria nem altera nada até regularizar. Só o pedido de assinatura passa. Quem pediu para assinar ("Já paguei") fica liberado
// por 48h até o admin conferir (lib/planos.js), a menos que o admin tenha recusado o pedido.
async function acessoDoTreinador(supabase, treinador, uid, req) {
  await configPlano(supabase); // as regras do plano que o admin mudou (carência) valem já nesta conta
  let situacao = situacaoAssinatura(treinador);
  if (situacao.provisorio) {
    // Só quem está liberado por um pedido recente precisa desta consulta (a coluna vem da migração 0063; sem ela, ninguém foi recusado).
    const { data: recusa } = await supabase.from('treinadores').select('assinatura_recusada_em').eq('id', treinador.id).maybeSingle();
    if (recusa && recusa.assinatura_recusada_em) situacao = situacaoAssinatura({ ...treinador, assinatura_recusada_em: recusa.assinatura_recusada_em });
  }
  const somenteLeitura = situacao.somenteLeitura;
  if (somenteLeitura && !['GET', 'HEAD', 'OPTIONS'].includes(req.method) && !ROTAS_LIVRES_EM_LEITURA.includes(req.path)) {
    const err = new Error(
      situacao.estado === 'vencido'
        ? 'Sua assinatura venceu. Você pode consultar seus dados, mas para criar ou alterar é preciso renovar.'
        : 'Seu período de teste terminou. Você pode consultar seus dados, mas para criar ou alterar é preciso assinar.'
    );
    err.status = 402;
    throw err;
  }
  return { role: 'treinador', treinadorId: treinador.id, uid, somenteLeitura };
}

async function verifyRequestAuth(req, supabase, opcoes = {}) {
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
    .select('id, plano, trial_termina_em, plano_ate, mensalidade, assinatura_solicitada_em')
    .eq('firebase_uid', decoded.uid)
    .maybeSingle();
  if (treinador) return acessoDoTreinador(supabase, treinador, decoded.uid, req);

  const { data: aluno } = await supabase.from('alunos').select('id, treinador_id, status').eq('firebase_uid', decoded.uid).maybeSingle();
  if (aluno) return acessoDoAluno(aluno, decoded.uid, opcoes);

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
  const alunoId = req && req.headers ? String(req.headers['x-aluno-id'] || '') : '';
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

module.exports = { ROTAS_LIVRES_EM_LEITURA, acessoDoAluno, acessoDoTreinador, verifyRequestAuth, assertAlunoDoTreinador, comoAluno, requireRole, trialVencido };
