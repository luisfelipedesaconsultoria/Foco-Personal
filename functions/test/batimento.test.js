// O batimento do descanso (src/lib/batimento.js): ritmo da animação e queda de bpm só com leitura válida.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const carregar = () => import(pathToFileURL(path.join(__dirname, '../../src/lib/batimento.js')).href);

test('o período da batida acompanha o bpm e muda de 4 em 4', async () => {
  const { periodoDaBatida } = await carregar();
  assert.equal(periodoDaBatida(120), 500);
  assert.equal(periodoDaBatida(60), 1000);
  assert.equal(periodoDaBatida(121), periodoDaBatida(120)); // dentro do mesmo degrau
  assert.equal(periodoDaBatida(122), periodoDaBatida(124));
  assert.ok(periodoDaBatida(150) < periodoDaBatida(100));
});

test('leitura inválida não vira animação', async () => {
  const { periodoDaBatida } = await carregar();
  for (const ruim of [null, undefined, 0, -5, 12, 400, NaN, 'abc']) assert.equal(periodoDaBatida(ruim), null, String(ruim));
});

test('a queda é desde o começo do descanso e nunca negativa', async () => {
  const { quedaDeBpm } = await carregar();
  assert.equal(quedaDeBpm(150, 138), 12);
  assert.equal(quedaDeBpm(150, 150), 0);
  assert.equal(quedaDeBpm(120, 135), 0); // subiu: não mostra queda negativa
  assert.equal(quedaDeBpm(null, 130), null);
  assert.equal(quedaDeBpm(150, undefined), null);
});
