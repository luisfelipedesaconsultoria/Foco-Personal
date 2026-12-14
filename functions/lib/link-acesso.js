// Link de acesso (entrada pelo e-mail) com o endereço do próprio app.
//
// O Firebase devolve o link no endereço dele (`<projeto>.firebaseapp.com/__/auth/links?...`): um nome antigo e
// comprido, que o aluno estranha ao receber no WhatsApp. O app já sabe concluir o acesso sozinho em /confirmando
// (só precisa do código do link), então o link sai direto no endereço oficial do app, mais curto e sem passar por
// outro site. O endereço vem do ambiente (APP_URL), nunca do cabeçalho da chamada.

const APP_PADRAO = 'https://sistemafocopersonal.web.app';

const enderecoDoApp = () => String(process.env.APP_URL || APP_PADRAO).replace(/\/+$/, '');

// Gera o link de acesso de um e-mail. `admin` é o firebase-admin; o link vale uma vez e abre o app em /confirmando.
async function linkDeAcesso(admin, email) {
  const bruto = await admin.auth().generateSignInWithEmailLink(email, {
    url: `${enderecoDoApp()}/confirmando`,
    handleCodeInApp: true,
  });
  return linkNoApp(bruto);
}

// Troca o endereço do Firebase pelo do app, mantendo só o que o acesso precisa (chave, código e modo).
// Se o formato mudar e faltar algo, devolve o link original: melhor um link feio que funciona do que um quebrado.
function linkNoApp(bruto) {
  try {
    const u = new URL(bruto);
    const apiKey = u.searchParams.get('apiKey');
    const oobCode = u.searchParams.get('oobCode');
    const modo = u.searchParams.get('mode');
    if (!apiKey || !oobCode || modo !== 'signIn') return bruto;
    const params = new URLSearchParams({ apiKey, oobCode, mode: 'signIn', lang: 'pt-BR' });
    return `${enderecoDoApp()}/confirmando?${params.toString()}`;
  } catch {
    return bruto;
  }
}

module.exports = { linkDeAcesso, linkNoApp, enderecoDoApp };
