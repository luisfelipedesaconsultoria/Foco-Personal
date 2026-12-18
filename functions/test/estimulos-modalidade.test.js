// Estímulos por modalidade (corrida, ciclismo, natação, lutas, futebol): a tela e o servidor falam dos mesmos métodos,
// cada um tem explicação em 3 passos e aparece em um grupo do editor; e a biblioteca tem exercícios de corrida suficientes.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { CHAVES_METODO } = require('../lib/metodos');
const { todosExercicios } = require('../lib/catalogo');
const VIDEOS = require('../lib/catalogo/videos.json');

const app = () => import(pathToFileURL(path.join(__dirname, '../../src/lib/metodos.js')).href);
const NOVOS = ['rodagem', 'regenerativo', 'longao', 'progressivo', 'limiar', 'fartlek', 'subidas', 'vo2', 'strides', 'ritmoprova', 'repeticoes', 'escada', 'cadencia', 'forcabike', 'serienado', 'rounds', 'sprintsrep', 'pliometria', 'agilidade', 'rft', 'escadareps'];

test('cada estímulo novo existe nos dois lados, com explicação em 3 passos, e está em um grupo do editor', async () => {
  const { METODOS, GRUPOS_METODO } = await app();
  for (const k of NOVOS) {
    assert.ok(CHAVES_METODO.includes(k), `${k} falta no servidor`);
    const m = METODOS[k];
    assert.ok(m && m.nome && m.resumo && m.quando, `${k} sem texto`);
    assert.equal(m.como.length, 3, `${k}: 3 passos`);
    assert.equal(GRUPOS_METODO.filter(([, , chaves]) => chaves.includes(k)).length, 1, `${k}: em um grupo só`);
  }
  for (const [, , chaves] of GRUPOS_METODO) for (const c of chaves) assert.ok(METODOS[c], `grupo cita método inexistente: ${c}`);
});

test('o editor sugere estímulos de corrida para exercício de corrida e métodos de série para musculação', async () => {
  const { gruposParaExercicio, modalidadeDoExercicio } = await app();
  const ids = (nome, mod) => gruposParaExercicio(nome, mod).sugeridos.map(([id]) => id);
  assert.deepEqual(ids('Corrida: fartlek (minutos)', 'corrida'), ['corrida', 'condicionamento']);
  assert.equal(ids('Pedal em alta cadência (minutos)', 'musculacao')[0], 'ciclismo', 'o nome do exercício vale mais que a modalidade do programa');
  assert.equal(ids('Rounds de saco de pancada (minutos)', 'musculacao')[0], 'lutas');
  assert.equal(ids('Esteira: corrida leve (minutos)', 'ambos')[0], 'corrida');
  assert.deepEqual(ids('Supino reto com barra', 'corrida'), ['intensidade', 'estrutura', 'bloco']);
  assert.equal(modalidadeDoExercicio('Supino reto com barra'), null);
  const g = gruposParaExercicio('Corrida: fartlek (minutos)', 'corrida');
  assert.ok(g.outros.some(([id]) => id === 'intensidade'), 'o resto fica em "mais métodos"');
});

test('a biblioteca tem estímulos de corrida variados e todos com vídeo', () => {
  const nomes = todosExercicios().map((e) => e.nome);
  for (const n of ['Corrida: fartlek (minutos)', 'Pirâmide de corrida (minutos)', 'Longão com final forte (minutos)', 'Aceleradas progressivas: strides (metros)', 'Tiros de 100 m (metros)', 'Tiros de 1.600 m (metros)', 'Corrida em trilha (minutos)', 'Corrida em ritmo de 10 km (minutos)']) {
    assert.ok(nomes.includes(n), `falta ${n}`);
    assert.ok(VIDEOS[n] && VIDEOS[n].id, `${n} sem vídeo`);
  }
  const corrida = nomes.filter((n) => /corrida|tiros? de|esteira|trote|longão|fartlek|strides/i.test(n));
  assert.ok(corrida.length >= 40, `exercícios de corrida: ${corrida.length}`);
});
