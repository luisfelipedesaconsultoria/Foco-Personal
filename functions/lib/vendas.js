// Vendas avulsas do personal: aula avulsa e pacote de aulas (e, na avaliação avulsa, o valor cobrado).
// O personal informa o valor da hora; o sistema calcula o pacote (valor × quantidade, menos o desconto). O saldo de aulas de um pacote NÃO
// fica guardado: sai das presenças do aluno (atendimento registrado pelo personal, presença marcada ou "Cheguei") desde o dia da compra,
// mais o ajuste manual do personal. Funções puras: quem lê o banco é functions/api/vendas.js.

const { paraCentavos } = require('./planosPagamento');
const { emLotes } = require('./atividade');
const { diaDe, inicioDoDia } = require('./agenda');

const TIPOS = ['aula', 'pacote', 'avaliacao'];
const QUANTIDADE_MAX = 200;
const VALOR_MAX = 100000000; // centavos
const VALIDADE_MAX_DIAS = 730;

const texto = (v, max) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, max);
const dataValida = (s) => /^\d{4}-\d{2}-\d{2}$/.test(String(s || '')) && !Number.isNaN(Date.parse(`${s}T12:00:00Z`));
const somarDias = (dia, n) => new Date(Date.parse(`${dia}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);

// Desconto em % (0 a 100) ou em reais. Vazio: sem desconto.
function lerDesconto(d, bruto) {
  if (d === undefined || d === null || d === '') return { centavos: 0 };
  const tipo = d.tipo === 'reais' ? 'reais' : 'pct';
  if (d.valor === undefined || d.valor === null || d.valor === '') return { centavos: 0 };
  if (tipo === 'pct') {
    const pct = Number(String(d.valor).replace(',', '.'));
    if (!Number.isFinite(pct) || pct < 0 || pct > 100) return { erro: 'O desconto em % fica entre 0 e 100.' };
    return { centavos: Math.round((bruto * pct) / 100) };
  }
  const reais = paraCentavos(d.valor);
  if (reais === undefined) return { erro: 'Desconto inválido. Use o formato 20,00.' };
  if (reais > bruto) return { erro: 'O desconto não pode ser maior que o valor do pacote.' };
  return { centavos: reais };
}

// Valor do pacote: { valorHora (centavos), quantidade, desconto? } -> { bruto, desconto, total } em centavos, ou { erro }.
function calcularPacote({ valorHora, quantidade, desconto }) {
  const hora = Number(valorHora);
  const qtd = Number(quantidade);
  if (!Number.isInteger(hora) || hora <= 0 || hora > VALOR_MAX) return { erro: 'Informe o valor da hora (ex.: 120,00).' };
  if (!Number.isInteger(qtd) || qtd < 1 || qtd > QUANTIDADE_MAX) return { erro: `A quantidade de aulas fica entre 1 e ${QUANTIDADE_MAX}.` };
  const bruto = hora * qtd;
  if (bruto > VALOR_MAX) return { erro: 'O valor do pacote ficou alto demais.' };
  const d = lerDesconto(desconto, bruto);
  if (d.erro) return { erro: d.erro };
  return { bruto, desconto: d.centavos, total: bruto - d.centavos };
}

// Valida a venda que o app mandou e devolve a linha para gravar em vendas_avulsas. { linha } ou { erro }.
//   entrada: { tipo: 'aula'|'pacote', planoId?, quantidade?, valorHora?, desconto?, validadeDias?, pago?, data?, obs? }
//   catalogo: os planos do personal (treinadores.planos_pagamento), usados para o nome e os valores padrão.
function limparVenda(entrada, { catalogo = [], hoje }) {
  const e = entrada || {};
  if (e.tipo !== 'aula' && e.tipo !== 'pacote') return { erro: 'Escolha aula avulsa ou pacote de aulas.' };
  const plano = e.planoId ? (catalogo || []).find((p) => p.id === e.planoId && p.tipo === e.tipo) : null;
  if (e.planoId && !plano) return { erro: 'Plano não encontrado.' };

  const valorHora = e.valorHora !== undefined && e.valorHora !== '' && e.valorHora !== null ? paraCentavos(e.valorHora) : plano ? plano.valor : undefined;
  const quantidade = e.tipo === 'aula' ? 1 : Math.round(Number(e.quantidade));
  const conta = calcularPacote({ valorHora, quantidade, desconto: e.tipo === 'aula' ? undefined : e.desconto });
  if (conta.erro) return { erro: conta.erro };

  const data = e.data === undefined ? hoje : e.data;
  if (!dataValida(data)) return { erro: 'Data inválida.' };

  let validadeDias = null;
  if (e.tipo === 'pacote') {
    const bruta = e.validadeDias === undefined ? (plano && plano.validadeDias) || '' : e.validadeDias;
    if (bruta !== '' && bruta !== null) {
      validadeDias = Math.round(Number(bruta));
      if (!Number.isFinite(validadeDias) || validadeDias < 1 || validadeDias > VALIDADE_MAX_DIAS) return { erro: `A validade fica entre 1 e ${VALIDADE_MAX_DIAS} dias.` };
    }
  }

  const pago = e.pago === true;
  return {
    linha: {
      tipo: e.tipo,
      titulo: texto(e.tipo === 'aula' ? (plano && plano.nome) || 'Aula avulsa' : (plano && plano.nome) || `Pacote de ${quantidade} aula${quantidade === 1 ? '' : 's'}`, 80),
      plano_id: plano ? plano.id : null,
      quantidade,
      valor_hora: valorHora,
      desconto: conta.desconto,
      valor_total: conta.total,
      data,
      validade_em: validadeDias ? somarDias(data, validadeDias) : null,
      status: pago ? 'pago' : 'pendente',
      pago_em: pago ? new Date().toISOString() : null,
      obs: texto(e.obs, 300) || null,
    },
  };
}

// Saldo dos pacotes de UM aluno. `pacotes`: [{ id, data, validade_em, quantidade, ajuste_aulas, created_at }]; `dias`: os dias (AAAA-MM-DD) em que
// ele teve aula. Cada dia de aula dá baixa em uma aula do pacote mais antigo que ainda vale naquele dia (a data da compra até a validade).
// O ajuste do personal soma (aula extra) ou subtrai (correção) do que foi usado. Devolve { [id]: { usadas, saldo, situacao } }.
function saldoDosPacotes(pacotes, dias, hoje) {
  const livres = [...new Set(dias || [])].sort();
  const saida = {};
  const ordem = [...(pacotes || [])].sort((a, b) => String(a.data).localeCompare(String(b.data)) || String(a.created_at || '').localeCompare(String(b.created_at || '')));
  for (const p of ordem) {
    const ajuste = Number(p.ajuste_aulas) || 0;
    const limite = Math.max(0, p.quantidade - Math.max(0, ajuste));
    const elegiveis = livres.filter((d) => d >= p.data && (!p.validade_em || d <= p.validade_em));
    const tomadas = elegiveis.slice(0, limite);
    for (const d of tomadas) livres.splice(livres.indexOf(d), 1);
    const usadas = Math.min(p.quantidade, Math.max(0, tomadas.length + ajuste));
    const saldo = p.quantidade - usadas;
    const situacao = saldo === 0 ? 'acabou' : p.validade_em && hoje > p.validade_em ? 'vencido' : 'aberto';
    saida[p.id] = { usadas, saldo, situacao };
  }
  return saida;
}

// Dias em que cada aluno teve aula desde `desde` (AAAA-MM-DD): atendimento registrado pelo personal, presença marcada (por ele ou pelo
// aluno em "Cheguei"). Treino feito em casa e cardio não contam: não são aula com o personal. { [alunoId]: ['AAAA-MM-DD', ...] }.
async function diasDeAula(supabase, alunoIds, desde) {
  const saida = Object.fromEntries((alunoIds || []).map((id) => [id, new Set()]));
  if (!alunoIds || !alunoIds.length) return {};
  const [sessoes, presencas] = await Promise.all([
    emLotes(alunoIds, (lote) => supabase.from('treino_sessoes').select('aluno_id, iniciada_em').in('aluno_id', lote).eq('registrada_por', 'treinador').gte('iniciada_em', inicioDoDia(desde))),
    emLotes(alunoIds, (lote) => supabase.from('presencas').select('aluno_id, dia').in('aluno_id', lote).gte('dia', desde)),
  ]);
  for (const s of sessoes) if (saida[s.aluno_id]) saida[s.aluno_id].add(diaDe(s.iniciada_em));
  for (const p of presencas) if (saida[p.aluno_id]) saida[p.aluno_id].add(String(p.dia).slice(0, 10));
  return Object.fromEntries(Object.entries(saida).map(([id, set]) => [id, [...set].sort()]));
}

// Dá baixa no recebimento: a venda de aluno cadastrado vira uma cobrança paga (alimenta recibo e Contabilidade).
async function receber(supabase, venda) {
  const agora = new Date().toISOString();
  let pagamentoId = venda.pagamento_id || null;
  if (venda.aluno_id && !pagamentoId) {
    const { data: pg, error: e1 } = await supabase
      .from('pagamentos')
      .insert({ aluno_id: venda.aluno_id, referencia: venda.titulo, status: 'pago', data: venda.data, valor: venda.valor_total, origem: 'manual', pago_em: agora })
      .select('id')
      .single();
    if (e1) throw e1;
    pagamentoId = pg.id;
  }
  const { error } = await supabase.from('vendas_avulsas').update({ status: 'pago', pago_em: agora, pagamento_id: pagamentoId }).eq('id', venda.id);
  if (error) throw error;
}

module.exports = { TIPOS, QUANTIDADE_MAX, VALIDADE_MAX_DIAS, calcularPacote, limparVenda, saldoDosPacotes, diasDeAula, somarDias, receber };
