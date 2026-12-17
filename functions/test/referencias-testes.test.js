// Tabelas de referência dos testes: cada resultado cai na faixa publicada (por sexo e idade); sem tabela oficial, nada é inventado.
const test = require('node:test');
const assert = require('node:assert/strict');
const { classificar, comTabela, referenciasDoAluno, TABELAS } = require('../lib/referencias-testes');
const { efetivas, GRUPOS } = require('../lib/regras');

const COOPER = 'Teste de Cooper: corrida de 12 minutos (metros)';
const FLEXAO = 'Flexão de braço';
const CADEIRA = 'Sentar e levantar da cadeira (30 s)';

test('só os testes com tabela oficial publicada têm referência', () => {
  assert.deepEqual(comTabela().sort(), [COOPER, FLEXAO, CADEIRA].sort());
  for (const sem of ['Prancha abdominal (segundos)', 'Salto vertical com contramovimento', 'Agachamento livre', 'Corrida de 5 km: tempo (minutos)', 'Sentar e alcançar (centímetros)', 'Caminhada de 6 minutos (metros)', 'Teste que o personal criou']) {
    assert.deepEqual(classificar(sem, 100, { sexo: 'masculino', idade: 30 }), { referencia: false }, sem);
  }
  for (const t of Object.values(TABELAS)) assert.ok(t.fonte && t.citacao, 'toda tabela diz de onde veio');
});

test('Cooper 12 min: faixas de homens e mulheres por idade, com os limites exatos da tabela', () => {
  const h = (v, idade) => classificar(COOPER, v, { sexo: 'masculino', idade });
  assert.equal(h(1599, 25).rotulo, 'Fraco');
  assert.equal(h(1600, 25).rotulo, 'Abaixo da média');
  assert.equal(h(2199, 25).rotulo, 'Abaixo da média');
  assert.equal(h(2200, 25).rotulo, 'Média');
  assert.equal(h(2400, 25).rotulo, 'Acima da média');
  assert.equal(h(2800, 25).rotulo, 'Acima da média', '2800 ainda é acima da média: excelente é mais que 2800');
  assert.equal(h(2801, 25).rotulo, 'Excelente');
  assert.equal(h(2650, 35).rotulo, 'Acima da média');
  assert.equal(h(2650, 35).grupo, 'homens de 30 a 39 anos');
  assert.equal(h(1350, 55).rotulo, 'Abaixo da média');
  assert.equal(h(1350, 55).grupo, 'homens de 50 anos ou mais');
  const m = (v, idade) => classificar(COOPER, v, { sexo: 'feminino', idade });
  assert.equal(m(1499, 22).rotulo, 'Fraco');
  assert.equal(m(1800, 22).rotulo, 'Média');
  assert.equal(m(2700, 22).rotulo, 'Acima da média');
  assert.equal(m(2701, 22).rotulo, 'Excelente');
  assert.equal(m(1500, 45).rotulo, 'Média');
  assert.equal(m(1099, 60).rotulo, 'Fraco');
  assert.equal(m(2250, 60).rotulo, 'Excelente');
  const r = h(2300, 25);
  assert.equal(r.faixaTexto, '2.200 a 2.399 m');
  assert.equal(r.faixas.length, 5);
  assert.equal(r.faixas.filter((f) => f.atual).length, 1);
  assert.equal(r.nivel, 2);
  assert.match(r.citacao, /Cooper/);
});

test('Cooper: sem sexo, sem idade ou menor de 20 anos, a tabela não se aplica e diz por quê', () => {
  assert.equal(classificar(COOPER, 2400, { sexo: null, idade: 30 }).aplicavel, false);
  assert.match(classificar(COOPER, 2400, { sexo: 'masculino', idade: null }).motivo, /nascimento/);
  const jovem = classificar(COOPER, 2400, { sexo: 'masculino', idade: 17 });
  assert.equal(jovem.referencia, true);
  assert.equal(jovem.aplicavel, false);
  assert.match(jovem.motivo, /20 anos/);
  assert.equal(classificar(COOPER, 0, { sexo: 'masculino', idade: 30 }).aplicavel, false);
});

test('Flexão: tabela CSEP para homens; mulheres não são classificadas (a tabela delas é com joelhos apoiados)', () => {
  const h = (v, idade) => classificar(FLEXAO, v, { sexo: 'masculino', idade });
  assert.equal(h(16, 25).rotulo, 'Precisa melhorar');
  assert.equal(h(17, 25).rotulo, 'Razoável');
  assert.equal(h(22, 25).rotulo, 'Bom');
  assert.equal(h(29, 25).rotulo, 'Muito bom');
  assert.equal(h(36, 25).rotulo, 'Excelente');
  assert.equal(h(36, 25).faixaTexto, '36 reps ou mais');
  assert.equal(h(11, 35).rotulo, 'Precisa melhorar');
  assert.equal(h(30, 35).rotulo, 'Excelente');
  assert.equal(h(12, 45).rotulo, 'Razoável');
  assert.equal(h(21, 55).rotulo, 'Excelente');
  assert.equal(h(4, 65).rotulo, 'Precisa melhorar');
  assert.equal(h(18, 65).rotulo, 'Excelente');
  assert.equal(h(40, 70).aplicavel, false, 'acima de 69 anos não há tabela');
  assert.equal(h(40, 18).aplicavel, false, 'abaixo de 20 anos não é adotada');
  const mulher = classificar(FLEXAO, 20, { sexo: 'feminino', idade: 25 });
  assert.equal(mulher.referencia, true);
  assert.equal(mulher.aplicavel, false);
  assert.match(mulher.motivo, /joelhos/);
});

test('Cadeira em 30 s (CDC): abaixo do corte da idade e do sexo é "abaixo da média"', () => {
  const c = (v, sexo, idade) => classificar(CADEIRA, v, { sexo, idade });
  assert.equal(c(13, 'masculino', 62).abaixo, undefined);
  assert.equal(c(13, 'masculino', 62).rotulo, 'Abaixo da média');
  assert.equal(c(14, 'masculino', 62).rotulo, 'Na média ou acima');
  assert.equal(c(11, 'feminino', 62).rotulo, 'Abaixo da média');
  assert.equal(c(12, 'feminino', 62).rotulo, 'Na média ou acima');
  assert.equal(c(10, 'masculino', 82).rotulo, 'Na média ou acima');
  assert.equal(c(9, 'masculino', 82).rotulo, 'Abaixo da média');
  assert.equal(c(3, 'feminino', 92).rotulo, 'Abaixo da média');
  assert.equal(c(4, 'feminino', 92).rotulo, 'Na média ou acima');
  assert.match(c(9, 'masculino', 82).aviso, /queda/);
  assert.equal(c(9, 'masculino', 82).faixaTexto, 'abaixo da média: menos de 10 repetições');
  assert.equal(c(20, 'masculino', 59).aplicavel, false, 'só de 60 a 94 anos');
  assert.equal(c(20, 'masculino', 95).aplicavel, false);
});

test('a regra testes.classificacao vem ligada por padrão e o personal (e o aluno) podem desligar', () => {
  assert.ok(GRUPOS.testes && GRUPOS.testes.classificacao.bool);
  assert.equal(efetivas({}, {}).testes.classificacao, true);
  assert.equal(efetivas({ regras: { testes: { classificacao: false } } }, {}).testes.classificacao, false);
  assert.equal(efetivas({ regras: { testes: { classificacao: false } } }, { regras: { testes: { classificacao: true } } }).testes.classificacao, true, 'a exceção do aluno vale mais que o padrão');
});

function bancoFalso({ aluno, treinador }) {
  const linha = (nome) => (nome === 'alunos' ? aluno : treinador);
  return { from: (nome) => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: linha(nome), error: null }) }) }) }) };
}
const itens = [{ nome: COOPER, valor: 2300 }, { nome: 'Prancha abdominal (segundos)', valor: 90 }, { nome: FLEXAO, valor: 30 }];

test('referenciasDoAluno: usa sexo e idade do cadastro e devolve só "referencia: false" onde não há tabela', async () => {
  const supabase = bancoFalso({ aluno: { genero: 'masculino', data_nascimento: '1996-01-01', idade: null, regras: {} }, treinador: { regras: {} } });
  const r = await referenciasDoAluno(supabase, { alunoId: 'a', treinadorId: 't', comoPersonal: false, itens });
  assert.equal(r.oculto, false);
  assert.equal(r.itens.length, 3);
  assert.equal(r.itens[0].rotulo, 'Acima da média', '30 anos: 2.300 m cai em 2.300 a 2.700 m');
  assert.deepEqual(r.itens[1], { nome: 'Prancha abdominal (segundos)', referencia: false });
  assert.equal(r.itens[2].aplicavel, true);
});

test('referenciasDoAluno: com a regra desligada o aluno não recebe nada, mas o personal continua vendo', async () => {
  const supabase = bancoFalso({ aluno: { genero: 'feminino', idade: 30, regras: {} }, treinador: { regras: { testes: { classificacao: false } } } });
  const aluno = await referenciasDoAluno(supabase, { alunoId: 'a', treinadorId: 't', comoPersonal: false, itens });
  assert.deepEqual(aluno, { oculto: true, itens: [] });
  const personal = await referenciasDoAluno(supabase, { alunoId: 'a', treinadorId: 't', comoPersonal: true, itens });
  assert.equal(personal.oculto, false);
  assert.equal(personal.liberadoAoAluno, false);
  assert.equal(personal.itens[0].aplicavel, true);
});

test('referenciasDoAluno: entrada inválida não quebra e é limitada a 40 itens', async () => {
  const supabase = bancoFalso({ aluno: { genero: 'masculino', idade: 30, regras: {} }, treinador: { regras: {} } });
  assert.deepEqual((await referenciasDoAluno(supabase, { alunoId: 'a', treinadorId: 't', comoPersonal: true, itens: 'lixo' })).itens, []);
  const muitos = Array.from({ length: 60 }, () => ({ nome: COOPER, valor: 2000 }));
  assert.equal((await referenciasDoAluno(supabase, { alunoId: 'a', treinadorId: 't', comoPersonal: true, itens: [null, 5, ...muitos] })).itens.length, 40);
});
