// Senha provisória do aluno cadastrado pelo personal.
//
// O personal cadastra o aluno e o sistema já cria o acesso: e-mail + uma senha provisória, fácil de ditar e de digitar
// (sem 0/O, 1/I/l). No primeiro login o app obriga o aluno a criar a senha dele (tela "Crie sua senha"); até lá a conta
// carrega a marca `senhaProvisoria` nas claims. A senha só existe na resposta que o personal recebe: não é guardada.

const crypto = require('crypto');

const ALFABETO = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // sem I, L, O, 0 e 1

// Ex.: "K7M2-9QXA" (8 caracteres, ~40 bits).
function gerarSenhaProvisoria() {
  const sorteio = (n) => Array.from({ length: n }, () => ALFABETO[crypto.randomInt(ALFABETO.length)]).join('');
  return `${sorteio(4)}-${sorteio(4)}`;
}

// A conta tem uma senha que a própria pessoa escolheu? (a provisória não conta)
function temSenhaDefinitiva(conta) {
  const claims = (conta && conta.customClaims) || {};
  if (claims.senhaProvisoria) return false;
  return !!claims.senhaDefinida || ((conta && conta.providerData) || []).some((p) => p && p.providerId === 'password');
}

// A pessoa já trocou a provisória por uma própria? Trocar a senha revoga os tokens: o instante da revogação passa a ser
// posterior ao da criação da provisória (guardado em `senhaProvisoriaEm`).
function provisoriaFoiTrocada(conta) {
  const claims = (conta && conta.customClaims) || {};
  if (!claims.senhaProvisoria) return false;
  const quando = Date.parse((conta && conta.tokensValidAfterTime) || '');
  const criada = Number(claims.senhaProvisoriaEm) || 0;
  return Number.isFinite(quando) && quando > criada;
}

module.exports = { gerarSenhaProvisoria, temSenhaDefinitiva, provisoriaFoiTrocada, ALFABETO };
