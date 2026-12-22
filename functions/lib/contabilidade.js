// Contabilidade do personal: quanto sobra da renda em cada forma de trabalhar (pessoa física, MEI, Simples Nacional, Lucro Presumido),
// com as regras de 2027 (IBS e CBS) e as tabelas de renda de 2026. Contas puras: as tabelas ficam em contabilidade-tabelas.json
// (a tela também lê esse arquivo para os textos) e a rota é api/contabilidade.js.
//
// O que a simulação assume (e a tela mostra ao personal):
//   - Renda constante por 12 meses (a base de 12 meses do Simples é 12 vezes a renda do mês).
//   - Personal sem funcionários, que atende pessoas físicas (sem crédito de IBS/CBS para o cliente).
//   - Pessoa física: INSS como contribuinte individual, carnê-leão pela tabela e pela redução de 2026, e IBS/CBS pelo regime regular com a
//     redução de 30% dos profissionais de educação física (LC 214/2025, art. 127, X e § 1º, I).
//   - Pessoa jurídica: sem a redução de 30% (art. 127, § 3º). Lucro distribuído isento. Honorários do contador informados pelo personal.
//   - ISS do autônomo pessoa física varia por município (em muitos é valor fixo por ano) e não entra na conta.
// Não é aconselhamento contábil: é uma estimativa para a conversa com o contador.

const T = require('./contabilidade-tabelas.json');

const arred = (n, c = 2) => Math.round((Number(n) + Number.EPSILON) * 10 ** c) / 10 ** c;
const SOMA = (lista) => lista.reduce((t, x) => t + x, 0);

// ---------- pessoa física ----------

// Imposto de renda do mês pela tabela de 2026. `base`: o que sobra depois das deduções (INSS e despesas); `rendimento`: o valor bruto
// recebido, que decide a redução da Lei 15.270/2025 (isenção na prática até R$ 5 mil por mês, decrescente até R$ 7.350).
function irMensal(base, rendimento = base) {
  if (!(base > 0)) return 0;
  const faixa = T.irpfMensal.faixas.find((f) => f.ate == null || base <= f.ate);
  const bruto = Math.max(0, base * faixa.aliquota - faixa.deduzir);
  const r = T.irpfMensal.reducao;
  let reducao = 0;
  if (rendimento <= r.isentoAte) reducao = r.valorMaximo;
  else if (rendimento < r.fimDaReducao) reducao = Math.max(0, r.constante - r.coeficiente * rendimento);
  return arred(Math.max(0, bruto - reducao));
}

function inssAutonomo(receita, plano) {
  if (plano === 'simplificado') return arred(T.inss.simplificado * T.salarioMinimo);
  const base = Math.max(T.salarioMinimo, Math.min(receita, T.tetoInss));
  return arred(T.inss.autonomoNormal * base);
}

function inssProLabore(proLabore) {
  return arred(T.inss.proLabore * Math.min(proLabore, T.tetoInss));
}

// ---------- Simples Nacional ----------

function aliquotaEfetiva(anexo, rbt12) {
  const tabela = anexo === 'V' ? T.simples.anexoV : T.simples.anexoIII;
  const faixa = tabela.find((f) => rbt12 <= f.ate);
  if (!faixa) return null; // passou do limite do Simples
  return (rbt12 * (faixa.aliquota / 100) - faixa.deduzir) / rbt12;
}

// A conta de um Anexo com um pró-labore: o DAS, o INSS e o IR do pró-labore.
function simplesComAnexo(receita, anexo, proLabore) {
  const efetiva = aliquotaEfetiva(anexo, receita * 12);
  if (efetiva == null) return null;
  const das = receita * efetiva;
  const inss = inssProLabore(proLabore);
  const ir = irMensal(proLabore - inss, proLabore);
  return { anexo, proLabore: arred(proLabore), aliquotaEfetiva: efetiva, das: arred(das), inss, ir, total: arred(das + inss + ir) };
}

// ---------- os cenários ----------

const NOMES = { pf: 'Pessoa física', mei: 'MEI', simples: 'Empresa no Simples Nacional', presumido: 'Empresa no Lucro Presumido' };
const item = (id, rotulo, valor) => ({ id, rotulo, valor: arred(valor) });

function cenarioPF(receita, p) {
  const cbsIbs = receita * ((T.cbsIbs.cbs + T.cbsIbs.ibs) / 100) * (1 - T.cbsIbs.reducaoProfissoesRegulamentadas);
  const inss = inssAutonomo(receita, p.inss);
  const baseIr = Math.max(0, receita - inss - (receita * p.despesasPct) / 100);
  const ir = irMensal(baseIr, receita);
  const itens = [item('ibscbs', 'IBS e CBS (com 30% de desconto)', cbsIbs), item('irpf', 'Imposto de renda (carnê-leão)', ir), item('inss', 'INSS do autônomo', inss)];
  return { id: 'pf', disponivel: true, motivo: null, itens, contador: 0 };
}

function cenarioMEI(receita) {
  const das = T.mei.dasServicos2026;
  const dentro = receita * 12 <= T.mei.limiteAnual2027;
  return {
    id: 'mei',
    disponivel: false,
    motivo: 'Educação física e personal trainer não constam da lista de ocupações do MEI (Anexo XI da Resolução CGSN 140/2018).',
    dentroDoLimite: dentro,
    itens: [item('das', 'DAS mensal fixo (2026)', das)],
    contador: 0,
  };
}

function cenarioSimples(receita, p) {
  const comFatorR = simplesComAnexo(receita, 'III', Math.max(T.salarioMinimo, receita * T.simples.fatorR));
  const semFatorR = simplesComAnexo(receita, 'V', T.salarioMinimo);
  const opcoes = [comFatorR, semFatorR].filter(Boolean);
  if (!opcoes.length) return { id: 'simples', disponivel: false, motivo: 'A renda passa do limite anual do Simples Nacional.', itens: [], contador: p.contador };
  const melhor = opcoes.reduce((a, b) => (b.total < a.total ? b : a));
  return {
    id: 'simples',
    disponivel: true,
    motivo: null,
    anexo: melhor.anexo,
    proLabore: melhor.proLabore,
    aliquotaEfetiva: arred(melhor.aliquotaEfetiva * 100, 2),
    itens: [item('das', `DAS do Simples (Anexo ${melhor.anexo})`, melhor.das), item('inss', 'INSS do pró-labore', melhor.inss), item('irpf', 'IR do pró-labore', melhor.ir)],
    contador: p.contador,
    alternativas: opcoes.map((o) => ({ anexo: o.anexo, proLabore: o.proLabore, total: o.total })),
  };
}

function cenarioPresumido(receita, p) {
  const lp = T.lucroPresumido;
  const base = receita * lp.presuncaoServicos;
  const irpj = base * lp.irpj + Math.max(0, base - lp.adicionalAcimaDeMensal) * lp.adicionalIrpj;
  const csll = base * lp.csll;
  const ibscbs = receita * ((T.cbsIbs.cbs + T.cbsIbs.ibs) / 100); // sem a redução de 30%: art. 127, § 3º
  const iss = receita * (p.iss / 100);
  const proLabore = T.salarioMinimo;
  const inss = inssProLabore(proLabore) + proLabore * lp.inssPatronal;
  return {
    id: 'presumido',
    disponivel: true,
    motivo: null,
    proLabore,
    itens: [item('ibscbs', 'IBS e CBS (sem desconto para empresa)', ibscbs), item('iss', `ISS (${String(p.iss).replace('.', ',')}%)`, iss), item('irpj', 'IRPJ e CSLL', irpj + csll), item('inss', 'INSS do pró-labore (sócio e empresa)', inss)],
    contador: p.contador,
  };
}

function fechar(c, receita) {
  const impostos = arred(SOMA(c.itens.map((i) => i.valor)));
  const total = arred(impostos + c.contador);
  return {
    ...c,
    nome: NOMES[c.id],
    impostos,
    total,
    liquido: arred(receita - total),
    cargaPct: receita > 0 ? arred((total / receita) * 100, 1) : 0,
  };
}

const num = (v, min, max, padrao) => {
  const n = Number(String(v ?? '').replace(',', '.'));
  return Number.isFinite(n) && v !== '' && v !== null && v !== undefined ? Math.min(max, Math.max(min, n)) : padrao;
};

// Lê os ajustes do personal, com limites e padrões.
function lerAjustes(q = {}) {
  return {
    despesasPct: num(q.despesasPct, 0, 80, 10),
    iss: num(q.iss, T.iss.minimo, T.iss.maximo, 3),
    contador: num(q.contador, 0, 5000, 250),
    inss: q.inss === 'simplificado' ? 'simplificado' : 'normal',
  };
}

// Todos os cenários para uma renda mensal.
function simular(receita, ajustes) {
  const r = arred(Math.max(0, Number(receita) || 0));
  const cenarios = [cenarioPF(r, ajustes), cenarioMEI(r), cenarioSimples(r, ajustes), cenarioPresumido(r, ajustes)].map((c) => fechar(c, r));
  // O risco de deixar de recolher na pessoa física: o imposto de um ano e a multa de ofício por cima (75%; 150% se houver fraude, Lei 9.430/1996, art. 44), sem os juros.
  const imposto = cenarios.find((c) => c.id === 'pf').impostos * 12;
  // Quem deixa mais no bolso entre os que existem para o personal, e quanto a mais por mês do que a pessoa física.
  const pf = cenarios.find((c) => c.id === 'pf');
  const melhorC = cenarios.filter((c) => c.disponivel).reduce((m, c) => (c.liquido > m.liquido ? c : m));
  const melhor = { id: melhorC.id, nome: melhorC.nome, ganhoMensal: arred(melhorC.liquido - pf.liquido) };
  return { receita: r, cenarios, melhor, risco: { impostoAno: arred(imposto), multa75: arred(imposto * T.risco.multaOficio), multa150: arred(imposto * T.risco.multaFraude) } };
}

// A alíquota efetiva do Simples (sobre a renda do mês, repetida por 12 meses) em cada Anexo, para o gráfico do guia.
const curvaSimples = (rendas) => rendas.map((r) => ({ receita: r, anexoIII: arred((aliquotaEfetiva('III', r * 12) ?? NaN) * 100, 1), anexoV: arred((aliquotaEfetiva('V', r * 12) ?? NaN) * 100, 1) })).filter((x) => Number.isFinite(x.anexoIII));

const GRADE = [1500, 2000, 2500, 3000, 4000, 5000, 6000, 7000, 8000, 10000, 12000, 15000, 20000, 25000, 30000, 40000];

const liquidoDe = (s, id) => s.cenarios.find((c) => c.id === id).liquido;

// A menor renda mensal a partir da qual a empresa no Simples deixa mais dinheiro no bolso do que a pessoa física (e continua deixando).
function pontoDeVirada(ajustes) {
  let achado = null;
  for (let r = 1000; r <= 40000; r += 250) {
    const s = simular(r, ajustes);
    const melhor = liquidoDe(s, 'simples') > liquidoDe(s, 'pf');
    if (melhor && achado == null) achado = r;
    if (!melhor) achado = null;
  }
  return achado;
}

// Pacote completo para a tela: a grade de rendas (mais a renda real do personal, se houver) e o ponto de virada.
function montarContabilidade(q = {}, rendaReal = null) {
  const ajustes = lerAjustes(q);
  const rendas = [...new Set([...GRADE, ...(rendaReal && rendaReal.mediaMensal > 0 ? [Math.round(rendaReal.mediaMensal / 50) * 50] : [])])].sort((a, b) => a - b);
  return {
    ajustes,
    referencias: {
      atualizadoEm: T.atualizadoEm,
      vigencia: T.vigencia,
      salarioMinimo: T.salarioMinimo,
      cbs: T.cbsIbs.cbs,
      ibs: T.cbsIbs.ibs,
      reducaoEducacaoFisica: T.cbsIbs.reducaoProfissoesRegulamentadas,
      cargaIbsCbsPf: arred(((T.cbsIbs.cbs + T.cbsIbs.ibs) * (1 - T.cbsIbs.reducaoProfissoesRegulamentadas)), 2),
      cargaIbsCbsEmpresa: arred(T.cbsIbs.cbs + T.cbsIbs.ibs, 2),
      limiteSimples: T.simples.limiteAnual,
      fatorR: T.simples.fatorR,
      limiteMei2027: T.mei.limiteAnual2027,
      nanoempreendedor: T.mei.nanoempreendedorAte2027,
      dasMei2026: T.mei.dasServicos2026,
      fontes: T.fontes,
    },
    pontos: rendas.map((r) => simular(r, ajustes)),
    curvaSimples: curvaSimples(GRADE),
    pontoDeVirada: pontoDeVirada(ajustes),
    rendaReal,
  };
}

// A renda que o personal recebeu pelo app: soma dos pagamentos pagos por mês, nos últimos 12 meses (o mês corrente entra, mas fora da média).
// `pagamentos`: [{ valor (centavos), pago_em }]; `hoje`: 'AAAA-MM-DD'.
function rendaDoApp(pagamentos, hoje) {
  const [ano, mes] = String(hoje).slice(0, 7).split('-').map(Number);
  const meses = [];
  for (let i = 11; i >= 0; i -= 1) {
    const d = new Date(Date.UTC(ano, mes - 1 - i, 1));
    meses.push(`${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`);
  }
  const porMes = Object.fromEntries(meses.map((m) => [m, 0]));
  for (const p of pagamentos || []) {
    const chave = String(p.pago_em || '').slice(0, 7);
    if (chave in porMes) porMes[chave] += (Number(p.valor) || 0) / 100;
  }
  const lista = meses.map((m) => ({ mes: m, total: arred(porMes[m]) }));
  const fechados = lista.slice(0, -1).filter((x) => x.total > 0);
  const total12 = arred(SOMA(lista.slice(0, -1).map((x) => x.total)));
  return {
    porMes: lista,
    mesesComRenda: fechados.length,
    ultimos11Meses: total12,
    mediaMensal: fechados.length ? arred(SOMA(fechados.map((x) => x.total)) / fechados.length) : 0,
  };
}

module.exports = { irMensal, aliquotaEfetiva, simular, lerAjustes, montarContabilidade, rendaDoApp, pontoDeVirada, GRADE };
