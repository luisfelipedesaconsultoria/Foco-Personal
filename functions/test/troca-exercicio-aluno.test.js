// Troca de exercício pelo próprio aluno: só se o personal liberou (regra treino.trocaExercicio), no padrão dele ou por aluno.
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarBanco, estado, chamar } = require('./_ambiente');
const atribuidos = require('../api/treinos-atribuidos');
const { efetivas, validarDoPersonal, validarDoAluno } = require('../lib/regras');

const treinador = () => ({ role: 'treinador', treinadorId: 't1', uid: 'uid-t1' });
const aluno = () => ({ role: 'aluno', alunoId: 'a1', treinadorId: 't1', uid: 'uid-a1' });
const programa = { alunoId: 'a1', dias: [{ nome: 'A · Peito', exercicios: [{ nome: 'Supino reto', series: [{ reps: 10, carga: 60 }, { reps: 10, carga: 60 }] }] }] };

async function preparar({ regrasPersonal = {}, regrasAluno = {} } = {}) {
  estado.banco = criarBanco({
    treinadores: [{ id: 't1', regras: regrasPersonal }, { id: 't2' }],
    alunos: [{ id: 'a1', treinador_id: 't1', nome: 'Ana', regras: regrasAluno }],
    exercicios: [
      { id: 'e1', nome: 'Supino inclinado', categoria: 'musculacao', grupo_muscular: 'Peito', video_url: 'https://youtu.be/abcdefghijk', explicacao: 'Banco a 30 graus.', compartilhado: true, treinador_id: null },
      { id: 'e2', nome: 'Crucifixo', categoria: 'musculacao', grupo_muscular: 'Peito', compartilhado: false, treinador_id: 't1' },
      { id: 'e3', nome: 'Exercício de outro personal', categoria: 'musculacao', grupo_muscular: 'Peito', compartilhado: false, treinador_id: 't2' },
    ],
    treinos_atribuidos: [],
    treino_registros: [],
    treino_sessoes: [],
    treino_feedbacks: [],
    revisoes_video: [],
    notificacoes: [],
  });
  estado.usuario = treinador();
  await chamar(atribuidos, 'POST', {}, programa);
  estado.usuario = aluno();
  return estado.banco.tabelas;
}

test('padrão: o aluno NÃO troca exercício nem vê a biblioteca', async () => {
  await preparar();
  assert.equal((await chamar(atribuidos, 'GET', { acao: 'biblioteca-troca' })).codigo, 403);
  assert.equal((await chamar(atribuidos, 'POST', { acao: 'trocar-exercicio' }, { exercicioId: 'd0-0', substitutoId: 'e1' })).codigo, 403);
});

test('liberado no padrão do personal: o aluno escolhe da biblioteca e só vale para hoje', async () => {
  const t = await preparar({ regrasPersonal: { treino: { trocaExercicio: true } } });
  const lib = await chamar(atribuidos, 'GET', { acao: 'biblioteca-troca' });
  assert.equal(lib.codigo, 200);
  const nomes = lib.corpo.exercicios.map((e) => e.nome).sort();
  assert.deepEqual(nomes, ['Crucifixo', 'Supino inclinado'], 'só a plataforma e a biblioteca do próprio personal');

  const r = await chamar(atribuidos, 'POST', { acao: 'trocar-exercicio' }, { exercicioId: 'd0-0', substitutoId: 'e1', nome: 'Nome mandado pelo aparelho' });
  assert.equal(r.codigo, 200);
  const ex = t.treinos_atribuidos[0].treino_hoje.exercicios[0];
  assert.equal(ex.nome, 'Supino inclinado', 'o nome vem da biblioteca, não do que o aparelho mandou');
  assert.equal(ex.dica, 'Banco a 30 graus.');
  assert.equal(ex.trocadoDe, 'Supino reto');
  assert.equal(ex.series.length, 2, 'as séries prescritas ficam');
  assert.equal(t.treinos_atribuidos[0].programa.dias[0].exercicios[0].nome, 'Supino reto', 'o programa não muda');
});

test('o aluno não troca por exercício de outro personal nem sem escolher da biblioteca', async () => {
  await preparar({ regrasPersonal: { treino: { trocaExercicio: true } } });
  assert.equal((await chamar(atribuidos, 'POST', { acao: 'trocar-exercicio' }, { exercicioId: 'd0-0', substitutoId: 'e3' })).codigo, 404);
  assert.equal((await chamar(atribuidos, 'POST', { acao: 'trocar-exercicio' }, { exercicioId: 'd0-0', nome: 'Inventado' })).codigo, 404);
});

test('exceção por aluno manda mais que o padrão, nos dois sentidos', async () => {
  await preparar({ regrasPersonal: { treino: { trocaExercicio: true } }, regrasAluno: { treino: { trocaExercicio: false } } });
  assert.equal((await chamar(atribuidos, 'POST', { acao: 'trocar-exercicio' }, { exercicioId: 'd0-0', substitutoId: 'e1' })).codigo, 403);
  await preparar({ regrasAluno: { treino: { trocaExercicio: true } } });
  assert.equal((await chamar(atribuidos, 'POST', { acao: 'trocar-exercicio' }, { exercicioId: 'd0-0', substitutoId: 'e2' })).codigo, 200);
});

test('regra: padrão desligado, valida e volta ao padrão com null', () => {
  assert.equal(efetivas({}, {}).treino.trocaExercicio, false);
  assert.ok(validarDoPersonal({}, { treino: { trocaExercicio: 'sim' } }).erro);
  assert.equal(validarDoPersonal({}, { treino: { trocaExercicio: true } }).valor.treino.trocaExercicio, true);
  const ex = validarDoAluno({ treino: { trocaExercicio: true } }, { treino: { trocaExercicio: null } }).valor;
  assert.equal(ex.treino, undefined);
});
