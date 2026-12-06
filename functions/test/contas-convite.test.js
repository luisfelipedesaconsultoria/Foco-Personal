// Convite sobre um e-mail que já tem conta de login: reaproveita a conta legítima, recria a que alguém
// pode ter criado antes (com senha própria, sem e-mail verificado e sem papel na plataforma).
const test = require('node:test');
const assert = require('node:assert/strict');
const { estado, arquivos, criarBanco } = require('./_ambiente');
const admin = require('../lib/firebase-admin');
const { contaParaConvite } = require('../lib/contas');

function preparar(contas = {}) {
  estado.banco = criarBanco({});
  estado.contas = contas;
  arquivos.usuariosApagados.length = 0;
}

test('e-mail novo: cria a conta sem senha', async () => {
  preparar();
  const { user, recriada } = await contaParaConvite(admin, { email: 'ana@x.com', nome: 'Ana' });
  assert.equal(recriada, false);
  assert.equal(user.email, 'ana@x.com');
  assert.deepEqual(user.providerData, []);
});

test('conta criada por fora com senha própria é apagada e recriada sem a senha', async () => {
  preparar({ intruso: { uid: 'intruso', email: 'ana@x.com', emailVerified: false, customClaims: {}, providerData: [{ providerId: 'password' }] } });
  const { user, recriada } = await contaParaConvite(admin, { email: 'ana@x.com', nome: 'Ana' });
  assert.equal(recriada, true);
  assert.deepEqual(arquivos.usuariosApagados, ['intruso']);
  assert.notEqual(user.uid, 'intruso');
  assert.deepEqual(user.providerData, [], 'a senha do intruso não vale mais');
});

test('contas legítimas são reaproveitadas', async () => {
  const casos = {
    'verificada por link': { emailVerified: true, customClaims: {}, providerData: [{ providerId: 'password' }] },
    'com papel gravado': { emailVerified: false, customClaims: { papel: 'aluno' }, providerData: [{ providerId: 'password' }] },
    'criada por convite anterior (sem senha)': { emailVerified: false, customClaims: {}, providerData: [] },
  };
  for (const [nome, conta] of Object.entries(casos)) {
    preparar({ u1: { uid: 'u1', email: 'ana@x.com', ...conta } });
    const { user, recriada } = await contaParaConvite(admin, { email: 'ana@x.com', nome: 'Ana' });
    assert.equal(recriada, false, nome);
    assert.equal(user.uid, 'u1', nome);
    assert.deepEqual(arquivos.usuariosApagados, [], nome);
  }
});
