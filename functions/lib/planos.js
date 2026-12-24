// Plano do treinador: um só, fixo, R$ 29,90 por mês, com tudo liberado, e o teste grátis de 7 dias.
//
// Como a assinatura funciona (o provedor de pagamento está em espera, então a baixa é manual):
//  - trial:   7 dias com tudo liberado; vencido o prazo, o painel fica só para consulta (402 ao gravar);
//  - ativo:   o admin registra o pagamento do mês (+1 mês em `plano_ate`). Passando de `plano_ate` o plano
//             entra em atraso por CARENCIA_DIAS (tudo continua liberado, com aviso) e depois fica só para consulta;
//  - `plano_ate` nulo em plano 'ativo' = sem vencimento (cortesia combinada pelo admin).
//  - provisório: quem pede para assinar ("Já paguei") não fica só em consulta esperando a conferência: o pedido libera o painel por
//             PROVISORIO_HORAS. O admin confere e dá baixa; se não achar o pagamento, recusa o pedido e o painel volta a só consulta.
// Seus alunos nunca perdem acesso por causa da assinatura do treinador.

const TRIAL_DIAS = 7;
const PRECO_MENSAL = 2990; // centavos
const CARENCIA_DIAS = 5;
const PROVISORIO_HORAS = 48;
const REAVISO_HORAS = 24; // o admin é avisado de novo do mesmo pedido no mínimo depois disto
const HORA_MS = 60 * 60 * 1000;
const DIA_MS = 24 * 60 * 60 * 1000;

// Regras que o admin mudou no app (preço e carência). Quem lê a configuração (lib/config-plataforma.js) as deixa aqui, e então toda
// conta de assinatura da mesma instância (API ou job) usa os mesmos números. Sem nada cadastrado, valem os padrões acima.
let regrasDoAdmin = null;
function definirRegrasDoPlano(cfg) {
  regrasDoAdmin = cfg ? { preco: cfg.preco, carenciaDias: cfg.carenciaDias } : null;
}

const PLANOS = [
  {
    id: 'foco',
    nome: 'Foco Personal',
    descricao: 'Tudo em um plano só, sem limite de alunos.',
    recursos: [
      'Alunos ilimitados, programas A/B/C e biblioteca com vídeos',
      'Cobrança por Pix com lembretes automáticos e recibos',
      'Avaliação física personalizada, com fotos e laudo',
      'Avisos no celular do aluno, recado em vídeo e correção de execução',
      'Sala de cardio ao vivo com zonas de frequência',
    ],
    preco: PRECO_MENSAL,
    destaque: true,
  },
];

// Planos antigos escolhidos no cadastro antes do plano único continuam sendo aceitos.
const ANTIGOS = ['essencial', 'completo'];
const idsValidos = () => [...PLANOS.map((p) => p.id), ...ANTIGOS];

// Soma meses de calendário (31/jan + 1 mês = 28 ou 29/fev), em UTC.
function somarMeses(data, meses = 1) {
  const d = new Date(data);
  const dia = d.getUTCDate();
  const alvo = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + meses, 1, d.getUTCHours(), d.getUTCMinutes(), d.getUTCSeconds()));
  const ultimo = new Date(Date.UTC(alvo.getUTCFullYear(), alvo.getUTCMonth() + 1, 0)).getUTCDate();
  alvo.setUTCDate(Math.min(dia, ultimo));
  return alvo;
}

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const referenciaDoMes = (data) => `${MESES[new Date(data).getUTCMonth()]}/${new Date(data).getUTCFullYear()}`;

// Em que pé está a assinatura. `somenteLeitura` é o que o servidor usa para recusar gravações (402).
//   estado: 'trial' | 'trial_vencido' | 'ativo' | 'em_atraso' | 'vencido'
//   diasRestantes: dias até o fim do teste ou do mês pago (negativo = já passou); null = sem prazo.
// `cfg` (opcional) traz as regras que o admin mudou no app: { preco, carenciaDias } (ver lib/config-plataforma.js).
function situacaoAssinatura(t, agora = Date.now(), cfg = null) {
  const s = situacaoBase(t, agora, cfg);
  if (!s.somenteLeitura || !t || !t.assinatura_solicitada_em || t.assinatura_recusada_em) return s;
  const pedido = Date.parse(t.assinatura_solicitada_em);
  if (Number.isNaN(pedido) || agora - pedido >= PROVISORIO_HORAS * HORA_MS) return s;
  return { ...s, somenteLeitura: false, provisorio: true, provisorioAte: new Date(pedido + PROVISORIO_HORAS * HORA_MS).toISOString() };
}

function situacaoBase(t, agora, cfg) {
  const regras = cfg || regrasDoAdmin;
  const preco = regras && regras.preco != null ? regras.preco : PRECO_MENSAL;
  const carencia = regras && regras.carenciaDias != null ? regras.carenciaDias : CARENCIA_DIAS;
  const valor = t && t.mensalidade != null ? t.mensalidade : preco;
  const base = { valor, trialTerminaEm: (t && t.trial_termina_em) || null, planoAte: (t && t.plano_ate) || null };
  if (!t) return { ...base, estado: 'trial', diasRestantes: null, somenteLeitura: false };

  if (t.plano === 'ativo') {
    if (!t.plano_ate) return { ...base, estado: 'ativo', diasRestantes: null, somenteLeitura: false };
    const fim = new Date(t.plano_ate).getTime();
    const dias = Math.ceil((fim - agora) / DIA_MS);
    if (agora <= fim) return { ...base, estado: 'ativo', diasRestantes: dias, somenteLeitura: false };
    if (agora <= fim + carencia * DIA_MS) return { ...base, estado: 'em_atraso', diasRestantes: dias, somenteLeitura: false };
    return { ...base, estado: 'vencido', diasRestantes: dias, somenteLeitura: true };
  }

  if (!t.trial_termina_em) return { ...base, estado: 'trial', diasRestantes: null, somenteLeitura: false };
  const fim = new Date(t.trial_termina_em).getTime();
  const dias = Math.ceil((fim - agora) / DIA_MS);
  if (agora > fim) return { ...base, estado: 'trial_vencido', diasRestantes: dias, somenteLeitura: true };
  return { ...base, estado: 'trial', diasRestantes: dias, somenteLeitura: false };
}

module.exports = { TRIAL_DIAS, PRECO_MENSAL, CARENCIA_DIAS, PROVISORIO_HORAS, REAVISO_HORAS, PLANOS, idsValidos, somarMeses, referenciaDoMes, situacaoAssinatura, definirRegrasDoPlano };
