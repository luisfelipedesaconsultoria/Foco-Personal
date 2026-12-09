// Atendimento presencial: o treinador registra o check-in e o treino do aluno no próprio celular.
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarBanco, estado, chamar, arquivos } = require('./_ambiente');
const atribuidos = require('../api/treinos-atribuidos');
const sessoes = require('../api/treino-sessoes');

const treinador = () => ({ role: 'treinador', treinadorId: 't1', uid: 'uid-t1' });
const aluno = () => ({ role: 'aluno', alunoId: 'a1', treinadorId: 't1', uid: 'uid-a1' });
const como = (id) => ({ 'x-aluno-id': id });

function preparar() {
  estado.banco = criarBanco({
    alunos: [{ id: 'a1', treinador_id: 't1', nome: 'Ana' }, { id: 'x1', treinador_id: 't2', nome: 'Outro' }],
    exercicios: [],
    treinos_atribuidos: [],
    treino_registros: [],
    treino_sessoes: [],
    treino_feedbacks: [],
    revisoes_video: [],
    notificacoes: [],
    treinadores: [{ id: 't1', push_token: 'tok-t' }],
  });
  return estado.banco.tabelas;
}
const programa = { alunoId: 'a1', dias: [{ nome: 'A · Peito', exercicios: [{ nome: 'Supino reto', series: [{ reps: 10, carga: 60 }, { reps: 10, carga: 60 }] }] }] };

test('treinador lança o treino do aluno: sessão, check-in e séries ficam no histórico do aluno', async () => {
  const t = preparar();
  estado.usuario = treinador();
  await chamar(atribuidos, 'POST', {}, programa);

  const ini = await chamar(sessoes, 'POST', { acao: 'iniciar' }, { checkin: { energia: 4, sono: 2, dor: true, dorLocal: 'lombar', obs: 'Dormiu mal' } }, como('a1'));
  assert.equal(ini.codigo, 200);
  assert.equal(ini.corpo.sessao.registradaPor, 'treinador');
  assert.deepEqual(ini.corpo.sessao.checkin, { energia: 4, sono: 2, dor: true, dorLocal: 'lombar', obs: 'Dormiu mal' });
  assert.equal(t.treino_sessoes[0].aluno_id, 'a1');

  for (let i = 0; i < 2; i++) {
    const m = await chamar(atribuidos, 'POST', { acao: 'marcar-serie' }, { exercicioId: 'd0-0', serieIndex: i, reps: 10, carga: 62.5 }, como('a1'));
    assert.equal(m.codigo, 200);
  }
  assert.equal(t.treino_registros.length, 2);
  assert.ok(t.treino_registros.every((r) => r.aluno_id === 'a1' && r.sessao_id === t.treino_sessoes[0].id));

  await chamar(atribuidos, 'POST', { acao: 'concluir-exercicio' }, { exercicioId: 'd0-0', feedback: { dificuldade: 3, dor: true, dorLocal: 'ombro' } }, como('a1'));
  arquivos.pushes.length = 0;
  const fim = await chamar(sessoes, 'POST', { acao: 'finalizar' }, { esforco: 7 }, como('a1'));
  assert.equal(fim.codigo, 200);
  assert.equal(fim.corpo.sessao.status, 'concluida');
  assert.equal(fim.corpo.sessao.registradaPor, 'treinador');
  assert.equal(arquivos.pushes.length, 0, 'o treinador não recebe push do que ele mesmo lançou');
  assert.equal(t.notificacoes.filter((n) => n.tipo === 'dor_relatada').length, 1, 'a dor fica registrada');

  // O aluno vê a sessão no histórico dele, com o check-in e quem lançou.
  estado.usuario = aluno();
  const meu = await chamar(sessoes, 'GET', {});
  assert.equal(meu.corpo.sessoes[0].registradaPor, 'treinador');
  assert.equal(meu.corpo.sessoes[0].checkin.energia, 4);
});

test('o check-in pode chegar depois de a sessão abrir, e valores fora da faixa são descartados', async () => {
  preparar();
  estado.usuario = treinador();
  await chamar(atribuidos, 'POST', {}, programa);
  await chamar(sessoes, 'POST', { acao: 'iniciar' }, {}, como('a1'));
  const r = await chamar(sessoes, 'POST', { acao: 'iniciar' }, { checkin: { energia: 9, sono: 3 } }, como('a1'));
  assert.equal(r.corpo.nova, false);
  assert.deepEqual(r.corpo.sessao.checkin, { energia: null, sono: 3, dor: false, dorLocal: null, obs: null });
});

test('só vale para aluno do próprio treinador, e só com o cabeçalho do atendimento', async () => {
  const t = preparar();
  estado.usuario = treinador();
  await chamar(atribuidos, 'POST', {}, programa);
  assert.equal((await chamar(sessoes, 'POST', { acao: 'iniciar' }, {}, como('x1'))).codigo, 404, 'aluno de outro treinador');
  assert.equal((await chamar(sessoes, 'POST', { acao: 'iniciar' }, {})).codigo, 403, 'sem o cabeçalho o treinador não treina');
  assert.equal((await chamar(atribuidos, 'POST', { acao: 'marcar-serie' }, { exercicioId: 'd0-0', serieIndex: 0, reps: 10, carga: 50 })).codigo, 403);
  assert.equal((await chamar(atribuidos, 'POST', { acao: 'marcar-serie' }, { exercicioId: 'd0-0', serieIndex: 0, reps: 10, carga: 50 }, como('x1'))).codigo, 404);
  assert.equal(t.treino_registros.length, 0);
  // O aluno comum ignora o cabeçalho: só age em si mesmo.
  estado.usuario = aluno();
  const r = await chamar(sessoes, 'POST', { acao: 'iniciar' }, {}, como('x1'));
  assert.equal(r.corpo.sessao.registradaPor, 'aluno');
  assert.equal(t.treino_sessoes[0].aluno_id, 'a1');
});

test('o personal troca um exercício do dia no atendimento; o aluno não, e só antes de começar o exercício', async () => {
  const t = preparar();
  estado.usuario = treinador();
  await chamar(atribuidos, 'POST', {}, programa);

  let r = await chamar(atribuidos, 'POST', { acao: 'trocar-exercicio' }, { exercicioId: 'd0-0', nome: 'Supino inclinado', videoUrl: 'https://youtu.be/abcdefghijk' }, como('a1'));
  assert.equal(r.codigo, 200);
  const ex = t.treinos_atribuidos[0].treino_hoje.exercicios[0];
  assert.equal(ex.nome, 'Supino inclinado');
  assert.equal(ex.trocadoDe, 'Supino reto');
  assert.equal(ex.series.length, 2, 'as séries prescritas ficam');
  assert.equal(t.treinos_atribuidos[0].programa.dias[0].exercicios[0].nome, 'Supino reto', 'o programa não muda: só o dia de hoje');

  r = await chamar(atribuidos, 'POST', { acao: 'trocar-exercicio' }, { exercicioId: 'd0-0', nome: '' }, como('a1'));
  assert.equal(r.codigo, 400);
  r = await chamar(atribuidos, 'POST', { acao: 'trocar-exercicio' }, { exercicioId: 'nao-existe', nome: 'X' }, como('a1'));
  assert.equal(r.codigo, 404);
  r = await chamar(atribuidos, 'POST', { acao: 'trocar-exercicio' }, { exercicioId: 'd0-0', nome: 'X' }, como('x1'));
  assert.equal(r.codigo, 404, 'aluno de outro personal');

  // com uma série feita, não troca mais
  await chamar(sessoes, 'POST', { acao: 'iniciar' }, {}, como('a1'));
  await chamar(atribuidos, 'POST', { acao: 'marcar-serie' }, { exercicioId: 'd0-0', serieIndex: 0, reps: 10, carga: 50 }, como('a1'));
  r = await chamar(atribuidos, 'POST', { acao: 'trocar-exercicio' }, { exercicioId: 'd0-0', nome: 'Crucifixo' }, como('a1'));
  assert.equal(r.codigo, 400);
  assert.equal(t.treinos_atribuidos[0].treino_hoje.exercicios[0].nome, 'Supino inclinado');

  // o aluno comum não troca a prescrição
  estado.usuario = aluno();
  r = await chamar(atribuidos, 'POST', { acao: 'trocar-exercicio' }, { exercicioId: 'd0-0', nome: 'Crucifixo' });
  assert.equal(r.codigo, 403);
});

test('atendimento: o aluno também pode ir na URL (?atendendo=), reserva do cabeçalho X-Aluno-Id', async () => {
  const t = preparar();
  t.treinos_atribuidos.push({ id: 'ta1', aluno_id: 'a1', treinador_id: 't1', status: 'ativo', programa, created_at: new Date().toISOString() });
  estado.usuario = treinador();
  // sem aluno nenhum: o erro que o personal via na aba Treino
  let r = await chamar(atribuidos, 'GET', {});
  assert.equal(r.codigo, 400);
  assert.match(r.corpo.error, /alunoId/);
  // com o aluno só na URL (o cabeçalho não chegou): funciona como o cabeçalho
  r = await chamar(atribuidos, 'GET', { atendendo: 'a1' });
  assert.equal(r.codigo, 200);
  // aluno de outro personal continua barrado, por qualquer caminho
  r = await chamar(atribuidos, 'GET', { atendendo: 'x1' });
  assert.equal(r.codigo, 404);
  r = await chamar(atribuidos, 'GET', {}, {}, como('x1'));
  assert.equal(r.codigo, 404);
});
