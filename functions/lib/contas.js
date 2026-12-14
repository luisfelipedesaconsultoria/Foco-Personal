// Conta de login para um convite (aluno ou treinador).
// Se já existe uma conta com o e-mail e ela parece ter sido criada por fora da plataforma (tem senha própria,
// e-mail não verificado e nenhum papel gravado), alguém pode tê-la criado antes de o dono receber o convite
// e ficaria com a senha dela. Nesse caso a conta é apagada e criada de novo, sem senha.
// Contas criadas pelo próprio convite (sem senha), com e-mail verificado ou com papel gravado são reaproveitadas.

async function contaParaConvite(admin, { email, nome }) {
  try {
    return { user: await admin.auth().createUser({ email, displayName: nome }), recriada: false };
  } catch (err) {
    if (err.code !== 'auth/email-already-exists') throw err;
  }
  const user = await admin.auth().getUserByEmail(email);
  const claims = user.customClaims || {};
  const temSenhaPropria = (user.providerData || []).some((p) => p && p.providerId === 'password');
  // A senha provisória que o próprio sistema criou para o aluno não é "de fora": a conta é reaproveitada.
  const criadaPorFora = temSenhaPropria && !user.emailVerified && !claims.papel && !claims.senhaProvisoria;
  if (!criadaPorFora) return { user, recriada: false };
  await admin.auth().deleteUser(user.uid);
  return { user: await admin.auth().createUser({ email, displayName: nome }), recriada: true };
}

module.exports = { contaParaConvite };
