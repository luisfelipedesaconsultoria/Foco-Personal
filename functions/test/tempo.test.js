// O dia do app é o de Brasília: depois das 21h (00h UTC) "hoje" e "este mês" não podem pular para o dia seguinte.
const test = require('node:test');
const assert = require('node:assert/strict');
const { hojeBR, inicioDaSemana, limitesDoMes } = require('../lib/tempo');

test('hojeBR: 22h de Brasília ainda é o mesmo dia; 00h01 vira o próximo', () => {
  assert.equal(hojeBR(Date.parse('2026-12-31T01:30:00Z')), '2026-12-30'); // 22h30 do dia 30 em Brasília
  assert.equal(hojeBR(Date.parse('2026-12-31T03:00:00Z')), '2026-12-31'); // meia-noite em Brasília
});

test('limitesDoMes: no último dia do mês à noite o mês não vira antes da hora', () => {
  assert.deepEqual(limitesDoMes(Date.parse('2026-12-01T02:00:00Z')), { inicioMes: '2026-11-01', inicioProx: '2026-12-01' }); // 23h do dia 30/11
  assert.deepEqual(limitesDoMes(Date.parse('2026-12-01T03:00:00Z')), { inicioMes: '2026-12-01', inicioProx: '2027-01-01' });
});

test('inicioDaSemana: segunda-feira 00:00 de Brasília (03:00 UTC)', () => {
  // quarta 09/12/2026 → segunda 07/12/2026
  assert.equal(new Date(inicioDaSemana(Date.parse('2026-12-09T15:00:00Z'))).toISOString(), '2026-12-07T03:00:00.000Z');
  // domingo à noite (23h em Brasília) ainda pertence à semana que termina
  assert.equal(new Date(inicioDaSemana(Date.parse('2026-12-14T02:00:00Z'))).toISOString(), '2026-12-07T03:00:00.000Z');
});
