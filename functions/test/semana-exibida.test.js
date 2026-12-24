// "Semana NaN", "Semana null/8" e "Semana /8" não podem chegar à tela: ou os dois números válidos, ou nenhum.
const test = require('node:test');
const assert = require('node:assert/strict');
const { semanaAtual, semanaExibida } = require('../lib/programa');

test('semanaAtual sem data válida vale 1 (nunca NaN) e respeita o total', () => {
  assert.equal(semanaAtual({ created_at: null, semanas_totais: 8 }), 1);
  assert.equal(semanaAtual({ created_at: 'lixo', semanas_totais: null }), 1);
  assert.equal(semanaAtual({ created_at: new Date(Date.now() + 5 * 864e5).toISOString(), semanas_totais: 8 }), 1, 'data no futuro');
  assert.equal(semanaAtual({ created_at: new Date(Date.now() - 100 * 7 * 864e5).toISOString(), semanas_totais: 8 }), 8, 'limitada ao total');
});

test('semanaExibida: total sem semana vira semana 1; semana fora do intervalo é presa a 1..total', () => {
  assert.deepEqual(semanaExibida(null, 8), { semanaNumero: 1, semanasTotais: 8 });
  assert.deepEqual(semanaExibida(NaN, 8), { semanaNumero: 1, semanasTotais: 8 });
  assert.deepEqual(semanaExibida(undefined, 8), { semanaNumero: 1, semanasTotais: 8 });
  assert.deepEqual(semanaExibida(12, 8), { semanaNumero: 8, semanasTotais: 8 });
  assert.deepEqual(semanaExibida(0, 8), { semanaNumero: 1, semanasTotais: 8 });
  assert.deepEqual(semanaExibida(3, 8), { semanaNumero: 3, semanasTotais: 8 });
});

test('semanaExibida: sem total válido não há "semana X de Y" (nunca semanasTotais nulo com número solto de 8)', () => {
  assert.deepEqual(semanaExibida(3, null), { semanaNumero: 3, semanasTotais: null });
  assert.deepEqual(semanaExibida(3, 0), { semanaNumero: 3, semanasTotais: null });
  assert.deepEqual(semanaExibida(null, null), { semanaNumero: null, semanasTotais: null });
  assert.deepEqual(semanaExibida('x', 'y'), { semanaNumero: null, semanasTotais: null });
});
