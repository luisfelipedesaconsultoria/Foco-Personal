// Zonas de corrida (ritmo e FC) e VO2 máx. estimado: as contas, de onde vem cada número e as permissões.
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarBanco, estado, chamar } = require('./_ambiente');
const Z = require('../lib/zonas-corrida');
const api = require('../api/zonas-corrida');
const { registrarTestes } = require('../lib/sessoes');
const { efetivas } = require('../lib/regras');

const COOPER = 'Teste de Cooper: corrida de 12 minutos (metros)';
const CINCO_KM = 'Corrida de 5 km: tempo (minutos)';
const treinador = (id = 't1') => ({ role: 'treinador', treinadorId: id, uid: `u-${id}` });
const aluno = (id = 'a1') => ({ role: 'aluno', treinadorId: 't1', alunoId: id });

function preparar({ regras, alunoExtra } = {}) {
  estado.banco = criarBanco({
    treinadores: [{ id: 't1', nome: 'Rafa', regras: regras || {} }, { id: 't2', nome: 'Outro' }],
    alunos: [{ id: 'a1', treinador_id: 't1', nome: 'Ana', idade: 30, fc_max: null, regras: {}, ...alunoExtra }, { id: 'a2', treinador_id: 't2', nome: 'Fora', idade: 30, regras: {} }],
    corrida_referencia: [], treino_sessoes: [], treino_registros: [], treino_feedbacks: [], treinos_atribuidos: [],
  });
  return estado.banco.tabelas;
}
const lancar = (nome, valor, unidade) => registrarTestes(estado.banco, 'a1', { exercicios: [{ nome, unidade, series: [{ carga: 0, reps: Math.max(1, Math.round(valor)), valor }] }], observacao: '', registradaPor: 'treinador' });

test('FC: as faixas são as mesmas do cardio do app (50-60, 60-70, 70-80, 80-90, 90+ da FC máxima)', () => {
  const f = Z.zonasDeFc(190);
  assert.deepEqual(f.map((x) => [x.min, x.max]), [[95, 114], [114, 133], [133, 152], [152, 171], [171, 190]]);
  assert.equal(Z.zonasDeFc(null), null);
});

test('ritmo: cinco zonas encadeadas, do lento ao rápido, e Z1 sem limite lento', () => {
  const r = Z.zonasDeRitmo(15); // 15 km/h = 4:00/km na VAM
  assert.equal(r.length, 5);
  assert.equal(r[0].maisLento, null);
  assert.equal(r[4].maisRapido, Math.round(3600 / (15 * 1.05)));
  for (let i = 1; i < 5; i += 1) assert.equal(r[i].maisLento, r[i - 1].maisRapido, 'o limite lento de uma zona é o rápido da anterior');
  for (const x of r) assert.ok(x.maisRapido > 0 && (x.maisLento === null || x.maisLento > x.maisRapido));
  assert.equal(Z.zonasDeRitmo(0), null);
});

test('Cooper: VAM é a distância sobre 12 min e o VO2 é o de Cooper (1968)', () => {
  const l = Z.leituraDoTeste(COOPER, 2800);
  assert.equal(l.vamKmh, 14);
  assert.equal(l.vo2, 51.3);
  assert.equal(Z.leituraDoTeste(COOPER, 100), null, 'valor fora do que é possível não vira zona');
});

test('5 km: VDOT de Daniels bate com a tabela (25:00 ≈ 38,3; 20:00 ≈ 49,8)', () => {
  assert.ok(Math.abs(Z.leituraDoTeste(CINCO_KM, 25).vo2 - 38.3) < 0.2);
  assert.ok(Math.abs(Z.leituraDoTeste(CINCO_KM, 20).vo2 - 49.8) < 0.2);
  const l = Z.leituraDoTeste('Corrida de 2.000 m: tempo (segundos)', 480);
  assert.ok(l.vamKmh > 13 && l.vamKmh < 16 && l.vo2 > 40);
});

test('Yo-Yo IR1 dá só o VO2 máx. (sem VAM)', () => {
  const l = Z.leituraDoTeste('Yo-Yo IR1: distância total (metros)', 1200);
  assert.equal(l.vamKmh, undefined);
  assert.equal(l.vo2, 46.5);
});

test('prioridade: VAM digitada vale mais que o teste, e o VO2 medido vale mais que tudo', () => {
  const testes = [{ nome: COOPER, data: '2026-12-01', valor: 2800 }];
  const so = Z.calcular({ fcMax: 190, testes });
  assert.equal(so.vam.origem, 'teste');
  assert.equal(so.vo2.valor, 51.3);
  const man = Z.calcular({ fcMax: 190, manual: { vamKmh: 16 }, testes });
  assert.equal(man.vam.kmh, 16);
  assert.equal(man.vam.origem, 'manual');
  assert.equal(man.vo2.origem, 'teste', 'o teste de campo ainda é mais direto que 3,5 x VAM');
  assert.ok(man.outras.some((o) => o.origem === 'vam' && o.valor === 56));
  const lab = Z.calcular({ fcMax: 190, manual: { vo2Max: 60 }, testes });
  assert.equal(lab.vo2.valor, 60);
  assert.equal(lab.vo2.origem, 'manual');
});

test('o teste mais recente com VAM manda; sem nada, só as zonas de FC e nenhum VO2', () => {
  const r = Z.calcular({ fcMax: 190, testes: [{ nome: COOPER, data: '2026-10-01', valor: 2400 }, { nome: CINCO_KM, data: '2026-12-01', valor: 25 }] });
  assert.equal(r.vam.detalhe, 'Corrida de 5 km');
  const vazio = Z.calcular({ fcMax: 190 });
  assert.equal(vazio.vam, null);
  assert.equal(vazio.vo2, null);
  assert.ok(vazio.zonas.every((z) => z.fc && z.ritmo === null));
  const semFc = Z.calcular({ fcMax: null, manual: { vamKmh: 14 } });
  assert.ok(semFc.zonas.every((z) => z.fc === null && z.ritmo));
});

test('FC de repouso só entra como último recurso (Uth), e fica de comparação quando há teste', () => {
  const so = Z.calcular({ fcMax: 190, fcRepouso: 60 });
  assert.equal(so.vo2.origem, 'repouso');
  assert.equal(so.vo2.valor, 48.5);
  const com = Z.calcular({ fcMax: 190, fcRepouso: 60, testes: [{ nome: COOPER, data: '2026-12-01', valor: 2800 }] });
  assert.equal(com.vo2.origem, 'teste');
  assert.ok(com.outras.some((o) => o.origem === 'repouso'));
});

test('o que o personal digita é validado e vazio apaga', () => {
  assert.deepEqual(Z.lerManual({ vamKmh: '15,5', fcRepouso: 58 }).valor, { vamKmh: 15.5, vo2Max: null, fcRepouso: 58 });
  assert.match(Z.lerManual({ vamKmh: 50 }).erro, /VAM/);
  assert.match(Z.lerManual({ vo2Max: 5 }).erro, /VO2/);
  assert.match(Z.lerManual({ fcRepouso: 'abc' }).erro, /repouso/);
  assert.deepEqual(Z.lerManual({}).valor, { vamKmh: null, vo2Max: null, fcRepouso: null });
});

test('API: o personal lê as zonas do aluno com FC pela idade e depois com o teste de Cooper', async () => {
  preparar();
  estado.usuario = treinador();
  let r = await chamar(api, 'GET', { alunoId: 'a1' });
  assert.equal(r.codigo, 200);
  assert.equal(r.corpo.fc.max, 187); // Tanaka: 208 - 0,7 x 30
  assert.equal(r.corpo.fc.origem, 'idade');
  assert.equal(r.corpo.vam, null);
  await lancar(COOPER, 2800, 'm');
  r = await chamar(api, 'GET', { alunoId: 'a1' });
  assert.equal(r.corpo.vam.kmh, 14);
  assert.equal(r.corpo.vo2.valor, 51.3);
  assert.equal(r.corpo.zonas[3].ritmo.maisRapido, Math.round(3600 / (14 * 0.95)));
});

test('API: salvar a VAM à mão troca as zonas e apagar volta ao teste', async () => {
  preparar();
  estado.usuario = treinador();
  await lancar(COOPER, 2800, 'm');
  let r = await chamar(api, 'POST', {}, { alunoId: 'a1', vamKmh: 16, fcRepouso: 55 });
  assert.equal(r.codigo, 200);
  assert.equal(r.corpo.vam.kmh, 16);
  assert.equal(r.corpo.vam.origem, 'manual');
  assert.equal(r.corpo.manual.fcRepouso, 55);
  assert.equal(estado.banco.tabelas.corrida_referencia.length, 1);
  r = await chamar(api, 'POST', {}, { alunoId: 'a1' });
  assert.equal(r.corpo.vam.origem, 'teste');
  assert.equal(estado.banco.tabelas.corrida_referencia.length, 0);
  r = await chamar(api, 'POST', {}, { alunoId: 'a1', vamKmh: 99 });
  assert.equal(r.codigo, 400);
});

test('API: personal de outro aluno não lê nem grava; aluno não grava', async () => {
  preparar();
  estado.usuario = treinador('t2');
  assert.notEqual((await chamar(api, 'GET', { alunoId: 'a1' })).codigo, 200);
  assert.notEqual((await chamar(api, 'POST', {}, { alunoId: 'a1', vamKmh: 15 })).codigo, 200);
  estado.usuario = aluno();
  assert.notEqual((await chamar(api, 'POST', {}, { alunoId: 'a1', vamKmh: 15 })).codigo, 200);
  assert.equal(estado.banco.tabelas.corrida_referencia.length, 0);
});

test('API: o aluno vê as próprias zonas, sem a referência manual, e o personal pode desligar para todos ou por aluno', async () => {
  preparar();
  estado.banco.tabelas.corrida_referencia.push({ aluno_id: 'a1', treinador_id: 't1', vam_kmh: 15, vo2_max: null, fc_repouso: 60 });
  estado.usuario = aluno();
  let r = await chamar(api, 'GET', {});
  assert.equal(r.corpo.visivel, true);
  assert.equal(r.corpo.vam.kmh, 15);
  assert.equal(r.corpo.manual, undefined);
  assert.equal(efetivas({ regras: {} }, { regras: {} }).cardio.zonasAluno, true);
  preparar({ regras: { cardio: { zonasAluno: false } } });
  estado.usuario = aluno();
  r = await chamar(api, 'GET', {});
  assert.deepEqual(r.corpo, { visivel: false });
  preparar({ regras: { cardio: { zonasAluno: false } }, alunoExtra: { regras: { cardio: { zonasAluno: true } } } });
  estado.usuario = aluno();
  assert.equal((await chamar(api, 'GET', {})).corpo.visivel, true, 'a exceção do aluno vale mais que o padrão do personal');
});
