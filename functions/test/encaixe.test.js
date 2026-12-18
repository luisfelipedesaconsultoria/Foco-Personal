// "Antes de atribuir": o programa escolhido combina com o que o aluno contou? Só avisa; dado assumido não gera aviso.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const app = () => import(pathToFileURL(path.join(__dirname, '../../src/lib/encaixe.js')).href);
const itens = (...ids) => ids.map((id) => ({ id, origem: 'aluno' }));
const perfil = { modalidade: 'musculacao', nivel: 'iniciante', dias: 3, minutos: 45, pausa: false, conservador: false };

test('programa que combina com o aluno não gera aviso', async () => {
  const { avisosDeEncaixe } = await app();
  assert.deepEqual(avisosDeEncaixe({ perfil, itens: itens('modalidade', 'nivel', 'dias', 'minutos'), programa: { modalidade: 'musculacao', nivel: 'iniciante', dias: 3, exercicios: 5 } }), []);
});

test('modalidade, nível acima, dias a mais e tempo estourado viram avisos; o que o aluno não contou não acusa', async () => {
  const { avisosDeEncaixe } = await app();
  const prog = { modalidade: 'corrida', nivel: 'avancado', dias: 5, exercicios: 8 };
  const todos = avisosDeEncaixe({ perfil, itens: itens('modalidade', 'nivel', 'dias', 'minutos'), programa: prog });
  assert.equal(todos.filter((a) => a.tipo === 'atencao').length, 3);
  assert.ok(todos.some((a) => /minutos/.test(a.texto)));
  const assumidos = avisosDeEncaixe({ perfil, itens: [{ id: 'nivel', origem: 'assumido' }, { id: 'dias', origem: 'assumido' }, { id: 'modalidade', origem: 'assumido' }], programa: prog });
  assert.deepEqual(assumidos, []);
});

test('nível abaixo, poucos dias, pausa e condição de saúde viram dicas', async () => {
  const { avisosDeEncaixe } = await app();
  const r = avisosDeEncaixe({ perfil: { ...perfil, nivel: 'avancado', dias: 5, pausa: true, conservador: true }, itens: itens('nivel', 'dias'), programa: { modalidade: 'musculacao', nivel: 'intermediario', dias: 3, exercicios: 4 } });
  assert.ok(r.every((a) => a.tipo === 'info'));
  assert.equal(r.length, 4);
  assert.deepEqual(avisosDeEncaixe({ perfil: null, itens: [], programa: {} }), []);
});
