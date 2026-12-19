// Cobrar em um toque: o Financeiro lista quem ainda falta cobrar neste mês e a cobrança nasce com o que já foi combinado.
// Desfazer: a cobrança criada por engano some, mas só nos primeiros minutos e enquanto ninguém mexeu nela.
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarBanco, estado, chamar } = require('./_ambiente');
const pagamentos = require('../api/pagamentos');
const { efetivas } = require('../lib/regras');
const { somarDias, hojeBR } = require('../lib/agenda');
const { podeDesfazer, sugerirCobrancas, proximoVencimento, referenciaDe } = require('../lib/cobranca');

const treinador = () => ({ role: 'treinador', treinadorId: 't1', uid: 'uid-t1' });
const hoje = () => hojeBR();
const noMes = () => `${hoje().slice(0, 8)}01`;

function preparar({ trein = {}, alunos } = {}) {
  estado.banco = criarBanco({
    treinadores: [{ id: 't1', nome: 'Rafa', ...trein }],
    alunos: alunos || [
      { id: 'a1', treinador_id: 't1', nome: 'Ana', status: 'ativo', mensalidade_valor: 15000 },
      { id: 'a2', treinador_id: 't1', nome: 'Beto', status: 'ativo', mensalidade_valor: 20000 },
      { id: 'a3', treinador_id: 't1', nome: 'Caio', status: 'ativo' },
      { id: 'x1', treinador_id: 't2', nome: 'Outro', status: 'ativo', mensalidade_valor: 9000 },
    ],
    pagamentos: [], contatos: [], notificacoes: [], eventos: [], treino_registros: [], treinos_atribuidos: [],
  });
  estado.usuario = treinador();
  return estado.banco.tabelas;
}
const obter = async () => (await chamar(pagamentos, 'GET')).corpo;
const ids = (r) => r.semCobranca.itens.map((s) => s.alunoId);

test('regra: a lista de quem falta cobrar vem ligada, o personal desliga e o aluno abre exceção', () => {
  assert.equal(efetivas({}, {}).cobranca.sugerirMes, true);
  assert.equal(efetivas({ regras: { cobranca: { sugerirMes: false } } }, {}).cobranca.sugerirMes, false);
  assert.equal(efetivas({ regras: { cobranca: { sugerirMes: false } } }, { regras: { cobranca: { sugerirMes: true } } }).cobranca.sugerirMes, true);
  assert.equal(efetivas({ regras: { cobranca: { sugerirMes: 'sim' } } }, {}).cobranca.sugerirMes, true, 'valor inválido volta ao padrão');
});

test('lista: só quem tem mensalidade combinada e ainda não tem cobrança', async () => {
  const t = preparar();
  t.alunos.push(
    { id: 'a4', treinador_id: 't1', nome: 'Duda', status: 'ativo', mensalidade_valor: 12000, cobranca_auto: true, dia_vencimento: 10 },
    { id: 'a5', treinador_id: 't1', nome: 'Edu', status: 'ativo', mensalidade_valor: 30000, intervalo_meses: 3 },
    { id: 'a6', treinador_id: 't1', nome: 'Fabi', status: 'ativo', mensalidade_valor: 11000 },
    { id: 'a7', treinador_id: 't1', nome: 'Gabi', status: 'inativo', mensalidade_valor: 11000 },
  );
  t.pagamentos.push(
    { id: 'p1', aluno_id: 'a2', referencia: 'X', data: somarDias(hoje(), 30), status: 'pendente', valor: 20000 },
    { id: 'p2', aluno_id: 'a6', referencia: 'Y', data: noMes(), status: 'pago', valor: 11000 },
  );
  const r = await obter();
  assert.deepEqual(ids(r), ['a1'], 'sem mensalidade, automática, plano de vários meses, já pendente, já paga no mês, inativo e de outro personal ficam de fora');
  assert.equal(r.semCobranca.total, 1);
  assert.equal(r.semCobranca.itens[0].valor, 15000);
});

test('lista: o vencimento vem do dia combinado e a referência é a do mês dele', async () => {
  const t = preparar();
  t.alunos.find((a) => a.id === 'a1').dia_vencimento = 12;
  const r = await obter();
  const ana = r.semCobranca.itens.find((s) => s.alunoId === 'a1');
  assert.equal(ana.data, proximoVencimento(hoje(), 12));
  assert.equal(ana.referencia, referenciaDe(ana.data));
  assert.ok(ana.data >= hoje(), 'nunca nasce vencida');
  const beto = r.semCobranca.itens.find((s) => s.alunoId === 'a2');
  assert.equal(beto.data, somarDias(hoje(), 5), 'sem dia combinado: daqui a 5 dias');
});

test('lista: o personal desliga e a exceção de um aluno prevalece', async () => {
  const t = preparar({ trein: { regras: { cobranca: { sugerirMes: false } } } });
  assert.deepEqual(ids(await obter()), []);
  t.alunos.find((a) => a.id === 'a2').regras = { cobranca: { sugerirMes: true } };
  assert.deepEqual(ids(await obter()), ['a2']);
});

test('criar devolve o id e quem foi cobrado sai da lista', async () => {
  preparar();
  const antes = (await obter()).semCobranca.itens.find((s) => s.alunoId === 'a1');
  const c = await chamar(pagamentos, 'POST', {}, { alunoId: 'a1', referencia: antes.referencia, data: antes.data, valor: antes.valor });
  assert.equal(c.codigo, 200);
  assert.ok(c.corpo.id, 'o app precisa do id para o Desfazer');
  const depois = await obter();
  assert.deepEqual(ids(depois), ['a2']);
  assert.equal(depois.pendencias.find((p) => p.id === c.corpo.id).valor, 15000);
});

test('desfazer: apaga a cobrança recém-criada e o aluno volta para a lista', async () => {
  preparar();
  const s = (await obter()).semCobranca.itens[0];
  const c = await chamar(pagamentos, 'POST', {}, { alunoId: s.alunoId, referencia: s.referencia, data: s.data, valor: s.valor });
  const d = await chamar(pagamentos, 'POST', { acao: 'cancelar' }, { id: c.corpo.id });
  assert.equal(d.codigo, 200);
  const r = await obter();
  assert.equal(r.pendencias.length, 0);
  assert.ok(ids(r).includes(s.alunoId));
});

test('desfazer: recusa paga, automática, com aviso do aluno e depois do prazo; de outro personal é 404', async () => {
  const t = preparar();
  const agora = new Date().toISOString();
  const velha = new Date(Date.now() - 11 * 60 * 1000).toISOString();
  const linha = (id, extra) => ({ id, aluno_id: 'a1', referencia: id, data: somarDias(hoje(), 3), status: 'pendente', valor: 100, origem: 'manual', created_at: agora, ...extra });
  t.pagamentos.push(
    linha('paga', { status: 'pago' }),
    linha('auto', { origem: 'auto' }),
    linha('avisou', { aviso_pagamento_em: agora }),
    linha('velha', { created_at: velha }),
    { id: 'alheia', aluno_id: 'x1', referencia: 'Z', data: somarDias(hoje(), 3), status: 'pendente', valor: 100, origem: 'manual', created_at: agora },
  );
  for (const id of ['paga', 'auto', 'avisou', 'velha']) {
    const r = await chamar(pagamentos, 'POST', { acao: 'cancelar' }, { id });
    assert.equal(r.codigo, 409, id);
    assert.ok(r.corpo.error, id);
  }
  assert.equal((await chamar(pagamentos, 'POST', { acao: 'cancelar' }, { id: 'alheia' })).codigo, 404);
  assert.equal((await chamar(pagamentos, 'POST', { acao: 'cancelar' }, {})).codigo, 400);
  assert.equal(t.pagamentos.length, 5, 'nada foi apagado');
});

test('desfazer: só o personal; o aluno não consegue', async () => {
  const t = preparar();
  t.pagamentos.push({ id: 'p1', aluno_id: 'a1', referencia: 'R', data: somarDias(hoje(), 3), status: 'pendente', valor: 100, origem: 'manual', created_at: new Date().toISOString() });
  estado.usuario = { role: 'aluno', alunoId: 'a1', treinadorId: 't1', uid: 'uid-a1' };
  const r = await chamar(pagamentos, 'POST', { acao: 'cancelar' }, { id: 'p1' });
  assert.ok(r.codigo >= 400);
  assert.equal(t.pagamentos.length, 1);
});

test('podeDesfazer e sugerirCobrancas: casos de borda', () => {
  const agora = Date.parse('2026-12-19T15:00:00Z');
  assert.equal(podeDesfazer({ status: 'pendente', origem: 'manual', created_at: new Date(agora - 9 * 60000).toISOString() }, agora).ok, true);
  assert.equal(podeDesfazer({ status: 'pendente', origem: 'manual', created_at: new Date(agora - 10.5 * 60000).toISOString() }, agora).ok, false);
  assert.equal(podeDesfazer({ status: 'pendente', origem: 'manual', created_at: 'lixo' }, agora).ok, false, 'sem data de criação não apaga');
  const r = sugerirCobrancas({ alunos: [{ id: 'a', nome: 'Zé', status: 'ativo', mensalidade_valor: 100 }, { id: 'b', nome: 'Ana', status: 'ativo', mensalidade_valor: 100 }], pagosNoMes: new Set(), pendentes: new Set(), hoje: '2026-12-19', treinador: {} });
  assert.deepEqual(r.itens.map((x) => x.alunoNome), ['Ana', 'Zé'], 'em ordem alfabética');
  assert.equal(proximoVencimento('2026-12-19', 5), '2027-01-05');
  assert.equal(referenciaDe('2027-01-05'), 'Janeiro/2027');
});
