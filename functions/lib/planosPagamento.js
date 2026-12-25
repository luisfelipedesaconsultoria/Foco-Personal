// Planos de pagamento do personal: ele cria os planos que oferece (Mensal, Trimestral, Pacote de aulas...), com valor
// em reais e centavos (149,90) e de quantos em quantos meses cobra. Cada aluno pode ter um plano.
// Os planos ficam em treinadores.planos_pagamento (jsonb). O valor e o intervalo do plano são COPIADOS para o aluno
// quando o plano é escolhido: editar ou apagar o plano depois não muda o que já foi combinado com quem já contratou.
// Além do plano recorrente (sem `tipo`), o catálogo guarda os produtos avulsos: `tipo: 'aula'` (aula avulsa) e `tipo: 'pacote'` (pacote de aulas).
// Nesses dois o `valor` é o da hora de aula; a quantidade e o desconto são escolhidos na venda (lib/vendas.js) e o pacote pode ter uma validade padrão.

const INTERVALOS = [1, 2, 3, 4, 6, 12]; // meses
const MAX_PLANOS = 12;
const TIPOS_AVULSOS = ['aula', 'pacote'];
const { PLANO_PARA, planoParaValido } = require('./tipo-aluno');
const VALIDADE_MAX_DIAS = 730;
const VALOR_MAX = 100000000; // centavos

const texto = (v, max) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, max);

// "149,90", "149.90", "1.234,56", "R$ 1.234,56" ou 149.9 -> centavos (14990). Inválido: undefined.
function paraCentavos(v) {
  if (v === undefined || v === null || v === '') return undefined;
  if (typeof v === 'number') return Number.isFinite(v) ? Math.round(v * 100) : undefined;
  let s = String(v).replace(/R\$|\s/g, '');
  if (!/^[\d.,]+$/.test(s)) return undefined;
  const ultimaVirgula = s.lastIndexOf(',');
  const ultimoPonto = s.lastIndexOf('.');
  if (ultimaVirgula >= 0 && ultimoPonto >= 0) {
    // O separador decimal é o que vem por último; o outro separa milhares.
    s = ultimaVirgula > ultimoPonto ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  } else if (ultimaVirgula >= 0) {
    s = s.replace(',', '.');
  } else if (ultimoPonto >= 0 && /^\d{1,3}(\.\d{3})+$/.test(s)) {
    s = s.replace(/\./g, ''); // "1.234" é mil duzentos e trinta e quatro
  }
  const n = Number(s);
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : undefined;
}

function idDoPlano(i, usados) {
  let id = `p${Date.now().toString(36)}${i}`;
  while (usados.has(id)) id += 'x';
  return id;
}

// Aceita a lista que o app manda e devolve só o que é seguro guardar. { planos } ou { erro }.
function limparPlanos(entrada) {
  if (!Array.isArray(entrada)) return { erro: 'Lista de planos inválida.' };
  if (entrada.length > MAX_PLANOS) return { erro: `No máximo ${MAX_PLANOS} planos.` };
  const planos = [];
  const usados = new Set();
  for (let i = 0; i < entrada.length; i++) {
    const p = entrada[i] || {};
    const nome = texto(p.nome, 40);
    if (nome.length < 2) return { erro: 'Dê um nome ao plano (ex.: Mensal).' };
    const valor = paraCentavos(p.valor);
    if (valor === undefined || valor <= 0 || valor > VALOR_MAX) return { erro: `Valor inválido no plano "${nome}". Use o formato 149,90.` };
    const tipo = p.tipo === undefined || p.tipo === null || p.tipo === '' || p.tipo === 'recorrente' ? null : p.tipo;
    if (tipo && !TIPOS_AVULSOS.includes(tipo)) return { erro: `Tipo inválido no plano "${nome}".` };
    const meses = tipo ? 1 : Math.round(Number(p.meses) || 1);
    if (!INTERVALOS.includes(meses)) return { erro: `Periodicidade inválida no plano "${nome}".` };
    let validadeDias;
    if (tipo === 'pacote' && p.validadeDias !== undefined && p.validadeDias !== null && p.validadeDias !== '') {
      validadeDias = Math.round(Number(p.validadeDias));
      if (!Number.isFinite(validadeDias) || validadeDias < 1 || validadeDias > VALIDADE_MAX_DIAS) return { erro: `A validade do plano "${nome}" fica entre 1 e ${VALIDADE_MAX_DIAS} dias.` };
    }
    // Mensalidade presencial e mensalidade de consultoria são produtos distintos; sem escolha, o plano vale para os dois.
    const para = tipo || p.para === undefined || p.para === null || p.para === '' ? 'todos' : p.para;
    if (!planoParaValido(para)) return { erro: `Escolha para quem vale o plano "${nome}": ${PLANO_PARA.join(', ')}.` };
    let id = /^[\w-]{1,24}$/.test(String(p.id || '')) ? String(p.id) : idDoPlano(i, usados);
    if (usados.has(id)) id = idDoPlano(i, usados);
    usados.add(id);
    planos.push({ id, nome, valor, meses, descricao: texto(p.descricao, 100), ...(tipo ? { tipo } : para !== 'todos' ? { para } : {}), ...(validadeDias ? { validadeDias } : {}) });
  }
  return { planos };
}

module.exports = { INTERVALOS, MAX_PLANOS, TIPOS_AVULSOS, paraCentavos, limparPlanos };
