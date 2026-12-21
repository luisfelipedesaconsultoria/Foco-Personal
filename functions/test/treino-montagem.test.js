// Treino de musculação montado do zero pelo perfil: volume por músculo, divisão, exercícios seguros, tempo e as variáveis de um toque do personal.
const test = require('node:test');
const assert = require('node:assert/strict');
const { montarTreino, POOLS, DIVISOES_POR_DIAS, MINUTOS } = require('../lib/treino-montagem');
const { riscosDoExercicio } = require('../lib/adaptacao');

// Os exercícios de peito de qualquer nível da biblioteca (o treino montado não leva o grupo, só o nome).
const PEITO = new Set([...POOLS.PEITO_COMP, ...POOLS.PEITO_ISO].flat());
const peitoDoDia = (d) => d.exercicios.find((e) => PEITO.has(e.nome))?.nome;

const series = (t, g) => t.volumeSemanal[g] || 0;
const total = (t) => Object.values(t.volumeSemanal).reduce((a, b) => a + b, 0);
const nomes = (t) => t.dias.flatMap((d) => d.exercicios.map((e) => e.nome));

test('o treino sai pronto do perfil, com dias, séries, repetições e o porquê de cada decisão', () => {
  const t = montarTreino({ objetivo: 'hipertrofia', nivel: 'intermediario', dias: 4, local: 'academia', minutos: 60 });
  assert.equal(t.dias.length, 4);
  for (const d of t.dias) {
    assert.ok(d.exercicios.length >= 3, `${d.nome} tem exercícios`);
    for (const e of d.exercicios) assert.ok(e.series.length >= 1 && e.series[0].reps > 0, e.nome);
  }
  assert.ok(t.porque.length >= 4);
  assert.equal(t.variaveis.divisao, 'ul4');
  assert.ok(t.opcoes.divisoes.some((d) => d.sugerida));
});

test('o volume sobe com o nível e muda com o objetivo', () => {
  const base = { dias: 6, local: 'academia', minutos: 90 }; // com 6 dias o tempo de 90 min não corta o volume do avançado
  const ini = montarTreino({ ...base, objetivo: 'hipertrofia', nivel: 'iniciante' });
  const inter = montarTreino({ ...base, objetivo: 'hipertrofia', nivel: 'intermediario' });
  const av = montarTreino({ ...base, objetivo: 'hipertrofia', nivel: 'avancado' });
  assert.ok(total(ini) < total(inter) && total(inter) < total(av), `${total(ini)} < ${total(inter)} < ${total(av)}`);
  const saude = montarTreino({ ...base, objetivo: 'saude', nivel: 'intermediario' });
  assert.ok(total(saude) < total(inter), 'saúde pede menos séries que hipertrofia');
});

test('cada músculo é treinado duas vezes por semana quando os dias permitem', () => {
  const ul = montarTreino({ objetivo: 'hipertrofia', nivel: 'intermediario', dias: 4, local: 'academia', minutos: 90 }, { divisao: 'ul4' });
  assert.equal(ul.dias.filter((d) => /Superiores/.test(d.nome)).length, 2);
  assert.equal(ul.dias.filter((d) => /Inferiores/.test(d.nome)).length, 2);
});

test('o personal muda a divisão, o volume, o tempo e a ênfase com um toque, e o treino se refaz', () => {
  const perfil = { objetivo: 'hipertrofia', nivel: 'intermediario', dias: 4, local: 'academia', minutos: 90 };
  const padrao = montarTreino(perfil);
  const outra = montarTreino(perfil, { divisao: 'pplf4' });
  assert.equal(outra.variaveis.divisao, 'pplf4');
  assert.notEqual(outra.dias[0].nome, padrao.dias[0].nome);
  const mais = montarTreino(perfil, { volume: 'mais' });
  const menos = montarTreino(perfil, { volume: 'menos' });
  assert.ok(total(menos) < total(padrao) && total(padrao) < total(mais));
  const curto = montarTreino(perfil, { minutos: 30 });
  assert.ok(Math.max(...curto.minutosPorDia) <= 30 + 4, `treino de ${Math.max(...curto.minutosPorDia)} min`);
  assert.ok(total(curto) < total(padrao));
  assert.match(curto.avisos.join(' '), /30 minutos/);
  const enf = montarTreino(perfil, { enfase: ['gluteos'] });
  assert.ok(series(enf, 'gluteos') > series(padrao, 'gluteos'));
  const variado = montarTreino(perfil, { variar: 1 });
  assert.notDeepEqual(nomes(variado), nomes(padrao));
});

test('divisão inválida para a quantidade de dias volta para a sugerida (nada quebra)', () => {
  const t = montarTreino({ objetivo: 'hipertrofia', nivel: 'iniciante', dias: 3, local: 'academia' }, { divisao: 'ppl6' });
  assert.ok(DIVISOES_POR_DIAS[3].includes(t.variaveis.divisao));
  assert.equal(t.dias.length, 3);
});

test('cuidados do aluno: nenhum exercício de risco para a região marcada', () => {
  const t = montarTreino({ objetivo: 'hipertrofia', nivel: 'intermediario', dias: 4, local: 'academia', restricoes: ['joelho', 'ombro'], minutos: 75 });
  for (const n of nomes(t)) assert.deepEqual(riscosDoExercicio(n, ['joelho', 'ombro']), [], n);
  assert.match(t.porque.join(' '), /Cuidados com joelho, ombro/);
});

test('local: em casa e só máquinas usam exercícios dos seus próprios grupos da biblioteca', () => {
  const casa = montarTreino({ objetivo: 'saude', nivel: 'iniciante', dias: 3, local: 'casa' });
  const maq = montarTreino({ objetivo: 'saude', nivel: 'iniciante', dias: 3, local: 'maquinas' });
  assert.notDeepEqual(nomes(casa), nomes(maq));
  assert.ok(nomes(casa).some((n) => /Flexão|Agachamento|Ponte|Prancha/i.test(n)));
});

test('iniciante repete os exercícios nos dias; os outros variam', () => {
  const ini = montarTreino({ objetivo: 'hipertrofia', nivel: 'iniciante', dias: 3, local: 'academia' }, { divisao: 'fb3' });
  const peitoIni = ini.dias.map(peitoDoDia);
  assert.equal(new Set(peitoIni.filter(Boolean)).size, 1, 'mesmo exercício de peito nos três dias');
  const av = montarTreino({ objetivo: 'hipertrofia', nivel: 'avancado', dias: 4, local: 'academia', minutos: 90 }, { divisao: 'ul4' });
  const peitoAv = av.dias.filter((d) => /Superiores/.test(d.nome)).map(peitoDoDia);
  assert.notEqual(peitoAv[0], peitoAv[1]);
});

test('idade, pausa e esforço conservador reduzem o volume e explicam por quê', () => {
  const perfil = { objetivo: 'hipertrofia', nivel: 'intermediario', dias: 3, local: 'academia', minutos: 90 };
  const base = montarTreino(perfil);
  const idoso = montarTreino({ ...perfil, idade: 65 });
  const pausa = montarTreino({ ...perfil, pausa: true });
  assert.ok(total(idoso) < total(base) && total(pausa) < total(base));
  assert.match(idoso.porque.join(' '), /60 anos/);
  assert.match(pausa.porque.join(' '), /pausa/);
});

test('condição de saúde gera aviso para revisar com o médico; entradas inválidas usam o padrão', () => {
  const t = montarTreino({ objetivo: 'hipertrofia', nivel: 'iniciante', dias: 3, local: 'academia', condicoes: ['hipertensao'] });
  assert.match(t.avisos.join(' '), /liberação do médico/);
  const sujo = montarTreino({ objetivo: 'x', nivel: 'y', dias: 99, local: 'lua' }, { volume: 'enorme', minutos: 7, divisao: 'nada' });
  assert.equal(sujo.objetivo, 'hipertrofia');
  assert.equal(sujo.nivel, 'iniciante');
  assert.equal(sujo.dias.length, 6);
  assert.ok(MINUTOS.includes(sujo.variaveis.minutos));
  assert.equal(sujo.variaveis.volume, 'padrao');
});

test('o treino tem o formato que o atribuir aceita: nome, séries com repetições, sem exercício repetido no dia', () => {
  const t = montarTreino({ objetivo: 'emagrecimento', nivel: 'intermediario', dias: 3, local: 'academia', minutos: 75 });
  for (const d of t.dias) {
    const n = d.exercicios.map((e) => e.nome);
    assert.equal(new Set(n).size, n.length, `${d.nome} repete exercício`);
    for (const e of d.exercicios) {
      assert.equal(typeof e.nome, 'string');
      assert.ok(Array.isArray(e.series) && e.series.every((s) => typeof s.reps === 'number' && s.feita === false));
      assert.equal(e.grupo, undefined, 'o campo interno de grupo não vai para o treino do aluno');
    }
  }
  assert.ok(t.dias.some((d) => d.exercicios.some((e) => /minutos/.test(e.nome))), 'emagrecimento fecha o treino com cardio leve');
});

test('o treino montado traz só os exercícios do dia: aquecimento e volta à calma são da corrida, não do menu Treinos', () => {
  const t = montarTreino({ objetivo: 'hipertrofia', nivel: 'intermediario', dias: 4, local: 'academia', minutos: 75 });
  for (const d of t.dias) assert.ok(d.exercicios.every((e) => !e.fase && !e.tipoComplemento), d.nome);
  assert.equal(t.variaveis.blocos, undefined);
  assert.equal(t.opcoes.blocos, undefined);
});

test('o tempo por treino respeita o limite escolhido', () => {
  const t = montarTreino({ objetivo: 'hipertrofia', nivel: 'avancado', dias: 4, local: 'academia' }, { minutos: 45 });
  assert.ok(Math.max(...t.minutosPorDia) <= 45 + 4, `treino de ${Math.max(...t.minutosPorDia)} min`);
});

test('o motor usa também os exercícios da biblioteca revisada, todos existentes, e os programas prontos não mudam', () => {
  const { todosExercicios } = require('../lib/catalogo');
  const { EXISTENTES_EN } = require('../lib/catalogo/exercicios-existentes');
  const { AMPLIACAO } = require('../lib/catalogo/pools-biblioteca');
  const { POOLS: PRONTOS } = require('../lib/catalogo/programas-musculacao');
  const { LOTE7 } = require('../lib/catalogo/exercicios-lote7');
  const existem = new Set([...todosExercicios().map((e) => e.nome), ...Object.keys(EXISTENTES_EN)]);
  const novos = new Set(LOTE7.map((l) => l[0]));
  for (const [chave, niveis] of Object.entries(AMPLIACAO)) {
    assert.ok(PRONTOS[chave], `lista ${chave} não existe no motor`);
    for (const lista of niveis) for (const nome of lista) assert.ok(novos.has(nome) && existem.has(nome), `${chave}: ${nome} não está na biblioteca`);
  }
  // O que os programas prontos usam fica no começo de cada lista, na mesma ordem.
  for (const [chave, niveis] of Object.entries(PRONTOS)) niveis.forEach((lista, i) => assert.deepEqual(POOLS[chave][i].slice(0, lista.length), lista, chave));
  // Variando, o motor chega aos exercícios novos.
  const vistos = new Set();
  for (let v = 0; v < 30; v += 1) for (const d of montarTreino({ objetivo: 'hipertrofia', nivel: 'avancado', dias: 5, local: 'academia', minutos: 90 }, { variar: v }).dias) for (const e of d.exercicios) if (novos.has(e.nome)) vistos.add(e.nome);
  assert.ok(vistos.size >= 8, `só ${vistos.size} exercícios novos apareceram`);
});
