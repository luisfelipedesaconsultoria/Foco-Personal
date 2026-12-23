// Vendas avulsas: aula avulsa e pacote de aulas (valor da hora × quantidade com desconto, saldo pelas presenças, recebimento e Contabilidade).
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarBanco, estado, chamar } = require('./_ambiente');
const { calcularPacote, limparVenda, saldoDosPacotes } = require('../lib/vendas');
const { limparPlanos } = require('../lib/planosPagamento');
const vendasApi = require('../api/vendas');
const avaliadosApi = require('../api/avaliados');
const contabilidadeApi = require('../api/contabilidade');
const { hojeBR } = require('../lib/tempo');

const treinador = (id = 't1') => ({ role: 'treinador', treinadorId: id, uid: `u${id}` });
const aluno = { role: 'aluno', treinadorId: 't1', alunoId: 'a1', uid: 'uA' };
const hoje = hojeBR();
const diaAntes = (n) => new Date(Date.parse(`${hoje}T12:00:00Z`) - n * 86400000).toISOString().slice(0, 10);

function preparar(extra = {}, treinadorExtra = {}) {
  estado.banco = criarBanco({
    treinadores: [
      { id: 't1', nome: 'Luis', plano: 'ativo', planos_pagamento: [{ id: 'pc10', nome: 'Pacote Prata', valor: 12000, meses: 1, descricao: '', tipo: 'pacote', validadeDias: 90 }, { id: 'av1', nome: 'Aula experimental', valor: 15000, meses: 1, descricao: '', tipo: 'aula' }], vendas_ativas: true, ...treinadorExtra },
      { id: 't2', nome: 'Outro', plano: 'ativo', planos_pagamento: [] },
    ],
    alunos: [
      { id: 'a1', treinador_id: 't1', nome: 'Rebeca', status: 'ativo' },
      { id: 'a9', treinador_id: 't2', nome: 'De outro', status: 'ativo' },
    ],
    pagamentos: [],
    presencas: [],
    treino_sessoes: [],
    vendas_avulsas: [],
    avaliados: [],
    ...extra,
  });
  estado.usuario = treinador();
  return estado.banco.tabelas;
}

// ---------- o cálculo do pacote ----------

test('pacote: valor da hora × quantidade, em centavos', () => {
  assert.deepEqual(calcularPacote({ valorHora: 12000, quantidade: 10 }), { bruto: 120000, desconto: 0, total: 120000 });
  assert.deepEqual(calcularPacote({ valorHora: 9990, quantidade: 3 }), { bruto: 29970, desconto: 0, total: 29970 });
});

test('pacote: desconto em % ou em reais, e os erros que o personal precisa ver', () => {
  assert.deepEqual(calcularPacote({ valorHora: 12000, quantidade: 10, desconto: { tipo: 'pct', valor: '10' } }), { bruto: 120000, desconto: 12000, total: 108000 });
  assert.deepEqual(calcularPacote({ valorHora: 12000, quantidade: 10, desconto: { tipo: 'reais', valor: '150,00' } }), { bruto: 120000, desconto: 15000, total: 105000 });
  assert.match(calcularPacote({ valorHora: 12000, quantidade: 10, desconto: { tipo: 'pct', valor: '120' } }).erro, /0 e 100/);
  assert.match(calcularPacote({ valorHora: 12000, quantidade: 1, desconto: { tipo: 'reais', valor: '500' } }).erro, /maior/);
  assert.match(calcularPacote({ valorHora: 0, quantidade: 10 }).erro, /valor da hora/);
  assert.match(calcularPacote({ valorHora: 12000, quantidade: 0 }).erro, /quantidade/);
  assert.match(calcularPacote({ valorHora: 12000, quantidade: 201 }).erro, /quantidade/);
  assert.equal(calcularPacote({ valorHora: 12000, quantidade: 10, desconto: { tipo: 'pct', valor: '' } }).total, 120000, 'desconto vazio é sem desconto');
});

test('planos: aula avulsa e pacote entram no catálogo; o plano mensal continua igual', () => {
  const r = limparPlanos([{ nome: 'Mensal', valor: '149,90', meses: 3 }, { nome: 'Aula avulsa', valor: '150', tipo: 'aula', meses: 6 }, { nome: 'Pacote', valor: '120,00', tipo: 'pacote', validadeDias: '90' }]);
  assert.equal(r.erro, undefined);
  assert.deepEqual(Object.keys(r.planos[0]).sort(), ['descricao', 'id', 'meses', 'nome', 'valor'], 'o plano mensal não ganha campo novo');
  assert.equal(r.planos[0].meses, 3);
  assert.equal(r.planos[1].tipo, 'aula');
  assert.equal(r.planos[1].meses, 1, 'produto avulso não tem periodicidade');
  assert.equal(r.planos[1].valor, 15000);
  assert.equal(r.planos[2].validadeDias, 90);
  assert.match(limparPlanos([{ nome: 'Pacote', valor: '1', tipo: 'pacote', validadeDias: 5000 }]).erro, /validade/);
  assert.match(limparPlanos([{ nome: 'Estranho', valor: '1', tipo: 'xyz' }]).erro, /Tipo inválido/);
});

test('venda: usa o plano escolhido (nome, valor da hora e validade) e deixa o personal mudar', () => {
  const catalogo = [{ id: 'pc10', nome: 'Pacote Prata', valor: 12000, tipo: 'pacote', validadeDias: 90 }];
  const a = limparVenda({ tipo: 'pacote', planoId: 'pc10', quantidade: 10 }, { catalogo, hoje: '2026-12-23' });
  assert.equal(a.linha.titulo, 'Pacote Prata');
  assert.equal(a.linha.valor_total, 120000);
  assert.equal(a.linha.validade_em, '2027-03-23');
  assert.equal(a.linha.status, 'pendente');
  const b = limparVenda({ tipo: 'pacote', planoId: 'pc10', quantidade: 10, valorHora: '100', desconto: { tipo: 'pct', valor: 5 }, validadeDias: '', pago: true }, { catalogo, hoje: '2026-12-23' });
  assert.equal(b.linha.valor_total, 95000);
  assert.equal(b.linha.validade_em, null, 'validade vazia: sem prazo');
  assert.equal(b.linha.status, 'pago');
  const c = limparVenda({ tipo: 'aula', quantidade: 7, valorHora: '150' }, { catalogo, hoje: '2026-12-23' });
  assert.equal(c.linha.quantidade, 1, 'aula avulsa é sempre uma aula');
  assert.equal(c.linha.titulo, 'Aula avulsa');
  assert.match(limparVenda({ tipo: 'pacote', planoId: 'nao-existe', quantidade: 2 }, { catalogo, hoje: '2026-12-23' }).erro, /Plano não encontrado/);
  assert.match(limparVenda({ tipo: 'aula', planoId: 'pc10' }, { catalogo, hoje: '2026-12-23' }).erro, /Plano não encontrado/, 'plano de pacote não vale para aula');
  assert.match(limparVenda({ tipo: 'outro' }, { catalogo, hoje: '2026-12-23' }).erro, /aula avulsa ou pacote/);
});

// ---------- o saldo ----------

test('saldo: cada dia de aula depois da compra dá baixa em uma aula; antes da compra não conta', () => {
  const p = [{ id: 'x', data: '2026-12-10', validade_em: null, quantidade: 5, ajuste_aulas: 0 }];
  const r = saldoDosPacotes(p, ['2026-12-05', '2026-12-11', '2026-12-12', '2026-12-12', '2026-12-20'], '2026-12-23');
  assert.deepEqual(r.x, { usadas: 3, saldo: 2, situacao: 'aberto' }, 'o dia 05 é anterior à compra e o 12 repetido conta uma vez');
});

test('saldo: acabou, vencido e o ajuste manual do personal', () => {
  const dias = ['2026-12-11', '2026-12-12'];
  assert.equal(saldoDosPacotes([{ id: 'x', data: '2026-12-10', quantidade: 2, ajuste_aulas: 0 }], dias, '2026-12-23').x.situacao, 'acabou');
  assert.equal(saldoDosPacotes([{ id: 'x', data: '2026-12-10', validade_em: '2026-12-20', quantidade: 5, ajuste_aulas: 0 }], dias, '2026-12-23').x.situacao, 'vencido');
  assert.equal(saldoDosPacotes([{ id: 'x', data: '2026-12-10', validade_em: '2026-12-11', quantidade: 5, ajuste_aulas: 0 }], dias, '2026-12-10').x.usadas, 1, 'depois da validade não dá baixa');
  assert.deepEqual(saldoDosPacotes([{ id: 'x', data: '2026-12-10', quantidade: 5, ajuste_aulas: 2 }], dias, '2026-12-23').x, { usadas: 4, saldo: 1, situacao: 'aberto' }, 'aula extra dada na mão');
  assert.deepEqual(saldoDosPacotes([{ id: 'x', data: '2026-12-10', quantidade: 5, ajuste_aulas: -1 }], dias, '2026-12-23').x, { usadas: 1, saldo: 4, situacao: 'aberto' }, 'baixa desfeita');
  assert.equal(saldoDosPacotes([{ id: 'x', data: '2026-12-10', quantidade: 5, ajuste_aulas: -9 }], [], '2026-12-23').x.usadas, 0, 'nunca fica negativo');
});

test('saldo: dois pacotes do mesmo aluno gastam primeiro o mais antigo', () => {
  const pacotes = [
    { id: 'novo', data: '2026-12-15', quantidade: 3, ajuste_aulas: 0, created_at: 'b' },
    { id: 'velho', data: '2026-12-01', quantidade: 2, ajuste_aulas: 0, created_at: 'a' },
  ];
  const r = saldoDosPacotes(pacotes, ['2026-12-02', '2026-12-03', '2026-12-04', '2026-12-16'], '2026-12-23');
  assert.equal(r.velho.usadas, 2);
  assert.equal(r.velho.situacao, 'acabou');
  assert.equal(r.novo.usadas, 1, 'só o dia 16 sobrou depois do pacote antigo acabar: o 04 é anterior à compra do novo');
});

// ---------- a API ----------

test('API: vender um pacote recebido a um aluno cria a cobrança paga e o saldo sai das presenças', async () => {
  const t = preparar({
    presencas: [
      { id: 'p1', treinador_id: 't1', aluno_id: 'a1', dia: diaAntes(2), origem: 'treinador' },
      { id: 'p2', treinador_id: 't1', aluno_id: 'a1', dia: diaAntes(1), origem: 'aluno' },
    ],
    treino_sessoes: [{ id: 's1', aluno_id: 'a1', iniciada_em: `${hoje}T13:00:00Z`, registrada_por: 'treinador' }, { id: 's2', aluno_id: 'a1', iniciada_em: `${hoje}T10:00:00Z`, registrada_por: 'aluno' }],
  });
  const r = await chamar(vendasApi, 'POST', {}, { alunoId: 'a1', tipo: 'pacote', planoId: 'pc10', quantidade: 10, desconto: { tipo: 'pct', valor: 10 }, pago: true });
  assert.equal(r.codigo, 200, JSON.stringify(r.corpo));
  assert.equal(t.vendas_avulsas.length, 1);
  assert.equal(t.vendas_avulsas[0].valor_total, 108000);
  assert.equal(t.vendas_avulsas[0].status, 'pago');
  assert.equal(t.pagamentos.length, 1, 'a venda recebida vira uma cobrança paga do aluno');
  assert.equal(t.pagamentos[0].valor, 108000);
  assert.equal(t.pagamentos[0].status, 'pago');
  assert.equal(t.vendas_avulsas[0].pagamento_id, t.pagamentos[0].id);

  // As presenças de antes da compra não contam (a venda é de hoje): só o atendimento de hoje.
  const g = await chamar(vendasApi, 'GET', {});
  assert.equal(g.codigo, 200);
  const v = g.corpo.vendas[0];
  assert.equal(v.pessoa.nome, 'Rebeca');
  assert.equal(v.titulo, 'Pacote Prata');
  assert.equal(v.usadas, 1, 'só o atendimento registrado pelo personal hoje; o treino feito pelo aluno em casa não é aula');
  assert.equal(v.saldo, 9);
  assert.equal(v.situacao, 'aberto');
  assert.equal(g.corpo.resumo.recebidoMes, 108000);
  assert.equal(g.corpo.resumo.aReceber, 0);
  assert.equal(g.corpo.resumo.pacotesAbertos, 1);
  assert.equal(g.corpo.resumo.aulasRestantes, 9);
});

test('API: aula avulsa pendente aparece em "a receber" e some ao receber, sem duplicar a cobrança', async () => {
  const t = preparar();
  const r = await chamar(vendasApi, 'POST', {}, { alunoId: 'a1', tipo: 'aula', planoId: 'av1' });
  assert.equal(r.codigo, 200);
  assert.equal(t.pagamentos.length, 0, 'pendente: ainda não vira cobrança (não bloqueia o aluno)');
  let g = await chamar(vendasApi, 'GET', {});
  assert.equal(g.corpo.resumo.aReceber, 15000);
  assert.equal(g.corpo.vendas[0].saldo, null, 'aula avulsa não tem saldo');
  const id = g.corpo.vendas[0].id;
  assert.equal((await chamar(vendasApi, 'POST', { acao: 'pagar' }, { id })).codigo, 200);
  assert.equal((await chamar(vendasApi, 'POST', { acao: 'pagar' }, { id })).codigo, 200, 'pagar de novo não faz nada');
  assert.equal(t.pagamentos.length, 1);
  g = await chamar(vendasApi, 'GET', {});
  assert.equal(g.corpo.resumo.aReceber, 0);
  assert.equal(g.corpo.resumo.recebidoMes, 15000);
});

test('API: o personal soma e desfaz aula do pacote, dentro do saldo', async () => {
  const t = preparar();
  await chamar(vendasApi, 'POST', {}, { alunoId: 'a1', tipo: 'pacote', quantidade: 2, valorHora: '100', pago: true });
  const id = t.vendas_avulsas[0].id;
  assert.equal((await chamar(vendasApi, 'POST', { acao: 'ajustar' }, { id, delta: -1 })).codigo, 400, 'nada para desfazer');
  assert.equal((await chamar(vendasApi, 'POST', { acao: 'ajustar' }, { id, delta: 1 })).codigo, 200);
  assert.equal((await chamar(vendasApi, 'POST', { acao: 'ajustar' }, { id, delta: 1 })).codigo, 200);
  assert.equal((await chamar(vendasApi, 'POST', { acao: 'ajustar' }, { id, delta: 1 })).codigo, 400, 'o pacote acabou');
  let v = (await chamar(vendasApi, 'GET', {})).corpo.vendas[0];
  assert.equal(v.saldo, 0);
  assert.equal(v.situacao, 'acabou');
  assert.equal((await chamar(vendasApi, 'POST', { acao: 'ajustar' }, { id, delta: -1 })).codigo, 200);
  v = (await chamar(vendasApi, 'GET', {})).corpo.vendas[0];
  assert.equal(v.saldo, 1);
  assert.equal((await chamar(vendasApi, 'POST', { acao: 'ajustar' }, { id, delta: 5 })).codigo, 400);
});

test('API: venda para avaliado (sem cadastro) não cria cobrança e entra na renda da Contabilidade', async () => {
  const t = preparar();
  const a = await chamar(avaliadosApi, 'POST', {}, { nome: 'Marcos Lima', telefone: '(11) 99999-0000', consentimento: true });
  assert.equal(a.codigo, 200, JSON.stringify(a.corpo));
  assert.equal(a.corpo.avaliado.consentimento, true);
  const avaliadoId = a.corpo.avaliado.id;
  const r = await chamar(vendasApi, 'POST', {}, { avaliadoId, tipo: 'pacote', quantidade: 4, valorHora: '100', pago: true });
  assert.equal(r.codigo, 200, JSON.stringify(r.corpo));
  assert.equal(t.pagamentos.length, 0);
  const v = (await chamar(vendasApi, 'GET', {})).corpo.vendas[0];
  assert.equal(v.pessoa.tipo, 'avaliado');
  assert.equal(v.pessoa.nome, 'Marcos Lima');
  assert.equal(v.saldo, 4);
  const c = await chamar(contabilidadeApi, 'GET', {});
  assert.equal(c.codigo, 200);
  const mes = c.corpo.rendaReal.porMes.find((m) => m.mes === hoje.slice(0, 7));
  assert.equal(mes.total, 400, 'os R$ 400 do avaliado entram na renda do mês');
});

test('API: quem pode vender e para quem', async () => {
  const t = preparar();
  estado.usuario = aluno;
  assert.equal((await chamar(vendasApi, 'GET', {})).codigo, 403);
  assert.equal((await chamar(avaliadosApi, 'GET', {})).codigo, 403);
  estado.usuario = treinador();
  assert.equal((await chamar(vendasApi, 'POST', {}, { alunoId: 'a9', tipo: 'aula', valorHora: '100' })).codigo, 404, 'aluno de outro personal');
  assert.equal((await chamar(vendasApi, 'POST', {}, { avaliadoId: 'nao-existe', tipo: 'aula', valorHora: '100' })).codigo, 404);
  assert.equal((await chamar(vendasApi, 'POST', {}, { tipo: 'aula', valorHora: '100' })).codigo, 400, 'sem pessoa');
  assert.equal((await chamar(vendasApi, 'POST', {}, { alunoId: 'a1', avaliadoId: 'x', tipo: 'aula', valorHora: '100' })).codigo, 400, 'só uma pessoa');
  assert.equal((await chamar(vendasApi, 'POST', {}, { alunoId: 'a1', tipo: 'pacote', quantidade: 3 })).codigo, 400, 'sem valor da hora');
  assert.equal(t.vendas_avulsas.length, 0);
  assert.equal((await chamar(vendasApi, 'PUT', {}, {})).codigo, 405);
});

test('API: o personal desligou as vendas: não registra venda nova, mas ainda vê o que já vendeu', async () => {
  const t = preparar({}, { vendas_ativas: false });
  const r = await chamar(vendasApi, 'POST', {}, { alunoId: 'a1', tipo: 'aula', valorHora: '100' });
  assert.equal(r.codigo, 403);
  assert.equal(t.vendas_avulsas.length, 0);
  const g = await chamar(vendasApi, 'GET', {});
  assert.equal(g.codigo, 200);
  assert.equal(g.corpo.ativo, false);
});

test('API: excluir só vale para venda pendente ou recém-recebida; leva a cobrança junto', async () => {
  const t = preparar();
  await chamar(vendasApi, 'POST', {}, { alunoId: 'a1', tipo: 'aula', valorHora: '100' });
  const pendente = t.vendas_avulsas[0].id;
  assert.equal((await chamar(vendasApi, 'POST', { acao: 'excluir' }, { id: pendente })).codigo, 200);
  assert.equal(t.vendas_avulsas.length, 0);

  await chamar(vendasApi, 'POST', {}, { alunoId: 'a1', tipo: 'aula', valorHora: '100', pago: true });
  assert.equal(t.pagamentos.length, 1);
  const recebida = t.vendas_avulsas[0];
  recebida.created_at = new Date(Date.now() - 2 * 3600 * 1000).toISOString();
  const tarde = await chamar(vendasApi, 'POST', { acao: 'excluir' }, { id: recebida.id });
  assert.equal(tarde.codigo, 400, 'duas horas depois já não dá para apagar uma venda recebida');
  recebida.created_at = new Date().toISOString();
  assert.equal((await chamar(vendasApi, 'POST', { acao: 'excluir' }, { id: recebida.id })).codigo, 200);
  assert.equal(t.vendas_avulsas.length, 0);
  assert.equal(t.pagamentos.length, 0, 'a cobrança paga criada pela venda sai junto');

  estado.usuario = treinador('t2');
  await chamar(vendasApi, 'POST', {}, { alunoId: 'a9', tipo: 'aula', valorHora: '100' });
  const dele = t.vendas_avulsas[0].id;
  estado.usuario = treinador('t1');
  assert.equal((await chamar(vendasApi, 'POST', { acao: 'excluir' }, { id: dele })).codigo, 404, 'não mexe na venda de outro personal');
});

test('API avaliados: ficha com consentimento, validações e exclusão', async () => {
  const t = preparar();
  assert.equal((await chamar(avaliadosApi, 'POST', {}, { nome: 'A' })).codigo, 400);
  assert.equal((await chamar(avaliadosApi, 'POST', {}, { nome: 'Marcos Lima', email: 'sem-arroba' })).codigo, 400);
  assert.equal((await chamar(avaliadosApi, 'POST', {}, { nome: 'Marcos Lima', nascimento: '2999-01-01' })).codigo, 400);
  const ok = await chamar(avaliadosApi, 'POST', {}, { nome: '  Marcos   Lima ', nascimento: '1990-05-10', genero: 'masculino' });
  assert.equal(ok.codigo, 200);
  assert.equal(ok.corpo.avaliado.nome, 'Marcos Lima');
  assert.equal(ok.corpo.avaliado.consentimento, false, 'sem consentimento marcado');
  const id = ok.corpo.avaliado.id;
  const up = await chamar(avaliadosApi, 'POST', {}, { id, consentimento: true, telefone: '11 98888-7777' });
  assert.equal(up.corpo.avaliado.consentimento, true);
  assert.equal(up.corpo.avaliado.nome, 'Marcos Lima', 'atualizar um campo não apaga os outros');
  assert.equal((await chamar(avaliadosApi, 'GET', {})).corpo.avaliados.length, 1);
  estado.usuario = treinador('t2');
  assert.equal((await chamar(avaliadosApi, 'GET', {})).corpo.avaliados.length, 0, 'cada personal vê só as suas fichas');
  assert.equal((await chamar(avaliadosApi, 'POST', { acao: 'excluir' }, { id })).codigo, 404);
  estado.usuario = treinador('t1');
  assert.equal((await chamar(avaliadosApi, 'POST', { acao: 'excluir' }, { id })).codigo, 200);
  assert.equal(t.avaliados.length, 0);
});

// ---------- a conta da tela é a do servidor ----------

test('a conta que o personal vê na tela dá o mesmo valor que o servidor grava', async () => {
  const path = require('node:path');
  const { pathToFileURL } = require('node:url');
  const tela = await import(pathToFileURL(path.join(__dirname, '../../src/lib/vendas.js')).href);
  const casos = [
    ['120,00', 10, 'pct', '10'], ['99,90', 3, 'pct', '7,5'], ['150', 1, 'reais', '20'], ['85,50', 12, 'reais', '100,00'], ['200', 4, 'pct', ''],
    ['33,33', 7, 'pct', '33'], ['120', 10, 'pct', '100'], ['0,01', 200, 'pct', '50'],
  ];
  for (const [hora, qtd, tipo, valor] of casos) {
    const noServidor = calcularPacote({ valorHora: require('../lib/planosPagamento').paraCentavos(hora), quantidade: qtd, desconto: { tipo, valor } });
    const naTela = tela.calcularPacote({ valorHora: hora, quantidade: qtd, descontoTipo: tipo, descontoValor: valor });
    assert.deepEqual(naTela, noServidor, `hora ${hora}, ${qtd} aulas, desconto ${valor}${tipo === 'pct' ? '%' : ' reais'}`);
  }
  assert.ok(tela.calcularPacote({ valorHora: '', quantidade: 10 }).erro);
  assert.ok(tela.calcularPacote({ valorHora: '100', quantidade: 10, descontoTipo: 'pct', descontoValor: '120' }).erro);
  assert.ok(tela.calcularPacote({ valorHora: '10', quantidade: 1, descontoTipo: 'reais', descontoValor: '50' }).erro);
});
