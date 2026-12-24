// Rate limit: Authorization inventado não vale como "logado"; token verdadeiro tem o teto folgado e a janela por sessão.
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarLimitador, LIMITE_IP_ANONIMO } = require('../lib/limite-requisicoes');

const resposta = () => {
  const r = { status: null, headers: {} };
  r.set = (k, v) => { r.headers[k] = v; };
  r.status = (c) => { r.codigo = c; return r; };
  r.json = (c) => { r.corpo = c; return r; };
  return r;
};
async function chamar(limitar, { auth, ip = '1.1.1.1' }) {
  const res = resposta();
  let passou = false;
  await limitar({ headers: auth ? { authorization: auth } : {}, ip }, res, () => { passou = true; });
  return { passou, codigo: res.codigo, res };
}
const verificar = async (token) => { if (token === 'valido-ana') return 'uid-ana'; throw new Error('token inválido'); };

test('sem login e com Bearer inventado: mesmo teto por IP, e girar o texto não zera a contagem', async () => {
  const limitar = criarLimitador({ verificar });
  for (let i = 0; i < LIMITE_IP_ANONIMO; i += 1) assert.equal((await chamar(limitar, { auth: `Bearer inventado-${i}` })).passou, true);
  const barrada = await chamar(limitar, { auth: 'Bearer outro-texto-novo' });
  assert.equal(barrada.codigo, 429);
  assert.ok(barrada.res.headers['Retry-After']);
  assert.equal((await chamar(limitar, {})).codigo, 429, 'sem cabeçalho também');
  assert.equal((await chamar(limitar, { auth: 'qualquer coisa sem Bearer' })).codigo, 429);
});

test('token verdadeiro passa do teto sem-login (limite folgado por IP, 300/min por sessão)', async () => {
  const limitar = criarLimitador({ verificar });
  for (let i = 0; i < 300; i += 1) assert.equal((await chamar(limitar, { auth: 'Bearer valido-ana' })).passou, true, `req ${i}`);
  assert.equal((await chamar(limitar, { auth: 'Bearer valido-ana' })).codigo, 429, 'a 301ª da mesma sessão');
});

test('a janela reinicia depois de 1 minuto', async () => {
  let t = 1000;
  const limitar = criarLimitador({ verificar, agora: () => t });
  for (let i = 0; i < LIMITE_IP_ANONIMO; i += 1) await chamar(limitar, {});
  assert.equal((await chamar(limitar, {})).codigo, 429);
  t += 61000;
  assert.equal((await chamar(limitar, {})).passou, true);
});
