// Testes das mudanças da avaliação executiva: resumo financeiro, tolerância de atraso e gamificação,
// lista de alunos com atividade, eventos do funil e direitos do titular (exportar e excluir conta).
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarBanco, estado, chamar, arquivos } = require('./_ambiente');
const pagamentos = require('../api/pagamentos');
const config = require('../api/config-treinador');
const alunosApi = require('../api/alunos');
const conta = require('../api/conta');
const treinos = require('../api/treinos-atribuidos');
const { funil } = require('../lib/eventos');

const treinador = (id = 't1') => ({ role: 'treinador', treinadorId: id, uid: `uid-${id}` });
const aluno = (id = 'a1', t = 't1') => ({ role: 'aluno', alunoId: id, treinadorId: t, uid: `uid-${id}` });
const mesAtual = (dia) => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(dia).padStart(2, '0')}`; };

function preparar() {
  estado.banco = criarBanco({
    treinadores: [{ id: 't1', nome: 'Rafa' }],
    alunos: [
      { id: 'a1', treinador_id: 't1', nome: 'Ana', email: 'ana@x.com', status: 'ativo', push_token: 'tok', firebase_uid: 'uid-a1' },
      { id: 'a2', treinador_id: 't1', nome: 'Beto', status: 'ativo' },
      { id: 'x1', treinador_id: 't2', nome: 'Outro', status: 'ativo' },
    ],
    pagamentos: [],
    treinos_atribuidos: [],
    treino_registros: [],
    eventos: [],
  });
  arquivos.prefixosApagados.length = 0;
  arquivos.usuariosApagados.length = 0;
  return estado.banco.tabelas;
}

test('painel financeiro: recebido no mês, a receber e atrasado só do treinador', async () => {
  const t = preparar();
  t.pagamentos.push(
    { id: 'p1', aluno_id: 'a1', referencia: 'Mês', data: mesAtual(5), status: 'pago', valor: 20000 },
    { id: 'p2', aluno_id: 'a2', referencia: 'Mês', data: mesAtual(6), status: 'pago', valor: 15000 },
    { id: 'p3', aluno_id: 'a1', referencia: 'Antigo', data: '2020-01-10', status: 'pendente', valor: 10000 },
    { id: 'p4', aluno_id: 'a2', referencia: 'Futuro', data: '2099-01-10', status: 'pendente', valor: 5000 },
    { id: 'p5', aluno_id: 'x1', referencia: 'Outro', data: mesAtual(7), status: 'pago', valor: 99999 },
  );
  estado.usuario = treinador();
  const r = await chamar(pagamentos, 'GET');
  assert.equal(r.codigo, 200);
  const { previstoMes, recebidoMes, aReceber, atrasado, qtdAtrasadas } = r.corpo.resumo;
  assert.deepEqual({ previstoMes, recebidoMes, aReceber, atrasado, qtdAtrasadas }, { previstoMes: 35000, recebidoMes: 35000, aReceber: 15000, atrasado: 10000, qtdAtrasadas: 1 });
  // saúde do caixa: só do treinador; o aluno atrasado (a1) conta uma vez
  assert.equal(r.corpo.resumo.alunosAtrasados, 1);
  assert.equal(r.corpo.resumo.recebidoMesAnterior, 0);
  // cada pendência chega com o grupo em que o personal vai decidir
  const grupo = (id) => r.corpo.pendencias.find((x) => x.id === id).grupo;
  assert.deepEqual({ p3: grupo('p3'), p4: grupo('p4') }, { p3: 'atrasada', p4: 'adiante' });
});

test('tolerância de atraso e gamificação: valida limites e grava', async () => {
  const t = preparar();
  estado.usuario = treinador();
  assert.equal((await chamar(config, 'POST', {}, { toleranciaAtrasoDias: 7 })).codigo, 200);
  assert.equal(t.treinadores[0].tolerancia_atraso_dias, 7);
  assert.equal((await chamar(config, 'POST', {}, { toleranciaAtrasoDias: 31 })).codigo, 400);
  assert.equal((await chamar(config, 'POST', {}, { toleranciaAtrasoDias: 'abc' })).codigo, 400);
  assert.equal((await chamar(config, 'POST', {}, { gamificacao: false })).codigo, 200);
  assert.equal(t.treinadores[0].gamificacao, false);
  assert.equal((await chamar(config, 'POST', {}, { gamificacao: 'nao' })).codigo, 400);
  estado.usuario = aluno();
  assert.equal((await chamar(config, 'POST', {}, { gamificacao: true })).codigo, 403, 'aluno não muda a configuração do treinador');
});

test('lista de alunos traz última atividade e quem tem treino', async () => {
  const t = preparar();
  const ontem = new Date(Date.now() - 36 * 3600 * 1000).toISOString();
  t.treino_registros.push({ id: 'r1', aluno_id: 'a1', created_at: ontem });
  t.treinos_atribuidos.push({ id: 'ta1', aluno_id: 'a1' });
  estado.usuario = treinador();
  const r = await chamar(alunosApi, 'GET');
  assert.equal(r.codigo, 200);
  const ana = r.corpo.alunos.find((a) => a.id === 'a1');
  const beto = r.corpo.alunos.find((a) => a.id === 'a2');
  assert.equal(ana.diasSemTreinar, 1);
  assert.equal(ana.comTreino, true);
  assert.equal(beto.diasSemTreinar, null);
  assert.equal(beto.comTreino, false);
  assert.equal(r.corpo.alunos.find((a) => a.id === 'x1'), undefined, 'aluno de outro treinador não aparece');
});

test('funil: primeiro treino é registrado uma vez só', async () => {
  const t = preparar();
  estado.usuario = treinador();
  await chamar(treinos, 'POST', {}, { alunoId: 'a1', blocoNome: 'X', dias: [{ nome: 'A', exercicios: [{ nome: 'Supino', series: [{ reps: 10, carga: 20 }, { reps: 10, carga: 20 }] }] }] });
  estado.usuario = aluno();
  await chamar(treinos, 'POST', { acao: 'marcar-serie' }, { exercicioId: 'd0-0', serieIndex: 0, reps: 10, carga: 20 });
  await chamar(treinos, 'POST', { acao: 'marcar-serie' }, { exercicioId: 'd0-0', serieIndex: 1, reps: 10, carga: 20 });
  const tipos = t.eventos.map((e) => e.tipo);
  assert.equal(tipos.filter((x) => x === 'treino_atribuido').length, 1);
  assert.equal(tipos.filter((x) => x === 'primeiro_treino').length, 1);
  const etapas = await funil(estado.banco);
  assert.equal(etapas.find((e) => e.tipo === 'primeiro_treino').total, 1);
});

test('cobrança criada e paga viram eventos', async () => {
  const t = preparar();
  estado.usuario = treinador();
  await chamar(pagamentos, 'POST', {}, { alunoId: 'a1', referencia: 'Dez/2026', data: '2026-12-10', valor: 20000 });
  const id = t.pagamentos[0].id;
  await chamar(pagamentos, 'POST', { acao: 'marcar' }, { id, status: 'pago' });
  assert.deepEqual(t.eventos.map((e) => e.tipo), ['cobranca_criada', 'cobranca_paga']);
});

test('exportar dados: só os do aluno, sem token nem uid', async () => {
  const t = preparar();
  t.pagamentos.push({ id: 'p1', aluno_id: 'a1', referencia: 'Dez', data: '2026-12-10', status: 'pendente' }, { id: 'p9', aluno_id: 'a2', referencia: 'Outro', data: '2026-12-10', status: 'pendente' });
  estado.usuario = aluno();
  const r = await chamar(conta, 'GET', { acao: 'exportar' });
  assert.equal(r.codigo, 200);
  assert.equal(r.corpo.aluno.nome, 'Ana');
  assert.equal(r.corpo.aluno.push_token, undefined);
  assert.equal(r.corpo.aluno.firebase_uid, undefined);
  assert.deepEqual(r.corpo.pagamentos.map((p) => p.id), ['p1']);
  estado.usuario = treinador();
  assert.equal((await chamar(conta, 'GET', { acao: 'exportar' })).codigo, 403);
});

test('excluir conta: exige confirmação, apaga dados, arquivos e login', async () => {
  const t = preparar();
  estado.usuario = aluno();
  assert.equal((await chamar(conta, 'POST', { acao: 'excluir' }, {})).codigo, 400);
  assert.equal(t.alunos.length, 3);
  const r = await chamar(conta, 'POST', { acao: 'excluir' }, { confirmar: 'EXCLUIR' });
  assert.equal(r.codigo, 200);
  assert.equal(t.alunos.find((a) => a.id === 'a1'), undefined);
  assert.equal(t.alunos.length, 2, 'só o próprio aluno some');
  assert.deepEqual(arquivos.prefixosApagados, ['videos/uid-a1/', 'avatars/uid-a1/', 'fotos/uid-a1/']);
  assert.deepEqual(arquivos.usuariosApagados, ['uid-a1']);
  estado.usuario = treinador();
  assert.equal((await chamar(conta, 'POST', { acao: 'excluir' }, { confirmar: 'EXCLUIR' })).codigo, 403, 'treinador não exclui por aqui');
});
