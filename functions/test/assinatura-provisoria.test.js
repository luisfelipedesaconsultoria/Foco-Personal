// Assinatura do personal sem beco: quem avisa que pagou não fica só em consulta esperando; o admin confere e dá baixa ou recusa.
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarBanco, estado, chamar, arquivos } = require('./_ambiente');
const { situacaoAssinatura, PROVISORIO_HORAS } = require('../lib/planos');
const assinatura = require('../api/assinatura');
const adminTreinadores = require('../api/admin/treinadores');

const HORA = 3600 * 1000;
const iso = (deslocamentoHoras) => new Date(Date.now() + deslocamentoHoras * HORA).toISOString();
const vencido = { id: 't1', nome: 'LF', marca: 'LF Consultoria', plano: 'trial', trial_termina_em: iso(-24 * 3), mensalidade: 2990, push_token: 'tok-t' };

function preparar(extra = {}) {
  arquivos.pushes.length = 0;
  estado.banco = criarBanco({
    treinadores: [{ ...vencido, ...extra }],
    alunos: [], assinatura_pagamentos: [], eventos: [], plataforma_config: [], admin_auditoria: [], admin_aparelhos: [{ token: 'tok-admin' }],
  });
  return estado.banco.tabelas;
}
const comoTreinador = () => { estado.usuario = { role: 'treinador', treinadorId: 't1', uid: 'u1', somenteLeitura: true }; };
const comoAdmin = () => { estado.usuario = { role: 'admin', uid: 'adm', email: 'adm@exemplo.com' }; };

test('assinatura provisória: pedido recente libera 48h, vence depois, e recusado ou sem pedido continua só consulta', () => {
  const agora = Date.now();
  assert.equal(situacaoAssinatura(vencido, agora).somenteLeitura, true, 'sem pedido: só consulta');
  const pediu = situacaoAssinatura({ ...vencido, assinatura_solicitada_em: iso(-2) }, agora);
  assert.equal(pediu.somenteLeitura, false);
  assert.equal(pediu.provisorio, true);
  assert.equal(pediu.estado, 'trial_vencido', 'o estado real não muda: só o direito de gravar');
  assert.ok(Date.parse(pediu.provisorioAte) > agora + 45 * HORA);
  assert.equal(situacaoAssinatura({ ...vencido, assinatura_solicitada_em: iso(-(PROVISORIO_HORAS + 1)) }, agora).somenteLeitura, true, 'passou das 48h');
  assert.equal(situacaoAssinatura({ ...vencido, assinatura_solicitada_em: iso(-2), assinatura_recusada_em: iso(-1) }, agora).somenteLeitura, true, 'recusado');
  assert.equal(situacaoAssinatura({ plano: 'trial', trial_termina_em: iso(24 * 3) }, agora).provisorio, undefined, 'quem tem acesso não muda');
  const vencidoPago = situacaoAssinatura({ plano: 'ativo', plano_ate: iso(-24 * 20), assinatura_solicitada_em: iso(-1) }, agora);
  assert.equal(vencidoPago.somenteLeitura, false, 'vale também para renovação');
});

test('assinatura provisória: o pedido avisa o admin uma vez, repetir não renova o prazo e só reavisa depois de 24h', async () => {
  const t = preparar();
  comoTreinador();
  let r = await chamar(assinatura, 'POST');
  assert.equal(r.codigo, 200);
  assert.ok(r.corpo.provisorioAte, 'o treinador sabe até quando está liberado');
  const primeiro = t.treinadores[0].assinatura_solicitada_em;
  assert.ok(primeiro);
  const avisos = () => arquivos.pushes.filter((p) => /Pedido de assinatura/.test(JSON.stringify(p))).length;
  assert.equal(avisos(), 1);

  r = await chamar(assinatura, 'POST');
  assert.equal(t.treinadores[0].assinatura_solicitada_em, primeiro, 'o prazo conta do primeiro pedido');
  assert.equal(avisos(), 1, 'dentro de 24h não repete o aviso');

  t.treinadores[0].assinatura_avisada_em = iso(-25);
  r = await chamar(assinatura, 'POST');
  assert.equal(avisos(), 2, 'sem resposta há mais de 24h: o admin é avisado de novo');
  assert.ok(Date.parse(t.treinadores[0].assinatura_avisada_em) > Date.now() - 5000);
  assert.equal(t.treinadores[0].assinatura_solicitada_em, primeiro);
});

test('assinatura provisória: a tela vê pedido, recusa e o prazo; admin recusa e o painel volta a só consulta', async () => {
  const t = preparar({ assinatura_solicitada_em: iso(-3) });
  comoTreinador();
  let r = await chamar(assinatura, 'GET');
  assert.equal(r.corpo.provisorio, true);
  assert.equal(r.corpo.recusada, false);

  comoAdmin();
  r = await chamar(adminTreinadores, 'POST', { acao: 'atualizar' }, { id: 't1', recusarPedido: true });
  assert.equal(r.codigo, 200);
  assert.ok(t.treinadores[0].assinatura_recusada_em);
  assert.equal(t.admin_auditoria.length, 1, 'fica registrado');
  assert.equal(arquivos.pushes.filter((p) => /não localizado/i.test(JSON.stringify(p))).length, 1, 'o treinador é avisado');

  comoTreinador();
  r = await chamar(assinatura, 'GET');
  assert.equal(r.corpo.somenteLeitura, true);
  assert.equal(r.corpo.provisorio, undefined);
  assert.equal(r.corpo.recusada, true);
  // pedir de novo depois de recusado avisa o admin, mas não libera de novo
  r = await chamar(assinatura, 'POST');
  assert.equal(r.corpo.provisorioAte, null);
});

test('assinatura provisória: recusar exige pedido aberto; registrar o pagamento limpa pedido, recusa e aviso', async () => {
  const t = preparar();
  comoAdmin();
  let r = await chamar(adminTreinadores, 'POST', { acao: 'atualizar' }, { id: 't1', recusarPedido: true });
  assert.equal(r.codigo, 404, 'sem pedido não há o que recusar');
  t.treinadores[0].assinatura_solicitada_em = iso(-3);
  t.treinadores[0].assinatura_recusada_em = iso(-2);
  t.treinadores[0].assinatura_avisada_em = iso(-3);
  r = await chamar(adminTreinadores, 'POST', { acao: 'atualizar' }, { id: 't1', registrarPagamento: true });
  assert.equal(r.codigo, 200);
  const dono = t.treinadores[0];
  assert.deepEqual([dono.assinatura_solicitada_em, dono.assinatura_recusada_em, dono.assinatura_avisada_em], [null, null, null]);
  assert.equal(dono.plano, 'ativo');
  assert.equal(situacaoAssinatura(dono).somenteLeitura, false);
});

test('assinatura provisória: o servidor deixa gravar quem pediu para assinar, até 48h, e recusado volta a 402', async () => {
  const { acessoDoTreinador } = require('../lib/auth-server');
  const gravar = { method: 'POST', path: '/api/alunos' };
  const t = preparar({ assinatura_solicitada_em: iso(-3) });
  const dono = () => t.treinadores[0];
  assert.equal((await acessoDoTreinador(estado.banco, dono(), 'u1', gravar)).somenteLeitura, false, 'pediu há 3h: grava');
  t.treinadores[0].assinatura_solicitada_em = iso(-60);
  await assert.rejects(acessoDoTreinador(estado.banco, dono(), 'u1', gravar), (e) => e.status === 402, 'passou das 48h: 402');
  t.treinadores[0].assinatura_solicitada_em = iso(-3);
  t.treinadores[0].assinatura_recusada_em = iso(-1);
  // a linha lida na entrada não traz a coluna da recusa: o servidor a confere antes de liberar
  const { assinatura_recusada_em, ...linhaDaEntrada } = dono();
  await assert.rejects(acessoDoTreinador(estado.banco, linhaDaEntrada, 'u1', gravar), (e) => e.status === 402, 'recusado: 402 na hora');
  t.treinadores[0].assinatura_recusada_em = null;
  t.treinadores[0].assinatura_solicitada_em = null;
  await assert.rejects(acessoDoTreinador(estado.banco, dono(), 'u1', gravar), (e) => e.status === 402, 'sem pedido: 402');
  assert.equal((await acessoDoTreinador(estado.banco, dono(), 'u1', { method: 'GET', path: '/api/alunos' })).somenteLeitura, true, 'ler continua');
});
