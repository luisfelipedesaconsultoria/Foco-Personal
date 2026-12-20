// Tabelas de referência dos testes: cada resultado cai na faixa publicada (por sexo e idade); sem tabela oficial, nada é inventado.
const test = require('node:test');
const assert = require('node:assert/strict');
const { classificar, comTabela, comEdital, editaisDoTeste, EDITAIS, referenciasDoAluno, TABELAS } = require('../lib/referencias-testes');
const { efetivas, GRUPOS } = require('../lib/regras');

const COOPER = 'Teste de Cooper: corrida de 12 minutos (metros)';
const FLEXAO = 'Flexão de braço';
const CADEIRA = 'Sentar e levantar da cadeira (30 s)';

test('só os testes com tabela oficial publicada têm referência', () => {
  assert.deepEqual(comTabela().sort(), [COOPER, FLEXAO, CADEIRA, 'Timed Up and Go (segundos)', 'Equilíbrio em 4 estágios (CDC STEADI)', 'Sentar e levantar 5 vezes (segundos)', 'Velocidade de marcha de 4 m (segundos)', 'Força de preensão manual (dinamômetro)'].sort());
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


const TUG = 'Timed Up and Go (segundos)';
const QUATRO = 'Equilíbrio em 4 estágios (CDC STEADI)';
const CINCO = 'Sentar e levantar 5 vezes (segundos)';
const MARCHA = 'Velocidade de marcha de 4 m (segundos)';
const PREENSAO = 'Força de preensão manual (dinamômetro)';

test('idosos: TUG e equilíbrio do CDC (65+), cadeira de 5 vezes, marcha e preensão do EWGSOP2 (60+)', () => {
  const idoso = { sexo: 'feminino', idade: 70 };
  assert.equal(classificar(TUG, 11.9, idoso).rotulo, 'Abaixo do corte de risco');
  assert.equal(classificar(TUG, 12, idoso).rotulo, 'Risco de queda', '12 segundos ou mais é risco');
  assert.equal(classificar(TUG, 12, idoso).nivel, 1);
  assert.equal(classificar(TUG, 10, { sexo: 'feminino', idade: 62 }).aplicavel, false, 'o corte do CDC vale a partir dos 65 anos');
  assert.equal(classificar(TUG, 10, { sexo: 'feminino' }).aplicavel, false, 'sem idade, não classifica');
  assert.equal(classificar(QUATRO, 2, idoso).rotulo, 'Risco de queda', 'não segurou o tandem (3 estágios)');
  assert.equal(classificar(QUATRO, 3, idoso).rotulo, 'Segurou a posição tandem');
  assert.equal(classificar(CINCO, 15, idoso).rotulo, 'Dentro do esperado', '15 s não passa do corte (mais de 15)');
  assert.equal(classificar(CINCO, 15.1, idoso).rotulo, 'Baixa força muscular');
  assert.equal(classificar(MARCHA, 5, idoso).rotulo, 'Desempenho físico baixo', '4 m em 5 s = 0,8 m/s');
  assert.equal(classificar(MARCHA, 4.9, idoso).rotulo, 'Acima do corte');
  assert.equal(classificar(PREENSAO, 26.9, { sexo: 'masculino', idade: 70 }).rotulo, 'Baixa força muscular');
  assert.equal(classificar(PREENSAO, 27, { sexo: 'masculino', idade: 70 }).rotulo, 'Acima do corte');
  assert.equal(classificar(PREENSAO, 15.9, idoso).rotulo, 'Baixa força muscular', 'mulheres: corte de 16 kg');
  assert.equal(classificar(PREENSAO, 16, idoso).rotulo, 'Acima do corte');
  assert.equal(classificar(PREENSAO, 30, { idade: 70 }).aplicavel, false, 'a preensão depende do sexo');
  for (const nome of [TUG, QUATRO, CINCO, MARCHA, PREENSAO]) assert.ok(classificar(nome, 10, idoso).citacao.length > 40, nome);
});

test('concursos: o aluno é comparado com o mínimo e a nota máxima de cada edital, por sexo', () => {
  const barra = (v, sexo) => editaisDoTeste('Barra fixa', v, sexo);
  const pf = barra(2, 'masculino').find((e) => e.id === 'pf2021');
  assert.equal(pf.atingiu, true, 'PF: 2 flexões é o mínimo');
  assert.equal(pf.minimo, '2 reps ou mais');
  assert.equal(barra(1, 'masculino').find((e) => e.id === 'pf2021').atingiu, false);
  assert.equal(barra(5, 'masculino').find((e) => e.id === 'pf2021').notaMaxima, true, 'PF: 5 flexões é a nota máxima');
  assert.equal(barra(8, 'masculino').find((e) => e.id === 'prf2021').notaMaxima, false, 'PRF pede 9 para a nota máxima');
  assert.equal(barra(9, 'masculino').find((e) => e.id === 'prf2021').notaMaxima, true);
  assert.equal(barra(1, 'feminino').find((e) => e.id === 'espcex2026').atingiu, true, 'Exército: 1 barra para mulheres');
  assert.equal(barra(1, 'feminino').find((e) => e.id === 'pf2021'), undefined, 'PF e PRF usam a suspensão para as mulheres, não a barra');
  const susp = editaisDoTeste('Barra fixa: suspensão com queixo acima (segundos)', 14, 'feminino');
  assert.equal(susp.find((e) => e.id === 'pf2021').atingiu, false, 'PF: mínimo de 15 s');
  assert.equal(susp.find((e) => e.id === 'prf2021').atingiu, true, 'PRF: mínimo de 10 s');
  assert.equal(editaisDoTeste('Barra fixa: suspensão com queixo acima (segundos)', 14, 'masculino').length, 0, 'homens fazem a barra dinâmica');
});

test('concursos: provas em que menos é melhor (shuttle e natação) exigem ser melhor que o limite quando o edital diz "abaixo de"', () => {
  const shuttle = (v, sexo) => editaisDoTeste('Shuttle run 9,14 m com blocos (segundos)', v, sexo)[0];
  assert.equal(shuttle(13.99, 'masculino').atingiu, true);
  assert.equal(shuttle(14, 'masculino').atingiu, false, 'PRF: 14 segundos ou mais reprova');
  assert.equal(shuttle(10.99, 'masculino').notaMaxima, true);
  assert.equal(shuttle(11, 'masculino').notaMaxima, false, 'a nota máxima é abaixo de 11 s');
  assert.equal(shuttle(15.5, 'feminino').atingiu, true);
  assert.equal(shuttle(16, 'feminino').atingiu, false);
  assert.equal(shuttle(12, 'masculino').minimo, 'abaixo de 14 s');
  const nado = (v, sexo) => editaisDoTeste('Nado de 50 m: tempo (segundos)', v, sexo)[0];
  assert.equal(nado(56, 'masculino').atingiu, true);
  assert.equal(nado(56.01, 'masculino').atingiu, false);
  assert.equal(nado(49.9, 'masculino').notaMaxima, true);
  assert.equal(nado(64, 'feminino').atingiu, true);
});

test('concursos: Cooper, salto, abdominal e flexão batem com o texto dos editais', () => {
  const por = (nome, v, sexo) => Object.fromEntries(editaisDoTeste(nome, v, sexo).map((e) => [e.id, e]));
  const c = por(COOPER, 2450, 'masculino');
  assert.equal(c.espcex2026.atingiu, true, 'EsPCEx: 2.450 m para homens');
  assert.equal(c.prf2021.atingiu, true);
  assert.equal(c.pf2021.notaMaxima, false, 'PF: nota máxima é mais de 2.600 m');
  assert.equal(por(COOPER, 2601, 'masculino').pf2021.notaMaxima, true);
  assert.equal(por(COOPER, 2600, 'masculino').pf2021.notaMaxima, false);
  assert.equal(por(COOPER, 2099, 'feminino').espcex2026.atingiu, false);
  assert.equal(por(COOPER, 2100, 'feminino').espcex2026.atingiu, true);
  assert.equal(por('Salto horizontal (broad jump)', 200, 'masculino').pf2021.notaMaxima, true);
  assert.equal(por('Salto horizontal (broad jump)', 200, 'masculino').prf2021.atingiu, false, 'PRF: mínimo de 2,01 m para homens');
  assert.equal(por('Abdominal completo (sit-up)', 28, 'feminino').prf2021.atingiu, true);
  assert.equal(por('Abdominal completo (sit-up)', 27, 'feminino').prf2021.atingiu, false);
  assert.equal(por('Flexão de braço', 12, 'feminino').espcex2026.atingiu, true, 'EsPCEx: 12 flexões sem apoio de joelhos para mulheres');
  assert.equal(por('Abdominal supra em 3 minutos', 30, 'masculino').espcex2026.atingiu, true);
});

test('concursos: sem sexo no cadastro o edital pede o dado; teste sem edital devolve lista vazia; todo edital cita a fonte', () => {
  const r = editaisDoTeste('Barra fixa', 5, null);
  assert.ok(r.length >= 2 && r.every((e) => e.aplicavel === false && /sexo/.test(e.motivo)));
  assert.deepEqual(editaisDoTeste('Prancha abdominal (segundos)', 90, 'masculino'), []);
  assert.deepEqual(editaisDoTeste('Barra fixa', 0, 'masculino').map((e) => e.atingiu), [null, null, null], 'sem resultado, não afirma nada');
  for (const e of EDITAIS) {
    assert.ok(/Edital/.test(e.completo) && e.completo.length > 60, e.id);
    for (const [prova, sexos] of Object.entries(e.provas)) {
      assert.ok(comEdital().includes(prova));
      for (const p of Object.values(sexos)) assert.ok(p.min > 0 && ['maior', 'menor'].includes(p.sentido), `${e.id} ${prova}`);
    }
  }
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
  assert.deepEqual(r.itens[1], { nome: 'Prancha abdominal (segundos)', referencia: false, editais: [] });
  assert.equal(r.itens[0].editais.length, 3, 'o Cooper aparece nos três editais');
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
