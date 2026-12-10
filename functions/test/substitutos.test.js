// Substitutos na troca do exercício, unidade em tempo e circuito de mobilidade/alongamento.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const catalogo = require('../lib/catalogo');
const U = require('../lib/unidades');
const { circuitoDeMobilidade } = require('../lib/circuito');

const front = (arq) => import(pathToFileURL(path.join(__dirname, '../../src/lib', arq)).href);

const lib = [
  ['Supino reto com barra', 'Força', 'Peito', 'Barra'],
  ['Supino inclinado com halteres', 'Força', 'Peito', 'Halteres'],
  ['Supino na máquina', 'Força', 'Peito', 'Máquina'],
  ['Flexão de braço', 'Força', 'Peito', 'Peso do corpo'],
  ['Crucifixo com halteres', 'Força', 'Peito', 'Halteres'],
  ['Peck deck (voador)', 'Força', 'Peito', 'Máquina'],
  ['Prancha abdominal (segundos)', 'Força', 'Abdômen', 'Peso do corpo'],
  ['Bicicleta ergométrica (minutos)', 'Cardio', 'Cardio', 'Ergômetro'],
  ['Esteira: corrida leve (minutos)', 'Cardio', 'Cardio', 'Ergômetro'],
  ['Remada baixa na polia', 'Força', 'Costas', 'Polia / cabo'],
  ['Remada na máquina', 'Força', 'Costas', 'Máquina'],
  ['Remada curvada com barra', 'Força', 'Costas', 'Barra'],
  ['Puxada frontal', 'Força', 'Costas', 'Polia / cabo'],
  ['Pulldown com braços retos', 'Força', 'Costas', 'Polia / cabo'],
  ['Agachamento livre', 'Força', 'Quadríceps', 'Barra'],
  ['Leg press 45°', 'Força', 'Quadríceps', 'Máquina'],
  ['Cadeira extensora', 'Força', 'Quadríceps', 'Máquina'],
  ['Alongamento de quadríceps', 'Mobilidade', 'Quadríceps', 'Peso do corpo'],
  ['Alongamento de panturrilha', 'Mobilidade', 'Panturrilha', 'Peso do corpo'],
  ['Alongamento de posterior de coxa', 'Mobilidade', 'Posterior de coxa', 'Peso do corpo'],
  ['Gato-camelo', 'Mobilidade', 'Coluna', 'Peso do corpo'],
].map(([nome, categoria, grupoMuscular, equipamento], i) => ({ id: `e${i}`, nome, categoria, grupoMuscular, equipamento, videoUrl: 'https://youtu.be/x' }));

test('a lista de exercícios em tempo do app é a mesma do servidor', async () => {
  const m = await front('metodos.js');
  assert.equal(m.TEMPO_PELO_NOME.source, U.TEMPO_PELO_NOME.source);
  for (const n of ['Alongamento de quadríceps', 'Postura da criança', 'Agachamento isométrico na parede', 'Prancha abdominal (segundos)']) {
    assert.equal(m.unidadeDoExercicio(n).chave, 's', n);
    assert.equal(U.unidadeDoNome(n), 'seg', n);
  }
  for (const n of ['Alongamento mundial (world’s greatest stretch)', 'Supino reto com barra', 'Gato-camelo']) assert.equal(m.unidadeDoExercicio(n).chave, 'reps', n);
});

test('substitutos: supino troca por outros supinos e não por qualquer coisa do peito', async () => {
  const { sugerirSubstitutos } = await front('substitutos.js');
  const r = sugerirSubstitutos({ nome: 'Supino reto com barra' }, lib);
  const diretos = r.diretos.map((x) => x.e.nome);
  assert.deepEqual(new Set(diretos), new Set(['Supino inclinado com halteres', 'Supino na máquina', 'Flexão de braço']));
  // Crucifixo e voador trabalham o peito, mas é outro movimento: ficam na segunda lista.
  assert.deepEqual(new Set(r.musculo.map((x) => x.e.nome)), new Set(['Crucifixo com halteres', 'Peck deck (voador)']));
  assert.ok(!diretos.includes('Supino reto com barra'));
});

test('substitutos: só o que tem a mesma unidade e o mesmo tipo de trabalho', async () => {
  const { sugerirSubstitutos } = await front('substitutos.js');
  const prancha = sugerirSubstitutos({ nome: 'Prancha abdominal (segundos)' }, lib);
  assert.equal(prancha.diretos.length + prancha.musculo.length, 0, 'nenhum exercício de repetições entra no lugar de um de segundos');
  const cardio = sugerirSubstitutos({ nome: 'Bicicleta ergométrica (minutos)' }, lib);
  assert.deepEqual(cardio.diretos.map((x) => x.e.nome), ['Esteira: corrida leve (minutos)']);
  const alonga = sugerirSubstitutos({ nome: 'Alongamento de quadríceps' }, lib);
  assert.ok(alonga.diretos.length === 0 && alonga.musculo.every((x) => x.e.categoria === 'Mobilidade'), 'alongamento só troca por mobilidade ou alongamento');
});

test('substitutos: remada por remada, puxada por puxada, agachamento por agachamento; exclui o que já está no treino', async () => {
  const { sugerirSubstitutos } = await front('substitutos.js');
  assert.deepEqual(new Set(sugerirSubstitutos({ nome: 'Remada baixa na polia' }, lib).diretos.map((x) => x.e.nome)), new Set(['Remada na máquina', 'Remada curvada com barra']));
  assert.deepEqual(sugerirSubstitutos({ nome: 'Puxada frontal' }, lib).diretos.map((x) => x.e.nome), []);
  const ag = sugerirSubstitutos({ nome: 'Agachamento livre' }, lib, { excluir: ['Leg press 45°'] });
  assert.deepEqual(ag.diretos.map((x) => x.e.nome), []);
  assert.deepEqual(ag.musculo.map((x) => x.e.nome), ['Cadeira extensora']);
  const lp = sugerirSubstitutos({ nome: 'Agachamento livre' }, lib);
  assert.deepEqual(lp.diretos.map((x) => x.e.nome), ['Leg press 45°']);
});

test('substitutos: com equipamento diferente vem primeiro (aparelho ocupado é o motivo comum)', async () => {
  const { sugerirSubstitutos } = await front('substitutos.js');
  const r = sugerirSubstitutos({ nome: 'Supino reto com barra' }, lib);
  assert.notEqual(r.diretos[0].e.equipamento, 'Barra');
  assert.match(r.diretos[0].motivo, /Mesmo movimento/);
});

test('circuito: mobilidade e alongamento seguidos viram um bloco; o resto fica como está', () => {
  const linhas = [
    { nome: 'Agachamento livre', series: [{ reps: 10 }] },
    { nome: 'Gato-camelo', series: [{ reps: 10 }] },
    { nome: 'Alongamento de quadríceps', series: [{ reps: 30 }] },
    { nome: 'Esteira: corrida leve (minutos)', series: [{ reps: 10 }] },
    { nome: 'Alongamento de panturrilha', series: [{ reps: 30 }] },
    { nome: 'Prancha abdominal (segundos)', series: [{ reps: 30 }], metodo: 'isometria' },
  ];
  const r = circuitoDeMobilidade(linhas, (n) => ({ 'Gato-camelo': 'Mobilidade', 'Alongamento de quadríceps': 'Mobilidade' })[n] || '');
  assert.deepEqual(r.map((l) => l.metodo || null), [null, 'circuito', 'circuito', null, null, 'isometria']);
  assert.equal(r[1].descanso, 15);
  assert.equal(linhas[1].metodo, undefined, 'não altera a lista de entrada');
});

test('programas prontos: todo dia com 2 ou mais alongamentos seguidos tem circuito e série em segundos', () => {
  const programas = catalogo.programas();
  let circuitos = 0;
  for (const p of programas) {
    for (const d of p.dias) {
      const seg = d.exercicios.filter((e) => e.metodo === 'circuito');
      circuitos += seg.length;
      for (const e of seg) assert.ok(e.series.length >= 1 && e.descanso > 0, `${p.nome}: ${e.nome}`);
      for (const e of d.exercicios) if (U.unidadeDoNome(e.nome) === 'seg') for (const s of e.series) assert.ok(s.reps >= 5 && s.reps <= 120, `${p.nome}: ${e.nome} ${s.reps}`);
    }
  }
  assert.ok(circuitos > 100, `circuitos ${circuitos}`);
});

test('sincronizar põe em circuito a mobilidade dos programas da plataforma que já estavam no banco, sem mexer no que foi editado', async () => {
  const { criarBanco, estado } = require('./_ambiente');
  const { sincronizar, programas } = catalogo;
  const comCircuito = programas().filter((x) => x.dias.some((d) => d.exercicios.filter((e) => e.metodo === 'circuito').length >= 2));
  const [p, q] = comCircuito;
  const sem = (dias) => dias.map((d) => ({ ...d, exercicios: d.exercicios.map(({ metodo, descanso, ...resto }) => (metodo === 'circuito' ? resto : { ...(metodo ? { metodo } : {}), ...(descanso ? { descanso } : {}), ...resto })) }));
  const dp = p.dias.findIndex((d) => d.exercicios.some((e) => e.metodo === 'circuito'));
  const dq = q.dias.findIndex((d) => d.exercicios.some((e) => e.metodo === 'circuito'));
  const antigoP = sem(p.dias);
  const antigoQ = sem(q.dias).map((d, i) => (i === dq ? { ...d, exercicios: [...d.exercicios, { nome: 'Exercício do admin', series: [{ reps: 10 }] }] } : d));
  estado.banco = criarBanco({
    exercicios: [],
    treinos_templates: [
      { id: 'tp1', nome: p.nome, compartilhado: true, treinador_id: null, catalogo_chave: p.chave, dias: antigoP, exercicios: antigoP[0].exercicios },
      { id: 'tp2', nome: q.nome, compartilhado: true, treinador_id: null, catalogo_chave: q.chave, dias: antigoQ, exercicios: antigoQ[0].exercicios },
    ],
    plataforma_config: [],
  });
  const r = await sincronizar(estado.banco);
  assert.ok(r.programasComCircuito >= 1);
  const t = estado.banco.tabelas.treinos_templates;
  const novoP = t.find((x) => x.id === 'tp1');
  const circ = novoP.dias[dp].exercicios.filter((e) => e.metodo === 'circuito');
  assert.ok(circ.length >= 2 && circ.every((e) => e.descanso > 0), 'circuito aplicado');
  assert.deepEqual(t.find((x) => x.id === 'tp2').dias[dq], antigoQ[dq], 'o dia editado fica como está');
  const r2 = await sincronizar(estado.banco);
  assert.equal(r2.programasComCircuito, 0, 'idempotente');
});
