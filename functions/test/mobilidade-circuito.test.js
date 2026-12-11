// Mobilidade e alongamento seguidos viram um circuito também quando o personal os inclui à mão no treino.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { criarBanco, estado, chamar } = require('./_ambiente');
const atribuidos = require('../api/treinos-atribuidos');

const treinador = () => ({ role: 'treinador', treinadorId: 't1', uid: 'uid-t1' });
const linha = (nome, extra = {}) => ({ nome, series: [{ reps: 10, carga: null }, { reps: 10, carga: null }], ...extra });

function preparar() {
  estado.banco = criarBanco({
    treinadores: [{ id: 't1' }],
    alunos: [{ id: 'a1', treinador_id: 't1', nome: 'Ana' }],
    exercicios: [
      { id: 'm1', nome: 'Gato vaca', categoria: 'Mobilidade', compartilhado: true },
      { id: 'm2', nome: 'Borboleta sentada', categoria: 'Alongamento', compartilhado: true },
      { id: 'p1', nome: 'Alongamento de ombro com carga', categoria: 'Peito', compartilhado: true },
    ],
    treinos_atribuidos: [],
    treino_registros: [],
    treino_sessoes: [],
    notificacoes: [],
  });
  estado.usuario = treinador();
  return estado.banco.tabelas;
}

test('mobilidade e alongamento incluídos à mão, um depois do outro, viram um circuito', async () => {
  const t = preparar();
  const r = await chamar(atribuidos, 'POST', {}, {
    alunoId: 'a1',
    dias: [{ nome: 'A', exercicios: [linha('Mobilidade de quadril'), linha('Rotação torácica'), linha('Supino reto'), linha('Alongamento de peitoral (segundos)'), linha('Alongamento de ombro (segundos)')] }],
  });
  assert.equal(r.codigo, 200);
  const ex = t.treinos_atribuidos[0].programa.dias[0].exercicios;
  assert.deepEqual(ex.map((e) => e.metodo || null), ['circuito', 'circuito', null, 'circuito', 'circuito']);
  assert.equal(ex[0].descanso, 15, 'descanso curto só no fim da volta');
  assert.equal(ex[2].descanso, undefined, 'o exercício de carga não muda');
});

test('um exercício de mobilidade sozinho continua comum', async () => {
  const t = preparar();
  await chamar(atribuidos, 'POST', {}, { alunoId: 'a1', dias: [{ nome: 'A', exercicios: [linha('Supino reto'), linha('Mobilidade de quadril'), linha('Agachamento livre')] }] });
  assert.ok(t.treinos_atribuidos[0].programa.dias[0].exercicios.every((e) => !e.metodo));
});

test('a categoria da biblioteca vale mais que o nome (e não sobra campo extra no treino)', async () => {
  const t = preparar();
  await chamar(atribuidos, 'POST', {}, {
    alunoId: 'a1',
    dias: [{ nome: 'A', exercicios: [linha('Supino reto'), linha('Gato vaca', { exercicioId: 'm1' }), linha('Borboleta sentada', { exercicioId: 'm2' }), linha('Alongamento de ombro com carga', { exercicioId: 'p1' })] }],
  });
  const ex = t.treinos_atribuidos[0].programa.dias[0].exercicios;
  assert.deepEqual(ex.map((e) => e.metodo || null), [null, 'circuito', 'circuito', null], 'o de categoria Peito não entra, mesmo com "alongamento" no nome');
  assert.ok(ex.every((e) => !('categoria' in e)));
});

test('quem já tem método próprio é respeitado', async () => {
  const t = preparar();
  await chamar(atribuidos, 'POST', {}, { alunoId: 'a1', dias: [{ nome: 'A', exercicios: [linha('Supino reto'), linha('Mobilidade de quadril', { metodo: 'biset' }), linha('Alongamento de peitoral (segundos)')] }] });
  const ex = t.treinos_atribuidos[0].programa.dias[0].exercicios;
  assert.deepEqual(ex.map((e) => e.metodo || null), [null, 'biset', null]);
});

test('a lista de nomes de mobilidade do app é a mesma do servidor', () => {
  const servidor = fs.readFileSync(path.join(__dirname, '../lib/circuito.js'), 'utf8').match(/const PELO_NOME = (\/.*\/);/)[1];
  const app = fs.readFileSync(path.join(__dirname, '../../src/lib/metodos.js'), 'utf8').match(/export const MOBILIDADE_PELO_NOME = (\/.*\/);/)[1];
  assert.equal(app, servidor);
});
