// Fim de ciclo da periodização: aderência, decisão de renovação (progredir ou recomeçar mais leve) e o sinal na lista Atenção.
require('./_ambiente');
const test = require('node:test');
const assert = require('node:assert/strict');
const { banco } = require('./_banco');
const { situacaoDoCiclo, cicloDoAluno, ciclosEncerrados } = require('../lib/ciclo');
const { efetivas, validarDoPersonal } = require('../lib/regras');
const { sinaisDoRadar } = require('../lib/radar');

const DIA = 24 * 3600 * 1000;
const AGORA = Date.parse('2026-12-17T12:00:00Z');
const iso = (ms) => new Date(ms).toISOString();

// Programa com periodização de `semanas` semanas, 3 treinos por semana, iniciada há `diasAtras` dias.
function programa({ id = 'p1', alunoId = 'a1', semanas = 4, diasAtras = 29, freq = 3 } = {}) {
  const inicio = iso(AGORA - diasAtras * DIA);
  return {
    id,
    aluno_id: alunoId,
    bloco_nome: 'Ciclo de hipertrofia',
    created_at: inicio,
    semanas_totais: semanas,
    programa: { dias: [{ nome: 'A' }, { nome: 'B' }, { nome: 'C' }], periodizacao: { inicio, sessoesPorSemana: freq, semanas: Array.from({ length: semanas }, (_, i) => ({ n: i + 1, tipo: 'progressao', series: 0, reps: [8, 12], rir: 2 })) } },
  };
}
// `n` sessões fechadas do programa, espalhadas desde o início do ciclo.
const sessoes = (p, n, { alunoId = 'a1', passo = 2 } = {}) =>
  Array.from({ length: n }, (_, i) => ({ aluno_id: alunoId, treino_id: p.id, iniciada_em: iso(Date.parse(p.created_at) + i * passo * DIA + 3600 * 1000), encerrada_em: iso(Date.parse(p.created_at) + i * passo * DIA + 7200 * 1000) }));

test('ciclo: aderência = sessões feitas ÷ previstas, no máximo 100%, e a decisão segue o mínimo do personal', () => {
  const p = programa({ semanas: 5, freq: 2, diasAtras: 36 }); // 10 sessões previstas
  const com = (n, minimo) => situacaoDoCiclo(p, sessoes(p, n, { passo: 4 }), { minimo, agora: AGORA });
  assert.deepEqual([com(7, 70).aderencia, com(7, 70).decisao], [70, 'progredir'], 'exatamente no mínimo já progride');
  assert.deepEqual([com(6, 70).aderencia, com(6, 70).decisao], [60, 'reconstruir']);
  assert.equal(com(6, 60).decisao, 'progredir', 'o mínimo é escolha do personal');
  assert.equal(situacaoDoCiclo(p, sessoes(p, 14, { passo: 2 }), { agora: AGORA }).aderencia, 100, 'passou do previsto: limita em 100%');
  assert.match(com(6, 70).texto, /60% \(6 de 10 sessões\), abaixo do mínimo de 70%.*recomeçar mais leve/);
  assert.match(com(8, 70).texto, /80% \(8 de 10 sessões\), acima do mínimo de 70%.*pode progredir/);
});

test('ciclo: termina quando o aluno cumpre as semanas ou quando o calendário passa do fim previsto', () => {
  const p = programa({ semanas: 4, diasAtras: 10 });
  assert.equal(situacaoDoCiclo(p, sessoes(p, 3), { agora: AGORA }).encerrado, false, 'no meio do ciclo ainda não decide');
  const aDia = sessoes(p, 8, { passo: 1 }); // cumpriu as 4 semanas em 8 dias (a semana avança por sessões feitas)
  assert.equal(situacaoDoCiclo(p, aDia, { agora: AGORA }).encerrado, true, 'cumpriu todas as semanas antes do calendário');
  const velho = programa({ semanas: 4, diasAtras: 31 });
  assert.equal(situacaoDoCiclo(velho, [], { agora: AGORA }).encerrado, true, 'calendário passou do fim: quem sumiu também precisa de decisão');
  assert.equal(situacaoDoCiclo(velho, [], { agora: AGORA }).decisao, 'reconstruir');
  assert.equal(situacaoDoCiclo({ programa: { dias: [] } }, [], { agora: AGORA }), null, 'sem periodização não há ciclo');
});

test('ciclo: só conta sessões deste programa, de depois do início', () => {
  const p = programa({ semanas: 4, diasAtras: 29 });
  const antigas = [{ aluno_id: 'a1', treino_id: 'p0', iniciada_em: iso(AGORA - 60 * DIA), encerrada_em: iso(AGORA - 60 * DIA + 3600000) }];
  assert.equal(situacaoDoCiclo(p, [...antigas, ...sessoes(p, 6)], { agora: AGORA }).feitas, 6, 'sessão de antes do ciclo não entra');
});

test('regra atencao.ciclo: vem ligada, aderência mínima 70% e escolha do personal com valores válidos', () => {
  const ef = efetivas({}, {});
  assert.deepEqual([ef.atencao.ciclo, ef.atencao.cicloAderencia], [true, 70]);
  const r = validarDoPersonal({}, { atencao: { cicloAderencia: 80, ciclo: false } });
  const depois = efetivas({ regras: r.valor }, {});
  assert.deepEqual([depois.atencao.ciclo, depois.atencao.cicloAderencia], [false, 80]);
  assert.match(validarDoPersonal({}, { atencao: { cicloAderencia: 75 } }).erro, /inválida/);
});

test('cicloDoAluno: lê o ciclo mais recente e usa o mínimo do personal; sem periodização devolve temPeriodizacao false', async () => {
  const p = programa({ semanas: 4, diasAtras: 29 });
  const tabelas = { alunos: [{ id: 'a1', treinador_id: 't1', regras: {} }], treinadores: [{ id: 't1', regras: { atencao: { cicloAderencia: 80 } } }], treinos_atribuidos: [p], treino_sessoes: sessoes(p, 10) };
  const r = await cicloDoAluno(banco(tabelas), { alunoId: 'a1', treinadorId: 't1', agora: AGORA });
  assert.deepEqual([r.temPeriodizacao, r.aderencia, r.minimo, r.decisao, r.nome], [true, 83, 80, 'progredir', 'Ciclo de hipertrofia']);
  const sem = await cicloDoAluno(banco({ ...tabelas, treinos_atribuidos: [] }), { alunoId: 'a1', treinadorId: 't1', agora: AGORA });
  assert.deepEqual(sem, { temPeriodizacao: false });
  await assert.rejects(cicloDoAluno(banco(tabelas), { alunoId: 'a1', treinadorId: 'outro', agora: AGORA }), (e) => e.status === 404);
});

test('ciclosEncerrados: só ciclos que terminaram há até 4 semanas, e o treino mais novo do aluno vale', async () => {
  const termina = programa({ id: 'p1', alunoId: 'a1', semanas: 4, diasAtras: 31 });
  const meio = programa({ id: 'p2', alunoId: 'a2', semanas: 4, diasAtras: 10 });
  const velho = programa({ id: 'p3', alunoId: 'a3', semanas: 4, diasAtras: 80 });
  const renovado = programa({ id: 'p4', alunoId: 'a4', semanas: 4, diasAtras: 40 });
  const novoDoA4 = programa({ id: 'p5', alunoId: 'a4', semanas: 6, diasAtras: 3 });
  const tabelas = { treinos_atribuidos: [termina, meio, velho, renovado, novoDoA4], treino_sessoes: [...sessoes(termina, 9, { passo: 3 }), ...sessoes(renovado, 12, { alunoId: 'a4' })] };
  const r = await ciclosEncerrados(banco(tabelas), { alunos: ['a1', 'a2', 'a3', 'a4'].map((id) => ({ id, minimo: 70 })), agora: AGORA });
  assert.deepEqual(r.map((c) => c.alunoId), ['a1'], 'a2 está no meio, a3 acabou há muito tempo e a4 já renovou');
  assert.deepEqual([r[0].aderencia, r[0].decisao, r[0].semanasDepois], [75, 'progredir', 0]);
});

test('radar: o sinal "ciclo" vem com a decisão e some quando o personal desliga', async () => {
  const p = programa({ semanas: 4, diasAtras: 33 });
  const aluno = { id: 'a1', treinador_id: 't1', nome: 'Ana Souza', status: 'ativo', regras: {}, created_at: '2026-01-01T00:00:00Z' };
  const tabelas = { alunos: [aluno], treinos_atribuidos: [p], treino_sessoes: sessoes(p, 5, { passo: 5 }), contatos: [], notificacoes: [], automacao_envios: [], agenda_faltas: [] };
  const ligado = await sinaisDoRadar(banco(tabelas), { treinador: { id: 't1', regras: {}, automacoes: {} }, alunos: [aluno], agora: AGORA });
  const ciclo = ligado.alertas.filter((a) => a.tipo === 'ciclo');
  assert.equal(ciclo.length, 1);
  assert.deepEqual([ciclo[0].aderencia, ciclo[0].decisao, ciclo[0].semanas, ciclo[0].dias], [42, 'reconstruir', 4, 0]);
  const desligado = await sinaisDoRadar(banco(tabelas), { treinador: { id: 't1', regras: { atencao: { ciclo: false } }, automacoes: {} }, alunos: [aluno], agora: AGORA });
  assert.equal(desligado.alertas.filter((a) => a.tipo === 'ciclo').length, 0);
});
