// Rota TEMPORÁRIA de diagnóstico do trust proxy (apagar junto com api/diagnostico-rede.js quando o valor for fixado).
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarBanco, estado, chamar } = require('./_ambiente');
const diag = require('../api/diagnostico-rede');

test('só o admin vê os saltos de proxy e a resposta traz o cabeçalho cru', async () => {
  estado.banco = criarBanco({ treinadores: [], alunos: [] });
  estado.usuario = { role: 'treinador', uid: 'u-t1', treinadorId: 't1' };
  assert.equal((await chamar(diag, 'GET')).codigo, 403);
  estado.usuario = { role: 'admin', uid: 'adm', email: 'adm@exemplo.com' };
  const r = await chamar(diag, 'GET', {}, {}, { 'x-forwarded-for': '203.0.113.9, 10.0.0.1' });
  assert.equal(r.codigo, 200);
  assert.equal(r.corpo.saltos, 2);
  assert.equal(r.corpo.xForwardedFor, '203.0.113.9, 10.0.0.1');
  assert.equal((await chamar(diag, 'POST')).codigo, 405);
});
