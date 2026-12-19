// A contagem do fim do treino (src/lib/contagem.js): começa em 0, sobe sem pular para trás e termina exatamente no valor.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const carregar = () => import(pathToFileURL(path.join(__dirname, '../../src/lib/contagem.js')).href);

test('começa em 0 e termina exatamente no valor', async () => {
  const { valorNaContagem, DURACAO_CONTAGEM_MS } = await carregar();
  assert.equal(valorNaContagem(1250, 0), 0);
  assert.equal(valorNaContagem(1250, DURACAO_CONTAGEM_MS), 1250);
  assert.equal(valorNaContagem(1250, DURACAO_CONTAGEM_MS * 3), 1250);
});

test('só sobe: nunca volta nem passa do valor', async () => {
  const { valorNaContagem } = await carregar();
  let anterior = -1;
  for (let t = 0; t <= 800; t += 20) {
    const v = valorNaContagem(480, t);
    assert.ok(v >= anterior, `t=${t}`);
    assert.ok(v <= 480);
    anterior = v;
  }
});

test('inteiro continua inteiro durante a contagem; decimal fica decimal', async () => {
  const { valorNaContagem } = await carregar();
  for (let t = 10; t < 700; t += 70) assert.ok(Number.isInteger(valorNaContagem(36, t)));
  const meio = valorNaContagem(7.5, 350);
  assert.ok(meio > 0 && meio < 7.5);
});

test('valor inválido não vira NaN', async () => {
  const { valorNaContagem } = await carregar();
  for (const ruim of [NaN, undefined, 'x', Infinity]) assert.equal(valorNaContagem(ruim, 300), 0);
  assert.equal(valorNaContagem(10, -5), 0);
});
