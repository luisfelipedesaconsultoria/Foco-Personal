// Finalizar sem registrar: o aluno (ou o personal, no atendimento) desfaz um treino iniciado ou finalizado sem querer.
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarBanco, estado, chamar } = require('./_ambiente');
const atribuidos = require('../api/treinos-atribuidos');
const sessoes = require('../api/treino-sessoes');

const treinador = () => ({ role: 'treinador', treinadorId: 't1', uid: 'uid-t1' });
const aluno = (id = 'a1') => ({ role: 'aluno', alunoId: id, treinadorId: 't1', uid: `uid-${id}` });
const como = (id) => ({ 'x-aluno-id': id });
const programa = { alunoId: 'a1', dias: [{ nome: 'A · Peito', exercicios: [{ nome: 'Supino reto', series: [{ reps: 10, carga: 60 }, { reps: 10, carga: 60 }] }] }] };

function preparar() {
  estado.banco = criarBanco({
    alunos: [{ id: 'a1', treinador_id: 't1', nome: 'Ana' }, { id: 'a2', treinador_id: 't1', nome: 'Bia' }],
    exercicios: [], treinos_atribuidos: [], treino_registros: [], treino_sessoes: [], treino_feedbacks: [], revisoes_video: [], notificacoes: [],
    treinadores: [{ id: 't1', push_token: null }],
  });
  return estado.banco.tabelas;
}
async function treinar(series = 2) {
  await chamar(sessoes, 'POST', { acao: 'iniciar' });
  for (let i = 0; i < series; i++) await chamar(atribuidos, 'POST', { acao: 'marcar-serie' }, { exercicioId: 'd0-0', serieIndex: i, reps: 10, carga: 62.5 });
}

test('descartar a sessão aberta apaga a sessão, as séries e o progresso do dia', async () => {
  const t = preparar();
  estado.usuario = treinador();
  await chamar(atribuidos, 'POST', {}, programa);
  estado.usuario = aluno();
  await treinar();
  assert.equal(t.treino_registros.length, 2);
  assert.equal(t.treinos_atribuidos[0].treino_hoje.exercicios[0].series[0].feita, true);

  const r = await chamar(sessoes, 'POST', { acao: 'descartar' });
  assert.equal(r.codigo, 200);
  assert.equal(r.corpo.descartada, true);
  assert.equal(t.treino_sessoes.length, 0);
  assert.equal(t.treino_registros.length, 0, 'as séries saem junto (não ficam sem sessão)');
  assert.ok(t.treinos_atribuidos[0].treino_hoje.exercicios[0].series.every((s) => !s.feita), 'o dia volta a ficar como novo');

  const de_novo = await chamar(sessoes, 'POST', { acao: 'descartar' });
  assert.equal(de_novo.corpo.descartada, false, 'sem sessão aberta não há o que apagar');
});

test('desfazer um treino já finalizado: só o último, e só em até 24 h', async () => {
  const t = preparar();
  estado.usuario = treinador();
  await chamar(atribuidos, 'POST', {}, programa);
  estado.usuario = aluno();
  await treinar();
  await chamar(atribuidos, 'POST', { acao: 'concluir-exercicio' }, { exercicioId: 'd0-0', feedback: { dificuldade: 3 } });
  const fim = await chamar(sessoes, 'POST', { acao: 'finalizar' }, { esforco: 7 });
  const id = fim.corpo.sessao.id;
  assert.equal(t.treino_sessoes.length, 1);
  assert.ok(t.treino_feedbacks.length >= 1);

  assert.equal((await chamar(sessoes, 'POST', { acao: 'descartar' }, { id: 'outro-id' })).codigo, 404);
  const velho = JSON.parse(JSON.stringify(t.treino_sessoes[0]));
  t.treino_sessoes[0].iniciada_em = new Date(Date.now() - 26 * 3600 * 1000).toISOString();
  assert.equal((await chamar(sessoes, 'POST', { acao: 'descartar' }, { id })).codigo, 400);
  t.treino_sessoes[0].iniciada_em = velho.iniciada_em;

  const r = await chamar(sessoes, 'POST', { acao: 'descartar' }, { id });
  assert.equal(r.codigo, 200);
  assert.equal(t.treino_sessoes.length, 0);
  assert.equal(t.treino_registros.length, 0);
  assert.equal(t.treino_feedbacks.length, 0);
});

test('no atendimento o personal desfaz o treino do aluno dele, e nunca o de outro aluno', async () => {
  const t = preparar();
  estado.usuario = treinador();
  await chamar(atribuidos, 'POST', {}, programa);
  await chamar(sessoes, 'POST', { acao: 'iniciar' }, {}, como('a1'));
  await chamar(atribuidos, 'POST', { acao: 'marcar-serie' }, { exercicioId: 'd0-0', serieIndex: 0, reps: 10, carga: 60 }, como('a1'));
  assert.equal(t.treino_registros.length, 1);
  const r = await chamar(sessoes, 'POST', { acao: 'descartar' }, {}, como('a1'));
  assert.equal(r.corpo.descartada, true);
  assert.equal(t.treino_sessoes.length, 0);
  assert.equal(t.treino_registros.length, 0);
  assert.equal((await chamar(sessoes, 'POST', { acao: 'descartar' }, {})).codigo, 403, 'sem o cabeçalho o personal não descarta');
});

test('descartar só mexe nas sessões de quem pede', async () => {
  const t = preparar();
  estado.usuario = treinador();
  await chamar(atribuidos, 'POST', {}, programa);
  await chamar(atribuidos, 'POST', {}, { ...programa, alunoId: 'a2' });
  estado.usuario = aluno('a2');
  await treinar(1);
  estado.usuario = aluno('a1');
  const r = await chamar(sessoes, 'POST', { acao: 'descartar' });
  assert.equal(r.corpo.descartada, false);
  assert.equal(t.treino_sessoes.length, 1);
  assert.equal(t.treino_registros.length, 1);
});
