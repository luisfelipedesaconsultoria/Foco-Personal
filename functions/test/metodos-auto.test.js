// Métodos avançados na prescrição: sugestão pelo perfil, aplicação nos exercícios e semana leve.
const test = require('node:test');
const assert = require('node:assert/strict');
const { sugerirMetodos, aplicarMetodos, semMetodosIntensos, metodosDosDias, APLICAVEIS } = require('../lib/metodos-auto');
const { CHAVES_METODO } = require('../lib/metodos');
const P = require('../lib/periodizacao');

const ex = (nome, n = 3, extra = {}) => ({ nome, series: Array.from({ length: n }, () => ({ reps: 10, carga: null, feita: false })), ...extra });
const treinoA = () => [
  { id: 'd0', nome: 'A', exercicios: [ex('Supino reto com barra'), ex('Puxada frontal'), ex('Crucifixo na polia'), ex('Rosca direta com barra'), ex('Tríceps corda na polia'), ex('Elevação lateral')] },
];

test('toda chave aplicável existe na lista de métodos do servidor', () => {
  for (const m of APLICAVEIS) assert.ok(CHAVES_METODO.includes(m), m);
});

test('sugestão: iniciante só com cadência e unilateral, sem recomendar', () => {
  const s = sugerirMetodos({ objetivo: 'hipertrofia', nivel: 'iniciante', modalidade: 'musculacao' });
  assert.equal(s.incluir, false);
  assert.deepEqual(s.metodos, ['tempo', 'unilateral']);
  assert.ok(s.aviso);
});

test('sugestão: avançado em hipertrofia recebe intensificadores em intensidade alta', () => {
  const s = sugerirMetodos({ objetivo: 'hipertrofia', nivel: 'avancado', modalidade: 'musculacao' });
  assert.equal(s.incluir, true);
  assert.equal(s.intensidade, 'alta');
  assert.ok(s.metodos.includes('dropset') && s.metodos.includes('superset'));
  assert.ok(s.motivos.dropset);
});

test('sugestão: com dor ou pausa, só métodos de controle', () => {
  const s = sugerirMetodos({ objetivo: 'hipertrofia', nivel: 'avancado', modalidade: 'musculacao', restricoes: ['ombro'] });
  assert.equal(s.incluir, false);
  assert.ok(!s.metodos.includes('dropset') && !s.metodos.includes('restpause'));
});

test('sugestão: modalidade de condicionamento não leva métodos de musculação', () => {
  const s = sugerirMetodos({ objetivo: 'condicionamento', nivel: 'avancado', modalidade: 'corrida' });
  assert.equal(s.incluir, false);
  assert.deepEqual(s.metodos, []);
});

test('aplicar: super-set em músculos opostos e drop set no último isolamento', () => {
  const r = aplicarMetodos(treinoA(), { metodos: ['superset', 'dropset'], intensidade: 'moderada' });
  const e = r[0].exercicios;
  const comMetodo = e.filter((x) => x.metodo);
  assert.ok(comMetodo.length >= 2 && comMetodo.length <= 3, 'respeita o orçamento do treino');
  assert.equal(e[0].metodo, 'superset');
  assert.equal(e[1].metodo, 'superset', 'supino + puxada: peito e costas');
  assert.ok(e.every((x) => !x.metodo || x.metodoAuto === true));
  const drop = e.find((x) => x.metodo === 'dropset');
  assert.ok(drop && /Elevação lateral|Tríceps|Crucifixo|Rosca/.test(drop.nome), 'drop set vai em isolamento');
});

test('aplicar: não sobrescreve o que o personal marcou e refaz sem duplicar', () => {
  const dias = treinoA();
  dias[0].exercicios[5].metodo = 'falha';
  const um = aplicarMetodos(dias, { metodos: ['dropset'], intensidade: 'leve' });
  assert.equal(um[0].exercicios[5].metodo, 'falha');
  assert.ok(!um[0].exercicios[5].metodoAuto);
  const dois = aplicarMetodos(um, { metodos: ['dropset'], intensidade: 'leve' });
  assert.equal(dois[0].exercicios.filter((x) => x.metodoAuto).length, 1);
  const tres = aplicarMetodos(dois, { metodos: [], intensidade: 'leve' });
  assert.equal(tres[0].exercicios.filter((x) => x.metodoAuto).length, 0, 'lista vazia tira os métodos do sistema');
  assert.equal(tres[0].exercicios[5].metodo, 'falha', 'e preserva o do personal');
});

test('aplicar: mobilidade, alongamento e exercícios de tempo ficam de fora; GVT e FST-7 ajustam as séries', () => {
  const dias = [{ id: 'd0', nome: 'A', exercicios: [ex('Mobilidade de quadril', 2, { tipoComplemento: 'mobilidade' }), ex('Prancha abdominal (segundos)'), ex('Agachamento livre'), ex('Leg press 45°')] }];
  const r = aplicarMetodos(dias, { metodos: ['gvt', 'fst7'], intensidade: 'alta' });
  const e = r[0].exercicios;
  assert.ok(!e[0].metodo && !e[1].metodo);
  const gvt = e.find((x) => x.metodo === 'gvt');
  const fst = e.find((x) => x.metodo === 'fst7');
  assert.equal(gvt.series.length, 10);
  assert.equal(fst.series.length, 7);
});

test('semana leve tira os métodos de intensidade e guarda qual era', () => {
  const e = { nome: 'Leg press', metodo: 'restpause', metodoAuto: true, series: [] };
  const l = semMetodosIntensos(e);
  assert.equal(l.metodo, undefined);
  assert.equal(l.metodoPausado, 'restpause');
  assert.equal(semMetodosIntensos({ nome: 'x', metodo: 'tempo' }).metodo, 'tempo');
});

test('aplicarPrescricao em semana leve não mostra o método de intensidade', () => {
  const per = { semanas: [{ n: 1, nome: 'Semana leve', tipo: 'leve', series: -1, reps: [8, 10], repsAcc: [10, 12], rir: 4 }] };
  const treino = { exercicios: [ex('Leg press 45°', 3, { metodo: 'dropset', metodoAuto: true }), ex('Rosca direta com barra', 3, { metodo: 'tempo' })] };
  const r = P.aplicarPrescricao(treino, per, { indice: 0, retorno: false }, 0);
  assert.equal(r.exercicios[0].metodo, undefined);
  assert.equal(r.exercicios[0].metodoPausado, 'dropset');
  assert.equal(r.exercicios[1].metodo, 'tempo');
});

test('metodosDosDias lê o que o sistema aplicou', () => {
  const r = aplicarMetodos(treinoA(), { metodos: ['superset', 'dropset'], intensidade: 'moderada' });
  const lido = metodosDosDias(r);
  assert.ok(lido.metodos.includes('superset'));
  assert.equal(metodosDosDias(treinoA()), null);
});
