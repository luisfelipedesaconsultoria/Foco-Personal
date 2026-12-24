// Registro do aparelho para os avisos (api/save-push-token.js): o aluno e o treinador guardam o token; a plataforma
// (web, ios, android) é validada para o app nativo, e quem não manda continua valendo como web.
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarBanco, estado, chamar: chamarHandler } = require('./_ambiente');
const salvar = require('../api/save-push-token');

const chamar = (metodo, query, body) => chamarHandler(salvar, metodo, query, body);
let banco;

function preparar() {
  estado.banco = banco = criarBanco({
    alunos: [{ id: 'a1', treinador_id: 't1', nome: 'Ana', push_token: null }],
    treinadores: [{ id: 't1', nome: 'Luis', push_token: null }],
    admin_aparelhos: [],
  });
}

test('guarda o token do aluno; sem plataforma vale como web (app antigo)', async () => {
  preparar();
  estado.usuario = { role: 'aluno', alunoId: 'a1', treinadorId: 't1' };
  const r = await chamar('POST', {}, { token: 'tok-1' });
  assert.equal(r.codigo, 200);
  assert.equal(banco.tabelas.alunos[0].push_token, 'tok-1');
});

test('aceita web, ios e android', async () => {
  for (const plataforma of ['web', 'ios', 'android']) {
    preparar();
    estado.usuario = { role: 'treinador', treinadorId: 't1' };
    const r = await chamar('POST', {}, { token: `tok-${plataforma}`, plataforma });
    assert.equal(r.codigo, 200, plataforma);
    assert.equal(banco.tabelas.treinadores[0].push_token, `tok-${plataforma}`);
  }
});

test('plataforma desconhecida é recusada e nada é gravado', async () => {
  preparar();
  estado.usuario = { role: 'aluno', alunoId: 'a1', treinadorId: 't1' };
  const r = await chamar('POST', {}, { token: 'tok-x', plataforma: 'windows' });
  assert.equal(r.codigo, 400);
  assert.equal(banco.tabelas.alunos[0].push_token, null);
});

test('um aparelho serve a uma conta só: o token sai de quem o usava', async () => {
  preparar();
  banco.tabelas.alunos.push({ id: 'a2', treinador_id: 't1', nome: 'Beto', push_token: 'tok-dividido' });
  estado.usuario = { role: 'aluno', alunoId: 'a1', treinadorId: 't1' };
  await chamar('POST', {}, { token: 'tok-dividido', plataforma: 'android' });
  assert.equal(banco.tabelas.alunos.find((a) => a.id === 'a2').push_token, null);
  assert.equal(banco.tabelas.alunos.find((a) => a.id === 'a1').push_token, 'tok-dividido');
});
