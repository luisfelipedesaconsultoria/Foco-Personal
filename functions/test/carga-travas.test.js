// Travas do aumento de carga (escolha do personal): treinos mínimos com o exercício e teto do salto em %.
require('./_ambiente');
const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../lib/periodizacao');
const { efetivas, validarDoPersonal } = require('../lib/regras');
const { ultimaSessaoPorExercicio, travasDeCarga } = require('../lib/treino-fila');
const { banco } = require('./_banco');

const EX = { nome: 'Supino reto com barra', faixa: [8, 12], series: [{ reps: 8 }, { reps: 8 }, { reps: 8 }] };
const feita = (carga, sessoes) => ({ quando: '2026-02-01T10:00:00Z', sessoes, series: [0, 1, 2].map((serie) => ({ serie, reps: 12, carga })), melhor: { carga } });
const sug = (carga, travas, sessoes) => P.sugerirCargas({ exercicios: [EX], ultimas: { [EX.nome]: feita(carga, sessoes) }, feedbacks: { [EX.nome]: [{ dificuldade: 3 }] }, travas })[EX.nome];

test('travas: sem escolha do personal nada muda (1 treino, sem teto)', () => {
  assert.deepEqual([sug(60, {}, 1).acao, sug(60, {}, 1).cargaSugerida], ['subir', 63]);
  assert.deepEqual([sug(60, { historicoMinimo: 1, tetoSalto: 0 }, 1).acao, sug(60, undefined, undefined).cargaSugerida], ['subir', 63]);
});

test('travas: histórico mínimo segura o aumento até o exercício ter treinos suficientes e diz quantos faltam', () => {
  const um = sug(60, { historicoMinimo: 3 }, 1);
  assert.equal(um.acao, 'manter');
  assert.equal(um.cargaSugerida, 60);
  assert.match(um.motivo, /Faltam 2 treinos/);
  assert.match(sug(60, { historicoMinimo: 2 }, 1).motivo, /Falta 1 treino com este exercício/);
  assert.equal(sug(60, { historicoMinimo: 3 }, 3).acao, 'subir', 'com treinos suficientes, sobe');
});

test('travas: teto limita o salto, de 0,5 em 0,5 kg para baixo, ou segura a carga quando nem o menor salto cabe', () => {
  const limitado = sug(60, { tetoSalto: 10 }, 5); // 63 está dentro de 10%: não muda
  assert.equal(limitado.cargaSugerida, 63);
  const facil = P.sugerirCargas({ exercicios: [EX], ultimas: { [EX.nome]: feita(60, 5) }, feedbacks: { [EX.nome]: [{ dificuldade: 1 }] }, travas: { tetoSalto: 5 } })[EX.nome];
  assert.equal(facil.cargaSugerida, 63, '7,5% pediria 64,5: o teto de 5% corta em 63');
  assert.equal(facil.acao, 'subir');
  assert.match(facil.motivo, /limitado ao teto de 5%/);
  const leve = sug(8, { tetoSalto: 10 }, 5); // +1 kg = 12,5%; teto de 10% = 8,8 -> 8,5? (para baixo em 0,5)
  assert.equal(leve.cargaSugerida, 8.5);
  const minimo = sug(4, { tetoSalto: 10 }, 5); // 10% de 4 = 4,4 -> 4,0: nem o menor aumento cabe
  assert.equal(minimo.acao, 'manter');
  assert.match(minimo.motivo, /passaria do teto de 10%/);
});

test('travas: reduzir, manter e trocar por dor nunca são travados', () => {
  const dor = P.sugerirCargas({ exercicios: [EX], ultimas: { [EX.nome]: feita(60, 1) }, feedbacks: { [EX.nome]: [{ dor: true, dor_local: 'Ombro' }] }, travas: { historicoMinimo: 3, tetoSalto: 10 } })[EX.nome];
  assert.equal(dor.acao, 'trocar');
  const pesado = P.sugerirCargas({ exercicios: [EX], ultimas: { [EX.nome]: feita(60, 1) }, feedbacks: { [EX.nome]: [{ dificuldade: 5 }, { dificuldade: 4 }] }, travas: { historicoMinimo: 3 } })[EX.nome];
  assert.equal(pesado.acao, 'reduzir');
});

test('regra carga: padrão do app, escolha do personal, exceção do aluno e valores inválidos', () => {
  assert.deepEqual(efetivas({}, {}).carga, { historicoMinimo: 1, tetoSalto: 0 });
  const r = validarDoPersonal({}, { carga: { historicoMinimo: 2, tetoSalto: 15 } });
  assert.deepEqual(efetivas({ regras: r.valor }, {}).carga, { historicoMinimo: 2, tetoSalto: 15 });
  assert.deepEqual(efetivas({ regras: r.valor }, { regras: { carga: { tetoSalto: 0 } } }).carga, { historicoMinimo: 2, tetoSalto: 0 }, 'exceção só do teto');
  assert.match(validarDoPersonal({}, { carga: { tetoSalto: 12 } }).erro, /inválido/);
  assert.match(validarDoPersonal({}, { carga: { historicoMinimo: 5 } }).erro, /inválido/);
});

test('treinos distintos com o exercício: conta janelas de 4 horas, não séries', async () => {
  const reg = (h, serie) => ({ aluno_id: 'a1', exercicio_nome: 'Supino', serie_index: serie, reps: 10, carga: 40, created_at: new Date(Date.UTC(2026, 1, 1, 10 + h)).toISOString(), sessao_id: null });
  const linhas = [reg(0, 0), reg(0, 1), reg(0, 2), reg(48, 0), reg(48, 1), reg(96, 0)];
  const r = await ultimaSessaoPorExercicio(banco({ treino_registros: linhas.slice().reverse() }), 'a1');
  assert.equal(r.Supino.sessoes, 3);
  assert.equal(r.Supino.series.length, 1, 'a última sessão continua sendo só a mais recente');
});

test('travasDeCarga: junta o padrão do personal com a exceção do aluno', async () => {
  const tabelas = { treinadores: [{ id: 't1', regras: { carga: { historicoMinimo: 2, tetoSalto: 10 } } }], alunos: [{ id: 'a1', regras: { carga: { tetoSalto: 20 } } }] };
  assert.deepEqual(await travasDeCarga(banco(tabelas), 't1', 'a1'), { historicoMinimo: 2, tetoSalto: 20 });
});
