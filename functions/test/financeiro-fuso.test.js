// Financeiro do personal: "hoje" e "este mês" são os de Brasília (o servidor roda em UTC) e a exportação passa de 1000 linhas.
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarBanco, cortarEm, estado, chamar } = require('./_ambiente');
const pagamentos = require('../api/pagamentos');

const treinador = { role: 'treinador', treinadorId: 't1', uid: 'u-t1' };

function preparar(lista) {
  estado.banco = criarBanco({
    treinadores: [{ id: 't1', nome: 'Personal', plano: 'ativo' }],
    alunos: [{ id: 'a1', treinador_id: 't1', nome: 'Rebeca Vaz', status: 'ativo' }],
    pagamentos: lista,
  });
  estado.usuario = treinador;
}

test('à noite em Brasília, cobrança que vence hoje ainda não é atrasada', async (t) => {
  // 30/11/2026 às 23h em Brasília = 01/12 02:00 UTC
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-12-01T02:00:00Z') });
  preparar([
    { id: 'p1', aluno_id: 'a1', data: '2026-11-30', valor: 10000, referencia: 'Novembro', status: 'pendente' },
    { id: 'p2', aluno_id: 'a1', data: '2026-11-29', valor: 5000, referencia: 'Outubro', status: 'pendente' },
  ]);
  const r = await chamar(pagamentos, 'GET');
  assert.equal(r.corpo.resumo.qtdAtrasadas, 1, 'só a de ontem está atrasada');
  assert.equal(r.corpo.resumo.atrasado, 5000);
});

test('na última noite do mês, o recebido ainda é o do mês que está acabando', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-12-01T02:00:00Z') });
  preparar([{ id: 'p1', aluno_id: 'a1', data: '2026-11-20', valor: 20000, referencia: 'Novembro', status: 'pago' }]);
  const r = await chamar(pagamentos, 'GET');
  assert.equal(r.corpo.resumo.recebidoMes, 20000);
});

test('exportação para o contador traz todas as linhas, mesmo passando de 1000', async () => {
  const lista = Array.from({ length: 2300 }, (_, i) => ({ id: `p${String(i).padStart(5, '0')}`, aluno_id: 'a1', data: '2026-06-15', valor: 100, referencia: `R${i}`, status: 'pago' }));
  preparar(lista);
  cortarEm(estado.banco);
  const r = await chamar(pagamentos, 'GET', { acao: 'exportar', de: '2026-06-01', ate: '2026-06-30' });
  assert.equal(r.codigo, 200);
  assert.equal(r.corpo.linhas.length, 2300);
});
