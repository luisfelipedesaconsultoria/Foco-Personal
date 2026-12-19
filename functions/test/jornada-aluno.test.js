// Primeiros passos do aluno: um passo de cada vez, na ordem do valor, sem cardio no iPhone e com "agora não" por 7 dias.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const mod = () => import(pathToFileURL(path.join(__dirname, '../../src/lib/jornadaAluno.js')).href);
const zero = { treinou: 0, checkins: 0, avaliacoes: 0, cardio: 0 };

test('começa pelo primeiro treino e avança na ordem à medida que o aluno cumpre', async () => {
  const { proximoPassoAluno } = await mod();
  assert.equal(proximoPassoAluno(zero).proximo.id, 'treino');
  assert.equal(proximoPassoAluno({ ...zero, treinou: 1 }).proximo.id, 'checkin');
  assert.equal(proximoPassoAluno({ ...zero, treinou: 1, checkins: 2 }).proximo.id, 'fotos');
  const r = proximoPassoAluno({ treinou: 1, checkins: 1, avaliacoes: 1, cardio: 0 });
  assert.equal(r.proximo.id, 'cardio');
  assert.equal(r.proximo.premium, true);
  assert.equal(r.feitos, 3);
  assert.equal(r.total, 4);
});

test('quando tudo está feito não sobra passo (o cartão some)', async () => {
  const { proximoPassoAluno } = await mod();
  assert.equal(proximoPassoAluno({ treinou: 3, checkins: 3, avaliacoes: 1, cardio: 2 }).proximo, null);
});

test('no iPhone o passo do cardio não existe', async () => {
  const { proximoPassoAluno } = await mod();
  const r = proximoPassoAluno({ treinou: 1, checkins: 1, avaliacoes: 1, cardio: 0 }, { semCardio: true });
  assert.equal(r.proximo, null);
  assert.equal(r.total, 3);
});

test('"agora não" esconde o passo por 7 dias e mostra o seguinte', async () => {
  const { proximoPassoAluno } = await mod();
  const agora = 1_000_000;
  const adiados = { treino: agora + 1000 };
  assert.equal(proximoPassoAluno(zero, { adiados, agora }).proximo.id, 'checkin');
  assert.equal(proximoPassoAluno(zero, { adiados, agora: agora + 2000 }).proximo.id, 'treino');
});
