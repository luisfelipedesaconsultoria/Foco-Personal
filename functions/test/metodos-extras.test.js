// Registro próprio de cada método: a tela pede (CAPTURA) e o servidor guarda (CAMPOS_EXTRA) os mesmos campos.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { criarBanco, estado, chamar } = require('./_ambiente');
const { CAMPOS_EXTRA, sanitizarExtras, volumeDosExtras, CHAVES_METODO } = require('../lib/metodos');
const atribuidos = require('../api/treinos-atribuidos');
const sessoes = require('../api/treino-sessoes');

const app = () => import(pathToFileURL(path.join(__dirname, '../../src/lib/metodos.js')).href);
const treinador = () => ({ role: 'treinador', treinadorId: 't1', uid: 'uid-t1' });
const aluno = () => ({ role: 'aluno', alunoId: 'a1', treinadorId: 't1', uid: 'uid-a1' });

test('todo campo que a tela pede é um campo que o servidor aceita, com o mesmo tipo', async () => {
  const { CAPTURA, capturaDoMetodo } = await app();
  const tipos = { kg: 'kg', reps: 'reps', sim: 'sim' };
  let total = 0;
  for (const chave of Object.keys(CAPTURA)) {
    assert.ok(CHAVES_METODO.includes(chave), `método desconhecido: ${chave}`);
    const cap = capturaDoMetodo(chave, { carga: 40, reps: 10, serieIdx: 3, nSeries: 4 });
    assert.ok(cap, `${chave} deveria pedir registro na última série`);
    for (const l of cap.linhas) for (const c of l.campos) {
      total += 1;
      assert.equal(CAMPOS_EXTRA[c.id], tipos[c.tipo], `${chave}: ${c.id}`);
    }
    for (const id of cap.somaReps || []) assert.equal(CAMPOS_EXTRA[id], 'reps');
  }
  assert.ok(total >= 25, `campos ${total}`);
});

test('a tela de cada método de intensidade pede o registro certo (e só na série em que o método vale)', async () => {
  const { capturaDoMetodo, extrasIniciais, extrasParaEnviar } = await app();
  // Drop set: só na última série; carga e repetições de cada drop, o segundo drop é opcional.
  assert.equal(capturaDoMetodo('dropset', { carga: 80, reps: 10, serieIdx: 0, nSeries: 3 }), null);
  const drop = capturaDoMetodo('dropset', { carga: 80, reps: 10, serieIdx: 2, nSeries: 3 });
  assert.deepEqual(drop.linhas.map((l) => [l.rotulo, !!l.opcional]), [['Drop 1', false], ['Drop 2', true]]);
  const ini = extrasIniciais(drop);
  assert.deepEqual(ini, { drop1_carga: 60, drop1_reps: 8 }, '75% da carga, arredondado a 0,5 kg; o drop 2 começa fechado');
  assert.deepEqual(extrasParaEnviar(drop, { ...ini, intruso: 9, drop2_reps: null }), { drop1_carga: 60, drop1_reps: 8 });
  // Rest-pause: toda série, repetições depois da pausa, com a mesma carga.
  const rp = capturaDoMetodo('restpause', { carga: 50, reps: 10, serieIdx: 0, nSeries: 3 });
  assert.equal(rp.linhas[0].campos[0].id, 'mini1_reps');
  // Cluster e 21s: o total da série é a soma dos blocos.
  const cl = capturaDoMetodo('cluster', { carga: 70, reps: 9, serieIdx: 0, nSeries: 3 });
  assert.deepEqual(extrasIniciais(cl), { bloco1_reps: 3, bloco2_reps: 3, bloco3_reps: 3 });
  assert.ok(cl.somaReps.includes('bloco1_reps'));
  const v21 = capturaDoMetodo('parciais', { carga: 15, reps: 21, serieIdx: 0, nSeries: 3 });
  assert.deepEqual(extrasIniciais(v21), { fase_baixo: 7, fase_cima: 7, fase_completas: 7 });
  // Falha: pergunta se foi à falha. Unilateral: o outro lado, com carga e repetições.
  assert.equal(capturaDoMetodo('falha', { serieIdx: 1, nSeries: 3 }), null);
  assert.equal(capturaDoMetodo('falha', { serieIdx: 2, nSeries: 3 }).linhas[0].campos[0].id, 'falha');
  const uni = capturaDoMetodo('unilateral', { carga: 12, reps: 12, serieIdx: 0, nSeries: 3 });
  assert.deepEqual(extrasIniciais(uni), { lado2_carga: 12, lado2_reps: 12 });
  // Métodos de bloco e cardio não pedem nada extra (já têm a tela de bloco).
  for (const k of ['biset', 'superset', 'circuito', 'emom', 'amrap', 'tabata', 'continuo', 'normal']) assert.equal(capturaDoMetodo(k, { serieIdx: 0, nSeries: 1 }), null, k);
});

test('o servidor guarda só campos conhecidos e válidos', () => {
  assert.equal(sanitizarExtras(null), null);
  assert.equal(sanitizarExtras([1, 2]), null);
  assert.equal(sanitizarExtras({ qualquer: 5 }), null);
  assert.deepEqual(sanitizarExtras({ drop1_carga: '45', drop1_reps: 8.4, drop2_reps: -1, mini1_reps: 99999, falha: true, cumpriu: 'sim', intruso: 1 }), { drop1_carga: 45, drop1_reps: 8, falha: true });
});

test('o volume do método soma drops, mini-séries, variação fácil e o outro lado, e não duplica cluster e 21s', async () => {
  const { volumeDosExtras: cliente, resumoDosExtras } = await app();
  const casos = [
    [{ drop1_carga: 60, drop1_reps: 8, drop2_carga: 45, drop2_reps: 6 }, 80, 60 * 8 + 45 * 6],
    [{ mini1_reps: 4, mini2_reps: 3 }, 50, 7 * 50],
    [{ mec_reps: 6 }, 20, 120],
    [{ lado2_reps: 10, lado2_carga: 14 }, 16, 140],
    [{ lado2_reps: 10 }, 16, 160],
    [{ bloco1_reps: 3, bloco2_reps: 3, fase_baixo: 7, falha: true }, 100, 0],
    [null, 100, 0],
  ];
  for (const [extras, carga, esperado] of casos) {
    assert.equal(volumeDosExtras(extras, carga), esperado);
    assert.equal(cliente(extras, carga), esperado, 'cliente e servidor calculam igual');
  }
  assert.deepEqual(resumoDosExtras({ drop1_carga: 60, drop1_reps: 8, mini1_reps: 4, mini2_reps: 3, falha: true }), ['drop 60 kg × 8', 'mini-séries 4 + 3', 'foi à falha']);
});

test('marcar série com extras: guarda na série, em treino_registros, e o volume da sessão e do exercício os inclui', async () => {
  estado.banco = criarBanco({
    alunos: [{ id: 'a1', treinador_id: 't1', nome: 'Ana' }],
    exercicios: [], treinos_atribuidos: [], treino_registros: [], treino_sessoes: [], treino_feedbacks: [], revisoes_video: [], notificacoes: [],
    treinadores: [{ id: 't1', push_token: null }],
  });
  const t = estado.banco.tabelas;
  estado.usuario = treinador();
  await chamar(atribuidos, 'POST', {}, { alunoId: 'a1', dias: [{ nome: 'A', exercicios: [{ nome: 'Supino reto', metodo: 'dropset', series: [{ reps: 10, carga: 60 }, { reps: 10, carga: 60 }] }] }] });
  estado.usuario = aluno();
  await chamar(sessoes, 'POST', { acao: 'iniciar' });
  await chamar(atribuidos, 'POST', { acao: 'marcar-serie' }, { exercicioId: 'd0-0', serieIndex: 0, reps: 10, carga: 60 });
  const r = await chamar(atribuidos, 'POST', { acao: 'marcar-serie' }, { exercicioId: 'd0-0', serieIndex: 1, reps: 9, carga: 60, extras: { drop1_carga: 45, drop1_reps: 8, intruso: 1 } });
  assert.equal(r.codigo, 200);
  assert.equal(t.treino_registros[0].extras, undefined);
  assert.deepEqual(t.treino_registros[1].extras, { drop1_carga: 45, drop1_reps: 8 });
  const serie = t.treinos_atribuidos[0].treino_hoje.exercicios[0].series[1];
  assert.deepEqual(serie.extras, { drop1_carga: 45, drop1_reps: 8 });

  await chamar(atribuidos, 'POST', { acao: 'concluir-exercicio' }, { exercicioId: 'd0-0', feedback: { dificuldade: 4 } });
  assert.equal(t.treino_feedbacks[0].volume_kg, 600 + 540 + 360, 'o exercício soma o drop');
  const fim = await chamar(sessoes, 'POST', { acao: 'finalizar' }, { esforco: 8 });
  assert.equal(fim.corpo.sessao.volumeKg, 1500);

  const det = await chamar(sessoes, 'GET', { acao: 'detalhe', id: fim.corpo.sessao.id });
  assert.equal(det.codigo, 200);
  const series = det.corpo.exercicios[0].series;
  assert.equal(series[0].extras, undefined);
  assert.deepEqual(series[1].extras, { drop1_carga: 45, drop1_reps: 8 });
});
