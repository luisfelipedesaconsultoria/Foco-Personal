// Resumo rápido de cada aluno (pagamento e avaliação) para a lista do personal.
const test = require('node:test');
const assert = require('node:assert/strict');
const { montarResumo } = require('../lib/situacao-alunos');

test('pagamento: atrasado, a vencer, em dia e sem mensalidade', () => {
  const alunos = [
    { id: 'a', mensalidade_valor: 15000 }, { id: 'b', mensalidade_valor: 15000 }, { id: 'c', mensalidade_valor: 15000 }, { id: 'd' },
  ];
  const pend = [
    { aluno_id: 'a', data: '2026-12-01', aviso_pagamento_em: null },
    { aluno_id: 'a', data: '2026-12-08' },
    { aluno_id: 'b', data: '2026-12-14', aviso_pagamento_em: '2026-12-10T10:00:00Z' },
  ];
  const r = montarResumo(alunos, pend, {}, '2026-12-11');
  assert.deepEqual(r.a.pagamento, { estado: 'atrasado', atrasoDias: 10, pendentes: 2, avisou: false });
  assert.deepEqual(r.b.pagamento, { estado: 'a_vencer', venceEmDias: 3, pendentes: 1, avisou: true });
  assert.equal(r.c.pagamento.estado, 'em_dia');
  assert.equal(r.d.pagamento.estado, 'sem_mensalidade');
});

test('avaliação: feita, há quantos dias e se venceu o intervalo combinado', () => {
  const alunos = [{ id: 'a', avaliacao_intervalo_dias: 30 }, { id: 'b', avaliacao_intervalo_dias: 30 }, { id: 'c' }];
  const r = montarResumo(alunos, [], { a: '2026-10-01', b: '2026-12-01' }, '2026-12-11');
  assert.equal(r.a.avaliacao.feita, true);
  assert.equal(r.a.avaliacao.dias, 71);
  assert.equal(r.a.avaliacao.vencida, true);
  assert.equal(r.b.avaliacao.vencida, false);
  assert.deepEqual(r.c.avaliacao, { feita: false, ultimaEm: null, dias: null, intervaloDias: null, vencida: false });
});
