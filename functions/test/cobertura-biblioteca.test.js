// A biblioteca de programas prontos cobre o que a periodização e a geração automática pedem: todas as frequências semanais,
// treino em casa e só em máquinas, cuidados com cada região do corpo e as condições de saúde mais comuns. E o ranqueador
// sabe escolher entre eles (cuidado, condição, pausa) sem mostrar treinos de situação específica para quem não está nela.
const test = require('node:test');
const assert = require('node:assert/strict');
const { programas, todosExercicios } = require('../lib/catalogo');
const { rankearTreinos } = require('../lib/periodizacao');

const PS = programas();
const MODELOS = PS.map((p, i) => ({ id: `t${i}`, nome: p.nome, nivel: p.nivel, objetivo: p.objetivo, modalidade: p.modalidade, dias: p.dias }));
const semAcento = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const doNome = (re) => PS.filter((p) => re.test(semAcento(p.nome)));

test('toda frequência semanal tem programa pronto em cada modalidade', () => {
  const dias = (m) => new Set(PS.filter((p) => p.modalidade === m).map((p) => p.dias.length));
  for (const m of ['musculacao', 'funcional', 'calistenia', 'corrida', 'ciclismo', 'natacao', 'lutas', 'futebol']) assert.ok(dias(m).has(1), `${m} em 1 dia`);
  for (const m of ['musculacao', 'funcional', 'calistenia', 'corrida', 'ciclismo', 'natacao', 'lutas', 'futebol', 'ambos']) {
    assert.ok(dias(m).has(2), `${m} em 2 dias`);
    assert.ok(dias(m).has(3), `${m} em 3 dias`);
  }
  for (const m of ['musculacao', 'funcional', 'calistenia', 'corrida', 'ciclismo', 'natacao', 'lutas', 'futebol', 'ambos']) assert.ok(dias(m).has(5), `${m} em 5 dias`);
  for (const m of ['musculacao', 'calistenia', 'corrida', 'ciclismo', 'natacao', 'lutas', 'ambos']) assert.ok(dias(m).has(6), `${m} em 6 dias`);
});

test('musculação tem 1, 2, 4, 5 e 6 dias em cada objetivo que faz sentido', () => {
  for (const obj of ['hipertrofia', 'forca', 'emagrecimento', 'saude']) {
    const n = new Set(PS.filter((p) => p.modalidade === 'musculacao' && p.objetivo === obj).map((p) => p.dias.length));
    for (const d of [1, 2, 3, 4]) assert.ok(n.has(d), `${obj} em ${d} dias`);
  }
  for (const obj of ['hipertrofia', 'forca', 'emagrecimento']) assert.ok(PS.some((p) => p.modalidade === 'musculacao' && p.objetivo === obj && p.dias.length >= 5), `${obj} em 5 ou 6 dias`);
});

test('casa (halteres, elástico e peso do corpo) e só máquinas existem em 2, 3 e 4 dias para os objetivos de academia', () => {
  for (const obj of ['hipertrofia', 'emagrecimento']) {
    for (const d of [2, 3, 4]) {
      assert.ok(PS.some((p) => p.objetivo === obj && p.dias.length === d && /casa/.test(semAcento(p.nome))), `${obj} em casa ${d} dias`);
      assert.ok(PS.some((p) => p.objetivo === obj && p.dias.length === d && /maquinas/.test(semAcento(p.nome))), `${obj} máquinas ${d} dias`);
    }
  }
  assert.ok(doNome(/casa com elastico/).length >= 4);
  assert.ok(doNome(/casa sem equipamento/).length >= 4);
});

test('há programa para cada região de cuidado e cada condição de saúde, nos níveis certos', () => {
  for (const [rotulo, re] of [['joelho', /joelho/], ['lombar', /lombar/], ['ombro', /ombro/], ['quadril', /quadril/], ['punho e cotovelo', /punho/], ['tornozelo', /tornozelo/], ['pescoço', /pescoco/]]) {
    for (const nivel of ['iniciante', 'intermediario', 'avancado']) assert.ok(doNome(re).some((p) => p.nivel === nivel), `${rotulo} ${nivel}`);
  }
  for (const [rotulo, re] of [['gestante', /gestante/], ['osteoporose', /osteoporose/], ['hérnia', /hernia/], ['pressão alta e diabetes', /pressao alta e diabetes/], ['retorno de pausa', /retorno apos pausa/], ['maturidade', /maturidade ativa/]]) {
    for (const nivel of ['iniciante', 'intermediario']) assert.ok(doNome(re).some((p) => p.nivel === nivel), `${rotulo} ${nivel}`);
  }
});

test('os programas de cuidado não usam os exercícios que o assistente de cuidados marca como risco para aquela região', () => {
  const { riscosDoExercicio } = require('../lib/adaptacao');
  const REGIAO = { quadril: /quadril livre/, punho: /punho e cotovelo/, tornozelo: /tornozelo e pes/, pescoco: /pescoco e trapezio/ };
  for (const [regiao, re] of Object.entries(REGIAO)) {
    for (const p of doNome(re).filter((x) => x.objetivo === 'saude')) {
      for (const d of p.dias) for (const e of d.exercicios) assert.deepEqual(riscosDoExercicio(e.nome, [regiao]), [], `${p.nome}: ${e.nome} é risco para ${regiao}`);
    }
  }
});

test('programas de condição de saúde não têm movimento que a condição proíbe (flexão ou torção de coluna, salto, abdominal, carga axial pesada)', () => {
  const PROIBIDO = {
    osteoporose: /cachorro|abdominal|rotacao|russian|salto|pliometr|burpee|corrida|gato-camelo|crianca|terra|stiff|good morning/,
    gestante: /abdominal|salto|pliometr|burpee|hollow|dead bug|russian|barra fixa|corrida|hiit|deitado de costas/,
    'hernia de disco': /abdominal|terra|stiff|good morning|salto|pliometr|burpee|rotacao|russian|agachamento livre|agachamento com barra|hollow/,
    'pressao alta e diabetes': /salto|pliometr|burpee|hiit|sprint|tiro|isometria maxima|valsalva/,
    'maturidade ativa': /salto|pliometr|burpee|hiit|sprint|russian|corrida/,
  };
  for (const [cond, re] of Object.entries(PROIBIDO)) {
    const ps = doNome(new RegExp(cond));
    assert.ok(ps.length >= 2, `programas de ${cond}`);
    for (const p of ps) for (const d of p.dias) for (const e of d.exercicios) assert.doesNotMatch(semAcento(e.nome), re, `${p.nome}: ${e.nome}`);
  }
});

test('o ranqueador escolhe o treino da situação do aluno e esconde os de situação específica dos demais', () => {
  const base = { objetivo: 'saude', nivel: 'iniciante', dias: 3, local: 'academia', modalidade: 'musculacao' };
  const topo = (extra) => rankearTreinos(MODELOS, { ...base, ...extra }).map((t) => semAcento(t.nome));
  assert.match(topo({ condicoes: ['gestante'] })[0], /gestante/);
  assert.match(topo({ condicoes: ['osteoporose'] })[0], /osteoporose|maturidade/);
  assert.match(topo({ idade: 67 })[0], /maturidade|osteoporose/);
  assert.match(topo({ condicoes: ['hernia'] })[0], /hernia/);
  assert.match(topo({ condicoes: ['hipertensao'] })[0], /pressao alta/);
  assert.match(topo({ pausa: true })[0], /retorno/);
  assert.match(topo({ restricoes: ['punho'] })[0], /punho/);
  assert.match(topo({ restricoes: ['tornozelo'] })[0], /tornozelo/);
  assert.match(topo({ restricoes: ['pescoco'] })[0], /pescoco/);
  assert.match(topo({ restricoes: ['quadril'] })[0], /quadril/);
  const comum = topo({});
  for (const t of comum) assert.doesNotMatch(t, /gestante|osteoporose|hernia de disco|pressao alta|retorno apos|maturidade|idosos:|jovens|punho|tornozelo|pescoco|quadril livre/, `apareceu para quem não precisa: ${t}`);
});

test('o ranqueador acha treino de 1 e 2 dias, em casa e só em máquinas, para o perfil pedido', () => {
  const rank = (p) => rankearTreinos(MODELOS, p)[0];
  assert.equal(rank({ objetivo: 'hipertrofia', nivel: 'iniciante', dias: 1, modalidade: 'musculacao' }).dias, 1);
  assert.equal(rank({ objetivo: 'emagrecimento', nivel: 'intermediario', dias: 5, modalidade: 'musculacao' }).dias, 5);
  assert.equal(rank({ modalidade: 'corrida', nivel: 'avancado', dias: 6 }).dias, 6);
  assert.equal(rank({ modalidade: 'natacao', nivel: 'avancado', dias: 2 }).dias, 2);
  assert.match(semAcento(rank({ objetivo: 'hipertrofia', nivel: 'iniciante', dias: 4, local: 'casa', modalidade: 'musculacao' }).nome), /casa/);
  assert.match(semAcento(rank({ objetivo: 'hipertrofia', nivel: 'iniciante', dias: 2, local: 'maquinas', modalidade: 'musculacao' }).nome), /maquinas/);
});

test('os exercícios novos de alongamento, casa e baixo impacto estão na biblioteca, com explicação e sem repetição de nome', () => {
  const todos = todosExercicios();
  const nomes = todos.map((e) => e.nome);
  assert.equal(new Set(nomes).size, nomes.length, 'nome repetido na biblioteca');
  for (const n of ['Alongamento de quadríceps em pé (segundos)', 'Supino com elástico em pé', 'Ponte de glúteos com halter', 'Marcha sentado (minutos)', 'Respiração diafragmática (minutos)', 'Equilíbrio em um pé com apoio (segundos)']) assert.ok(nomes.includes(n), n);
});
