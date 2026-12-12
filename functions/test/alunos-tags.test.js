// Teste de tags e nota privada do treinador sobre o aluno (api/alunos.js, acao=atualizar).
//   cd functions && node --test test/
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarBanco, estado, chamar: chamarHandler } = require('./_ambiente');
const alunos = require('../api/alunos');

const chamar = (metodo, query, body) => chamarHandler(alunos, metodo, query, body);
let banco;

function preparar() {
  estado.banco = banco = criarBanco({
    alunos: [{ id: 'a1', treinador_id: 't1', nome: 'Ana', status: 'ativo', regras: {} }],
    treinadores: [{ id: 't1', nome: 'Luis Felipe' }],
  });
}
const treinador = (id = 't1') => ({ role: 'treinador', treinadorId: id });

test('grava tags (sem duplicata, até 10) e nota privada', async () => {
  preparar();
  estado.usuario = treinador();
  const r = await chamar('POST', { acao: 'atualizar' }, { alunoId: 'a1', tags: ['vip', 'manhã', 'vip', '  tarde '], notaPrivada: '  Prefere treinar em casa. ' });
  assert.equal(r.codigo, 200);
  assert.deepEqual(banco.tabelas.alunos[0].tags, ['vip', 'manhã', 'tarde']);
  assert.equal(banco.tabelas.alunos[0].nota_privada, 'Prefere treinar em casa.');

  const lista = (await chamar('GET')).corpo.alunos;
  assert.deepEqual(lista[0].tags, ['vip', 'manhã', 'tarde']);
  assert.equal(lista[0].notaPrivada, 'Prefere treinar em casa.');
});

test('mais de 10 tags: fica só com as 10 primeiras (dedupe antes do corte)', async () => {
  preparar();
  estado.usuario = treinador();
  const tags = Array.from({ length: 15 }, (_, i) => `tag${i}`);
  await chamar('POST', { acao: 'atualizar' }, { alunoId: 'a1', tags });
  assert.equal(banco.tabelas.alunos[0].tags.length, 10);
});

test('tag muito longa é recusada', async () => {
  preparar();
  estado.usuario = treinador();
  const r = await chamar('POST', { acao: 'atualizar' }, { alunoId: 'a1', tags: ['x'.repeat(25)] });
  assert.equal(r.codigo, 400);
});

test('nota privada muito longa é recusada', async () => {
  preparar();
  estado.usuario = treinador();
  const r = await chamar('POST', { acao: 'atualizar' }, { alunoId: 'a1', notaPrivada: 'x'.repeat(2001) });
  assert.equal(r.codigo, 400);
});

test('string vazia de nota privada vira null (limpa a nota)', async () => {
  preparar();
  banco.tabelas.alunos[0].nota_privada = 'Nota antiga';
  estado.usuario = treinador();
  await chamar('POST', { acao: 'atualizar' }, { alunoId: 'a1', notaPrivada: '   ' });
  assert.equal(banco.tabelas.alunos[0].nota_privada, null);
});
