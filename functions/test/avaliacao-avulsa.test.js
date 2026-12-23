// Avaliação física avulsa: avaliar quem ainda não é aluno (modelos prontos, testes, cobrança no Financeiro, exclusão e vendas desligadas).
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarBanco, estado, chamar } = require('./_ambiente');
const { limparAvaliacaoAvulsa } = require('../lib/avaliacao-avulsa');
const api = require('../api/avaliacoes-avulsas');
const vendasApi = require('../api/vendas');
const contabilidadeApi = require('../api/contabilidade');
const { hojeBR } = require('../lib/tempo');

const hoje = hojeBR();
const treinador = (id = 't1') => ({ role: 'treinador', treinadorId: id, uid: `u${id}` });

function preparar(treinadorExtra = {}, avaliadoExtra = {}) {
  estado.banco = criarBanco({
    treinadores: [{ id: 't1', nome: 'Luis', plano: 'ativo', planos_pagamento: [], ...treinadorExtra }, { id: 't2', nome: 'Outro', plano: 'ativo', planos_pagamento: [] }],
    alunos: [],
    pagamentos: [],
    vendas_avulsas: [],
    avaliacoes_avulsas: [],
    avaliados: [
      { id: 'v1', treinador_id: 't1', nome: 'Marcos Lima', genero: 'masculino', nascimento: '1988-04-12', consentimento_em: new Date().toISOString(), ...avaliadoExtra },
      { id: 'v2', treinador_id: 't1', nome: 'Sem autorização', genero: null, nascimento: null, consentimento_em: null },
      { id: 'v9', treinador_id: 't2', nome: 'De outro', consentimento_em: new Date().toISOString() },
    ],
  });
  estado.usuario = treinador();
  return estado.banco.tabelas;
}
const basica = { tipo: 'basica', medidas: { peso: 80, altura: 180, cintura: 90 } };

test('limpar: faz as contas das avaliações com os dados da ficha e guarda os testes', () => {
  const r = limparAvaliacaoAvulsa(
    { avaliacoes: [basica, { tipo: 'dobras', medidas: { peitoral: 10, abdominal: 20, coxa: 15, peso: 80 } }], testes: [{ nome: 'Flexão de braço', texto: '32 reps' }], valor: 15000 },
    { avaliado: { genero: 'masculino', nascimento: '1988-04-12' }, hoje },
  );
  assert.equal(r.erro, undefined);
  const [b, d] = r.linha.avaliacoes;
  assert.equal(b.resultado.imc, 24.7);
  assert.equal(b.resultado.classificacaoImc, 'Peso adequado');
  assert.ok(d.resultado.gordura > 1 && d.resultado.gordura < 40, 'gordura calculada com sexo e idade da ficha');
  assert.deepEqual(r.linha.testes, [{ nome: 'Flexão de braço', texto: '32 reps' }]);
  assert.equal(r.linha.valor, 15000);
  assert.equal(r.linha.data, hoje);
});

test('limpar: recusa o que não vale', () => {
  const ctx = { avaliado: {}, hoje };
  assert.match(limparAvaliacaoAvulsa({}, ctx).erro, /ao menos uma avaliação ou um teste/);
  assert.match(limparAvaliacaoAvulsa({ avaliacoes: [{ tipo: 'inventada', medidas: { peso: 80 } }] }, ctx).erro, /Tipo de avaliação inválido/);
  assert.match(limparAvaliacaoAvulsa({ avaliacoes: [{ tipo: 'basica', medidas: { peso: 5, altura: 180 } }] }, ctx).erro, /Peso/);
  assert.match(limparAvaliacaoAvulsa({ avaliacoes: [basica, basica] }, ctx).erro, /repetida/);
  assert.match(limparAvaliacaoAvulsa({ testes: [{ nome: 'Burpee', texto: '' }] }, ctx).erro, /resultado de cada teste/);
  assert.match(limparAvaliacaoAvulsa({ testes: [{ nome: 'Burpee', texto: '20' }, { nome: 'Burpee', texto: '21' }] }, ctx).erro, /repetido/);
  assert.match(limparAvaliacaoAvulsa({ avaliacoes: [basica], valor: -5 }, ctx).erro, /Valor/);
  assert.match(limparAvaliacaoAvulsa({ avaliacoes: [basica], valor: 10.5 }, ctx).erro, /Valor/);
  assert.match(limparAvaliacaoAvulsa({ avaliacoes: [basica], data: '2999-01-01' }, ctx).erro, /Data/);
});

test('API: registra a avaliação, cria a cobrança no Financeiro e lista com o status', async () => {
  const t = preparar();
  const r = await chamar(api, 'POST', {}, { avaliadoId: 'v1', avaliacoes: [basica], testes: [{ nome: 'Flexão de braço', texto: '32 reps' }], valor: 15000, observacoes: 'Boa condição' });
  assert.equal(r.codigo, 200, JSON.stringify(r.corpo));
  assert.equal(t.avaliacoes_avulsas.length, 1);
  assert.equal(t.vendas_avulsas.length, 1);
  assert.equal(t.vendas_avulsas[0].tipo, 'avaliacao');
  assert.equal(t.vendas_avulsas[0].status, 'pendente');
  assert.equal(t.vendas_avulsas[0].valor_total, 15000);
  const lista = (await chamar(api, 'GET', {})).corpo;
  assert.equal(lista.avaliacoes.length, 1);
  assert.equal(lista.avaliacoes[0].avaliado.nome, 'Marcos Lima');
  assert.equal(lista.avaliacoes[0].status, 'pendente');
  assert.equal(lista.avaliacoes[0].avaliacoes[0].resultado.imc, 24.7);
  const vendas = (await chamar(vendasApi, 'GET', {})).corpo;
  assert.equal(vendas.vendas[0].titulo, 'Avaliação física');
  assert.equal(vendas.resumo.aReceber, 15000);
});

test('API: "já recebi" dá a avaliação como paga e a renda entra na Contabilidade', async () => {
  const t = preparar();
  const r = await chamar(api, 'POST', {}, { avaliadoId: 'v1', avaliacoes: [basica], valor: 20000, pago: true });
  assert.equal(r.codigo, 200);
  assert.equal(t.vendas_avulsas[0].status, 'pago');
  assert.ok(t.vendas_avulsas[0].pago_em);
  const c = await chamar(contabilidadeApi, 'GET', {});
  assert.equal(c.codigo, 200);
  const mes = c.corpo.rendaReal.porMes.find((m) => m.mes === hoje.slice(0, 7));
  assert.equal(mes.total, 200, 'os R$ 200 da avaliação recebida entram na renda do mês');
});

test('API: sem valor não cria cobrança; sem autorização da pessoa ou de outro personal não grava', async () => {
  const t = preparar();
  assert.equal((await chamar(api, 'POST', {}, { avaliadoId: 'v1', avaliacoes: [basica] })).codigo, 200);
  assert.equal(t.vendas_avulsas.length, 0);
  assert.equal((await chamar(api, 'GET', {})).corpo.avaliacoes[0].status, null);
  const sem = await chamar(api, 'POST', {}, { avaliadoId: 'v2', avaliacoes: [basica] });
  assert.equal(sem.codigo, 400);
  assert.match(sem.corpo.error, /autorização/);
  assert.equal((await chamar(api, 'POST', {}, { avaliadoId: 'v9', avaliacoes: [basica] })).codigo, 404);
  assert.equal((await chamar(api, 'POST', {}, { avaliadoId: 'v1', avaliacoes: [] })).codigo, 400);
  assert.equal(t.avaliacoes_avulsas.length, 1);
});

test('API: só o personal usa e, com as vendas desligadas, não registra nova avaliação (mas lista)', async () => {
  const t = preparar({ vendas_ativas: false });
  assert.equal((await chamar(api, 'POST', {}, { avaliadoId: 'v1', avaliacoes: [basica] })).codigo, 403);
  assert.equal(t.avaliacoes_avulsas.length, 0);
  const lista = await chamar(api, 'GET', {});
  assert.equal(lista.codigo, 200);
  assert.equal(lista.corpo.ativo, false);
  estado.usuario = { role: 'aluno', treinadorId: 't1', alunoId: 'a1', uid: 'uA' };
  assert.equal((await chamar(api, 'GET', {})).codigo, 403);
});

test('API: excluir apaga a avaliação e a cobrança pendente, mas guarda a cobrança já recebida', async () => {
  const t = preparar();
  await chamar(api, 'POST', {}, { avaliadoId: 'v1', avaliacoes: [basica], valor: 10000 });
  await chamar(api, 'POST', {}, { avaliadoId: 'v1', avaliacoes: [basica], valor: 12000, pago: true });
  assert.equal(t.avaliacoes_avulsas.length, 2);
  const [pendente, paga] = [t.avaliacoes_avulsas[0], t.avaliacoes_avulsas[1]];
  assert.equal((await chamar(api, 'POST', { acao: 'excluir' }, { id: pendente.id })).codigo, 200);
  assert.equal((await chamar(api, 'POST', { acao: 'excluir' }, { id: paga.id })).codigo, 200);
  assert.equal(t.avaliacoes_avulsas.length, 0);
  assert.equal(t.vendas_avulsas.length, 1);
  assert.equal(t.vendas_avulsas[0].status, 'pago');
  estado.usuario = treinador('t2');
  assert.equal((await chamar(api, 'POST', { acao: 'excluir' }, { id: 'nao-existe' })).codigo, 404);
});

test('API: ao registrar devolve a avaliação calculada, na mesma forma da lista', async () => {
  preparar();
  const r = (await chamar(api, 'POST', {}, { avaliadoId: 'v1', avaliacoes: [basica], valor: 9000, pago: true })).corpo;
  assert.equal(r.avaliacao.id, r.id);
  assert.equal(r.avaliacao.avaliado.nome, 'Marcos Lima');
  assert.equal(r.avaliacao.avaliacoes[0].resultado.imc, 24.7);
  assert.equal(r.avaliacao.status, 'pago');
  assert.equal(r.avaliacao.valor, 9000);
});
