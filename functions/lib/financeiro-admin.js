// Contas da plataforma para o administrador: quanto entrou, quanto vence, quem está devendo, e as regras do estorno.
// Funções puras sobre listas já lidas do banco (api/admin/financeiro.js e api/admin/treinadores.js).

const DIA_MS = 24 * 60 * 60 * 1000;
const FUSO_MS = 3 * 60 * 60 * 1000; // meses contados no horário de Brasília (UTC-3)
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

// "2026-12" do instante, no horário de Brasília.
function mesDe(ms) {
  const d = new Date(ms - FUSO_MS);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}
function rotuloDoMes(chave) {
  const [a, m] = chave.split('-');
  return `${MESES[Number(m) - 1]}/${a.slice(2)}`;
}
function mesAnterior(chave, voltar = 1) {
  const [a, m] = chave.split('-').map(Number);
  const d = new Date(Date.UTC(a, m - 1 - voltar, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

// treinadores: [{ id, nome, marca, estado, planoAte, mensalidade, diasRestantes }] (lista de api/admin/treinadores.js)
// pagamentos: [{ valor, pagoEm, estornado }]
function resumoFinanceiro({ treinadores, pagamentos, agora = Date.now(), precoPadrao = 0 }) {
  const nome = (t) => t.marca || t.nome || t.email || 'Treinador';
  const valorDe = (t) => (t.mensalidade != null ? t.mensalidade : precoPadrao);

  const validos = (pagamentos || []).filter((p) => !p.estornado);
  const porMes = {};
  for (const p of validos) {
    const k = mesDe(new Date(p.pagoEm).getTime());
    porMes[k] = (porMes[k] || 0) + (p.valor || 0);
  }
  const atual = mesDe(agora);
  const serie = [];
  for (let i = 5; i >= 0; i--) {
    const k = mesAnterior(atual, i);
    serie.push({ mes: k, rotulo: rotuloDoMes(k), total: porMes[k] || 0 });
  }

  const pagantes = (treinadores || []).filter((t) => t.estado === 'ativo' || t.estado === 'em_atraso');
  const mrr = pagantes.reduce((acc, t) => acc + valorDe(t), 0);

  const vencem = (treinadores || [])
    .filter((t) => t.estado === 'ativo' && t.planoAte)
    .map((t) => ({ id: t.id, nome: nome(t), valor: valorDe(t), planoAte: t.planoAte, dias: Math.ceil((new Date(t.planoAte).getTime() - agora) / DIA_MS) }))
    .filter((t) => t.dias >= 0 && t.dias <= 30)
    .sort((a, b) => a.dias - b.dias || a.nome.localeCompare(b.nome, 'pt-BR'));

  const atrasados = (treinadores || [])
    .filter((t) => (t.estado === 'em_atraso' || t.estado === 'vencido') && t.planoAte)
    .map((t) => ({ id: t.id, nome: nome(t), valor: valorDe(t), planoAte: t.planoAte, estado: t.estado, diasAtraso: Math.max(1, Math.floor((agora - new Date(t.planoAte).getTime()) / DIA_MS)) }))
    .sort((a, b) => b.diasAtraso - a.diasAtraso || a.nome.localeCompare(b.nome, 'pt-BR'));

  return {
    mrr,
    recebidoMes: porMes[atual] || 0,
    recebidoMesAnterior: porMes[mesAnterior(atual)] || 0,
    serie,
    vencem30: vencem,
    vencem30Total: vencem.reduce((acc, t) => acc + t.valor, 0),
    atrasados,
    emAbertoTotal: atrasados.reduce((acc, t) => acc + t.valor, 0),
    semVencimento: (treinadores || []).filter((t) => t.estado === 'ativo' && !t.planoAte).length,
    pagantes: pagantes.length,
  };
}

const erro = (status, msg) => Object.assign(new Error(msg), { status });

// Estorno de um pagamento da assinatura. Só o mais recente (ainda não estornado) do treinador pode ser desfeito,
// porque cada pagamento soma meses ao fim do período do anterior: desfazer um do meio deixaria o vencimento errado.
// Devolve o novo fim do período pago: o do pagamento anterior; sem anterior, o dia em que este foi registrado.
// pagamentos: [{ id, periodo_ate, pago_em, estornado }] do treinador.
function planejarEstorno(pagamentos, pagamentoId) {
  const alvo = (pagamentos || []).find((p) => p.id === pagamentoId);
  if (!alvo) throw erro(404, 'Pagamento não encontrado.');
  if (alvo.estornado) throw erro(409, 'Este pagamento já foi estornado.');
  const validos = pagamentos.filter((p) => !p.estornado).sort((a, b) => new Date(b.periodo_ate).getTime() - new Date(a.periodo_ate).getTime());
  if (validos[0].id !== alvo.id) throw erro(409, 'Estorne primeiro o pagamento mais recente deste treinador.');
  const anterior = validos[1];
  return { planoAte: anterior ? anterior.periodo_ate : alvo.pago_em };
}

const MOTIVO_MIN = 3;
const MOTIVO_MAX = 140;
function limparMotivo(texto) {
  const m = String(texto == null ? '' : texto).replace(/\s+/g, ' ').trim();
  if (m.length < MOTIVO_MIN) throw erro(400, 'Conte o motivo do estorno (pelo menos 3 letras).');
  return m.slice(0, MOTIVO_MAX);
}

module.exports = { resumoFinanceiro, planejarEstorno, limparMotivo, mesDe };
