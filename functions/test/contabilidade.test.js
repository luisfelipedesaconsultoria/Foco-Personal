// Contabilidade do personal: imposto de renda do mês, Simples Nacional, os quatro cenários, a renda do app e as permissões.
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarBanco, estado, chamar } = require('./_ambiente');
const C = require('../lib/contabilidade');
const api = require('../api/contabilidade');

const treinador = (id = 't1') => ({ role: 'treinador', treinadorId: id, uid: `u-${id}` });
const aluno = { role: 'aluno', treinadorId: 't1', alunoId: 'a1' };
const AJ = C.lerAjustes({});
const cenario = (s, id) => s.cenarios.find((c) => c.id === id);

test('IR do mês: tabela de 2026 e redução da Lei 15.270 (isenção na prática até R$ 5 mil, decrescente até R$ 7.350)', () => {
  assert.equal(C.irMensal(2000), 0);
  assert.equal(C.irMensal(4392.8, 5000), 0); // R$ 5.000 com o desconto simplificado de R$ 607,20: zero
  assert.equal(C.irMensal(5000, 5000), 153.38); // sem nenhuma dedução a redução não zera
  assert.equal(C.irMensal(8000, 8000), 1291.27); // acima de R$ 7.350 não há redução: 8.000 x 27,5% - 908,73
  assert.equal(C.irMensal(0), 0);
  assert.equal(C.irMensal(-10), 0);
});

test('Simples: alíquota efetiva do Anexo III e do Anexo V na primeira faixa e na seguinte', () => {
  assert.equal(C.aliquotaEfetiva('III', 144000), 0.06);
  assert.equal(C.aliquotaEfetiva('V', 144000), 0.155);
  assert.ok(Math.abs(C.aliquotaEfetiva('III', 240000) - (240000 * 0.112 - 9360) / 240000) < 1e-12);
  assert.equal(C.aliquotaEfetiva('III', 5000000), null); // passou do limite de R$ 4,8 milhões
});

test('pessoa física paga IBS e CBS com 30% de desconto; a empresa paga cheio (art. 127, § 3º da LC 214)', () => {
  const s = C.simular(10000, AJ);
  const pf = cenario(s, 'pf');
  const lp = cenario(s, 'presumido');
  assert.equal(pf.itens.find((i) => i.id === 'ibscbs').valor, 735); // 10,5% x 0,7 = 7,35% de R$ 10.000
  assert.equal(lp.itens.find((i) => i.id === 'ibscbs').valor, 1050); // 10,5% de R$ 10.000
});

test('MEI aparece como indisponível para personal trainer, com o motivo', () => {
  const mei = cenario(C.simular(4000, AJ), 'mei');
  assert.equal(mei.disponivel, false);
  assert.match(mei.motivo, /Anexo XI/);
});

test('Simples: com renda alta o pró-labore de 28% leva ao Anexo III; com renda baixa o pró-labore mínimo basta', () => {
  const alto = cenario(C.simular(12000, AJ), 'simples');
  assert.equal(alto.anexo, 'III');
  assert.equal(alto.proLabore, 3360); // 28% de R$ 12.000
  const baixo = cenario(C.simular(3000, AJ), 'simples');
  assert.equal(baixo.anexo, 'III');
  assert.equal(baixo.proLabore, 1621); // o mínimo já passa de 28% de R$ 3.000
});

test('o total soma impostos e honorários do contador, e a carga é o total sobre a renda', () => {
  const s = C.simular(8000, C.lerAjustes({ contador: '300' }));
  const sim = cenario(s, 'simples');
  const soma = Math.round(sim.itens.reduce((t, i) => t + i.valor, 0) * 100) / 100;
  assert.equal(sim.impostos, soma);
  assert.equal(sim.total, Math.round((soma + 300) * 100) / 100);
  assert.equal(sim.liquido, Math.round((8000 - sim.total) * 100) / 100);
  assert.equal(sim.cargaPct, Math.round((sim.total / 8000) * 1000) / 10);
});

test('ajustes: limites e padrões', () => {
  assert.deepEqual(C.lerAjustes({}), { despesasPct: 10, iss: 3, contador: 250, inss: 'normal' });
  assert.deepEqual(C.lerAjustes({ despesasPct: '200', iss: '9', contador: '-5', inss: 'simplificado' }), { despesasPct: 80, iss: 5, contador: 0, inss: 'simplificado' });
  assert.equal(C.lerAjustes({ despesasPct: 'abc' }).despesasPct, 10);
});

test('INSS simplificado deixa a pessoa física mais barata do que o plano normal', () => {
  const normal = cenario(C.simular(3000, C.lerAjustes({ inss: 'normal' })), 'pf').total;
  const simplificado = cenario(C.simular(3000, C.lerAjustes({ inss: 'simplificado' })), 'pf').total;
  assert.ok(simplificado < normal);
});

test('renda do app: soma por mês, média só dos meses fechados com renda', () => {
  const r = C.rendaDoApp(
    [
      { valor: 15000, pago_em: '2026-10-05T12:00:00Z' },
      { valor: 25000, pago_em: '2026-10-20T12:00:00Z' },
      { valor: 30000, pago_em: '2026-11-10T12:00:00Z' },
      { valor: 99900, pago_em: '2026-12-02T12:00:00Z' }, // mês corrente: aparece no gráfico, fora da média
      { valor: 1000, pago_em: '2024-01-01T12:00:00Z' }, // fora dos 12 meses
    ],
    '2026-12-22'
  );
  assert.equal(r.porMes.length, 12);
  assert.equal(r.porMes[11].mes, '2026-12');
  assert.equal(r.porMes[9].total, 400);
  assert.equal(r.porMes[11].total, 999);
  assert.equal(r.mesesComRenda, 2);
  assert.equal(r.mediaMensal, 350);
  assert.equal(r.ultimos11Meses, 700);
  assert.equal(C.rendaDoApp([], '2026-12-22').mediaMensal, 0);
});

test('pacote da tela: grade, renda real entra como ponto, ponto de virada e fontes', () => {
  const p = C.montarContabilidade({}, { mediaMensal: 6120, mesesComRenda: 3, porMes: [] });
  assert.ok(p.pontos.some((x) => x.receita === 6100));
  assert.deepEqual(p.pontos.map((x) => x.receita), [...p.pontos.map((x) => x.receita)].sort((a, b) => a - b));
  assert.equal(p.referencias.cargaIbsCbsPf, 7.35);
  assert.equal(p.referencias.cargaIbsCbsEmpresa, 10.5);
  assert.ok(p.pontoDeVirada > 0);
  assert.ok(p.referencias.fontes.length >= 6);
  for (const x of p.pontos) for (const c of x.cenarios) assert.ok(Number.isFinite(c.total) && Number.isFinite(c.cargaPct), `${x.receita} ${c.id}`);
});

function preparar() {
  estado.banco = criarBanco({
    treinadores: [{ id: 't1', nome: 'Rafa' }, { id: 't2', nome: 'Outro' }],
    alunos: [{ id: 'a1', treinador_id: 't1', nome: 'Ana' }, { id: 'a2', treinador_id: 't2', nome: 'Fora' }],
    pagamentos: [
      { id: 'p1', aluno_id: 'a1', status: 'pago', valor: 40000, pago_em: new Date().toISOString() },
      { id: 'p2', aluno_id: 'a1', status: 'pendente', valor: 40000, pago_em: null },
      { id: 'p3', aluno_id: 'a2', status: 'pago', valor: 99999, pago_em: new Date().toISOString() },
    ],
  });
}

test('API: o personal vê só a renda dos próprios alunos; aluno e método errado são recusados', async () => {
  preparar();
  estado.usuario = treinador('t1');
  const ok = await chamar(api, 'GET', { despesasPct: '15' });
  assert.equal(ok.codigo, 200);
  assert.equal(ok.corpo.success, true);
  assert.equal(ok.corpo.ajustes.despesasPct, 15);
  assert.equal(ok.corpo.rendaReal.porMes[11].total, 400); // só o p1: o pendente e o aluno de outro personal ficam de fora
  estado.usuario = aluno;
  assert.equal((await chamar(api, 'GET', {})).codigo, 403);
  estado.usuario = treinador('t1');
  assert.equal((await chamar(api, 'POST', {}, {})).codigo, 405);
});

test('o dado do modo demonstração acompanha as regras (rode scripts/gerar-demo-contabilidade.cjs se este teste falhar)', () => {
  const { rendaReal, ...atual } = C.montarContabilidade({}, require('../lib/contabilidade-demo').RENDA_DEMO);
  assert.ok(rendaReal);
  assert.deepEqual(require('../../src/lib/demoContabilidade.json'), JSON.parse(JSON.stringify(atual)));
});

test('risco da pessoa física: imposto de um ano e multa de 75% e de 150% por cima', () => {
  const s = C.simular(8000, AJ);
  const pf = cenario(s, 'pf');
  assert.equal(s.risco.impostoAno, Math.round(pf.impostos * 12 * 100) / 100);
  assert.equal(s.risco.multa75, Math.round(s.risco.impostoAno * 0.75 * 100) / 100);
  assert.equal(s.risco.multa150, Math.round(s.risco.impostoAno * 1.5 * 100) / 100);
});

test('curva do Simples: a alíquota efetiva cresce com a renda e o Anexo V pesa mais que o III', () => {
  const c = C.montarContabilidade({}, null).curvaSimples;
  assert.ok(c.length >= 10);
  for (let i = 1; i < c.length; i += 1) assert.ok(c[i].anexoIII >= c[i - 1].anexoIII);
  for (const x of c) assert.ok(x.anexoV > x.anexoIII);
});

test('o melhor cenário ignora o MEI (indisponível) e diz quanto sobra a mais do que na pessoa física', () => {
  const baixa = C.simular(2000, AJ);
  assert.equal(baixa.melhor.id, 'pf'); // renda baixa: a empresa ainda não compensa
  assert.equal(baixa.melhor.ganhoMensal, 0);
  const alta = C.simular(15000, AJ);
  assert.notEqual(alta.melhor.id, 'mei');
  assert.ok(alta.melhor.ganhoMensal > 0);
  assert.equal(alta.melhor.ganhoMensal, Math.round((cenario(alta, alta.melhor.id).liquido - cenario(alta, 'pf').liquido) * 100) / 100);
});
