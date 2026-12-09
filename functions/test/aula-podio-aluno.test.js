// Pódio da aula para o aluno: só aparece se o personal liberou (regra aula.podioAoAluno), no padrão dele ou por aluno.
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarBanco, estado, chamar } = require('./_ambiente');
const aulasApi = require('../api/aulas');
const { efetivas, validarDoPersonal, validarDoAluno } = require('../lib/regras');

const aluno = (id) => ({ role: 'aluno', treinadorId: 't1', alunoId: id, uid: `u-${id}` });

function preparar({ regrasPersonal = {}, regrasA1 = {} } = {}) {
  const sess = (aluno_id, xp, cal) => ({ aula_id: 'au1', aluno_id, xp, esforco: xp, calorias: cal, duracao_seg: 900, avg_bpm: 130, max_bpm: 160, zonas_seg: [0, 0, 600, 300, 0] });
  estado.banco = criarBanco({
    treinadores: [{ id: 't1', nome: 'Personal', regras: regrasPersonal }],
    alunos: [
      { id: 'a1', treinador_id: 't1', nome: 'Rebeca Lima', regras: regrasA1 },
      { id: 'a2', treinador_id: 't1', nome: 'Bruno Costa Silva' },
      { id: 'a3', treinador_id: 't1', nome: 'Carla Dias' },
      { id: 'a4', treinador_id: 't1', nome: 'Diego Alves' },
      { id: 'a5', treinador_id: 't1', nome: 'Fora da Aula' },
    ],
    aulas: [{ id: 'au1', treinador_id: 't1', titulo: 'Funcional', room_code: 'ABC123', iniciada_em: '2026-12-09T10:00:00Z', comecou_em: '2026-12-09T10:00:00Z', encerrada_em: '2026-12-09T11:00:00Z' }],
    foco_hr_sessions: [sess('a1', 40, 200), sess('a2', 90, 400), sess('a3', 70, 300), sess('a4', 10, 50)],
    treino_registros: [],
    periodos: [],
  });
}

test('padrão: o pódio NÃO vai para o aluno (só a própria posição)', async () => {
  preparar();
  estado.usuario = aluno('a1');
  const r = (await chamar(aulasApi, 'GET', { id: 'au1' })).corpo;
  assert.equal(r.podio, null);
  assert.equal(r.eu.posicao, 3);
});

test('liberado no padrão do personal: três primeiros com primeiro nome, XP e quem sou eu', async () => {
  preparar({ regrasPersonal: { aula: { podioAoAluno: true } } });
  estado.usuario = aluno('a1');
  const r = (await chamar(aulasApi, 'GET', { id: 'au1' })).corpo;
  assert.deepEqual(r.podio.map((p) => [p.posicao, p.nome, p.xp, p.eu]), [[1, 'Bruno', 90, false], [2, 'Carla', 70, false], [3, 'Rebeca', 40, true]]);
  assert.ok(!r.podio.some((p) => p.nome === 'Diego'), 'o 4º lugar não entra no pódio');
  assert.ok(!JSON.stringify(r.podio).includes('Costa'), 'só o primeiro nome dos colegas');
});

test('exceção por aluno: desligado para um aluno mesmo com o padrão ligado, e o contrário', async () => {
  preparar({ regrasPersonal: { aula: { podioAoAluno: true } }, regrasA1: { aula: { podioAoAluno: false } } });
  estado.usuario = aluno('a1');
  assert.equal((await chamar(aulasApi, 'GET', { id: 'au1' })).corpo.podio, null);
  preparar({ regrasA1: { aula: { podioAoAluno: true } } });
  estado.usuario = aluno('a1');
  assert.equal((await chamar(aulasApi, 'GET', { id: 'au1' })).corpo.podio.length, 3);
});

test('aluno que não participou não vê a aula nem o pódio', async () => {
  preparar({ regrasPersonal: { aula: { podioAoAluno: true } } });
  estado.usuario = aluno('a5');
  const r = await chamar(aulasApi, 'GET', { id: 'au1' });
  assert.equal(r.codigo, 404);
});

test('regra: valida, vem desligada por padrão e aceita exceção com null', () => {
  assert.equal(efetivas({}, {}).aula.podioAoAluno, false);
  assert.ok(validarDoPersonal({}, { aula: { podioAoAluno: 'sim' } }).erro);
  assert.equal(validarDoPersonal({}, { aula: { podioAoAluno: true } }).valor.aula.podioAoAluno, true);
  const ex = validarDoAluno({ aula: { podioAoAluno: true } }, { aula: { podioAoAluno: null } }).valor;
  assert.equal(ex.aula, undefined, 'null devolve ao padrão do personal');
});
