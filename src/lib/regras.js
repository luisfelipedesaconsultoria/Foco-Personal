// Regras e combinados: opções que o personal escolhe e os textos curtos de cada uma.
// Os valores aceitos são os mesmos do servidor (functions/lib/regras.js).

export const TOLERANCIAS = [0, 3, 7, 15, 30];
export const AVISO_HORAS = [0, 2, 6, 12, 24, 48];
export const REPOR_DIAS = [7, 14, 30, 60];

export const FALTAS_QTD = [2, 3, 4];
export const CHECKIN_DIAS = [7, 14, 21, 30];
export const CICLO_ADERENCIA = [50, 60, 70, 80];
export const GUARDA_DIAS = [30, 60, 90, 180];
export const ESPERA_DIAS = [0, 2, 3, 5, 7];
export const INTERESSADO_DIAS = [0, 3, 5, 7, 14];
export const VENCENDO_DIAS = [3, 5, 7, 10];
export const CARGA_HISTORICO = [1, 2, 3];
export const CARGA_TETO = [0, 10, 15, 20];

export const REVISAO_DIAS = [3, 7, 14];
export const MODOS_LIBERACAO = [["sistema", "O sistema libera"], ["travas", "Travas inteligentes"], ["personal", "Eu libero"]];
export const PROGRESSAO_CORRIDA = [5, 8, 10];
export const DISTRIBUICOES_CORRIDA = [["polarizado", "Polarizado"], ["piramidal", "Piramidal"]];
export const AJUSTES_CORRIDA = [["aprovar", "Eu aprovo"], ["automatico", "Automático"]];

export const rotuloTolerancia = (d) => (d === 0 ? "Sem tolerância" : `${d} dias`);
export const rotuloAviso = (h) => (h === 0 ? "Até o horário" : h % 24 === 0 ? `${h / 24} ${h === 24 ? "dia" : "dias"} antes` : `${h} h antes`);
export const rotuloPrazo = (d) => `${d} dias`;

// Avisos automáticos que o personal pode ligar ou desligar aluno por aluno.
export const AVISOS_DO_ALUNO = [
  { id: "pagamento", nome: "Lembretes de pagamento" },
  { id: "treino", nome: "Lembrete do treino" },
  { id: "bemestar", nome: "Check-in da semana" },
  { id: "resumo", nome: "Resumo da semana" },
  { id: "avaliacao", nome: "Avaliação periódica" },
  { id: "agenda_lembrete", nome: "Lembrete do atendimento" },
];

// Frase do que vale hoje, para a linha de resumo de cada regra.
export function resumoBloqueio(b) {
  if (!b.ativo) return "Desligado: o aluno nunca perde o acesso por atraso";
  return b.toleranciaDias > 0 ? `Pausa o treino ${b.toleranciaDias} dias depois do vencimento` : "Pausa o treino no dia seguinte ao vencimento";
}

export function resumoFalta(f) {
  if (!f.ativo) return "Desligado: sem aviso de falta pelo app";
  return `Aviso ${rotuloAviso(f.avisoHoras).toLowerCase()} · repor em até ${f.reporDias} dias · ${f.semAviso === "repoe" ? "aviso tarde ainda repõe" : "aviso tarde perde a aula"}`;
}

// Vender aula avulsa e pacote: vem ligado; o personal pode desligar em Regras e combinados.
export const vendasLigadas = (regras) => !regras || !regras.vendas || regras.vendas.ativo !== false;

// Valores do padrão do app, usados quando o personal ainda não escolheu nada (iguais aos do servidor).
export const PADRAO_REGRAS = {
  bloqueio: { ativo: true, toleranciaDias: 0, provisorio: true },
  falta: { ativo: false, avisoHoras: 12, reporDias: 14, semAviso: "perde" },
  atencao: { faltas: true, queda: true, checkin: true, faltasQtd: 2, checkinDias: 14, contato: false, contatoDias: 7, saude: true, ciclo: true, cicloAderencia: 70, checkinDiario: true, espera: 3, interessado: 5 },
  cuidado: { aniversario: true, retorno: true, parabens: true, mensal: true, reteste: true },
  aceite: { ativo: false },
  guarda: { videosDias: 90 },
  vendas: { ativo: true },
  aula: { podioAoAluno: false },
  cardio: { extra: true, zonasAluno: true },
  cobranca: { vencendoDias: 7, sugerirMes: true },
  movimento: { assinatura: "firme" },
  agenda: { filaDeEspera: true },
  treino: { trocaExercicio: false },
  saude: { travar: false },
  carga: { historicoMinimo: 1, tetoSalto: 0 },
  testes: { classificacao: true, sugerir: true, pedirAuto: true },
  cadastro: { aprovacao: true, codigoAtivo: true, diagnostico: true },
  revisao: { ativa: true, aluno: true, janelaDias: 7 },
  liberacao: { musculacao: "sistema", corrida: "travas" },
  corrida: { progressao: 8, distribuicao: "polarizado", ajuste: "aprovar" },
  assistente: { acolhimento: "perguntar", abandono: "perguntar", marco: "perguntar", dicas: "desligado", agenda: "perguntar", renovar: "perguntar" },
};

// O que o sistema prepara para o personal (assistente). "sozinho" só existe onde é só comunicação de baixo risco.
export const MODOS_ASSISTENTE = [["perguntar", "Perguntar"], ["sozinho", "Sozinho"], ["desligado", "Desligado"]];
export const ACOES_DO_ASSISTENTE = [
  { id: "acolhimento", nome: "Acolher aluno novo", texto: "Nos primeiros 14 dias: plano dos primeiros treinos e mensagem de boas-vindas.", sozinho: true },
  { id: "abandono", nome: "Risco de abandono", texto: "Aluno recente que não começou ou está abaixo do ritmo combinado: mensagem de retomada.", sozinho: true },
  { id: "marco", nome: "Marcos da meta", texto: "Metade do caminho, reta final e última semana da meta que o aluno informou.", sozinho: true },
  { id: "dicas", nome: "Dica pelo diagnóstico", texto: "Uma dica curta escolhida pelo que o aluno contou (sono, estresse, cuidados, começando agora).", sozinho: true },
  { id: "agenda", nome: "Encaixar na agenda", texto: "Aluno presencial sem horário fixo: propõe horários livres entre os que você já atende. Só vale depois do seu toque.", sozinho: false },
  { id: "renovar", nome: "Renovar o ciclo", texto: "Quando o ciclo termina, o próximo já abre montado (progride ou recomeça mais leve). Só vale depois do seu toque.", sozinho: false },
];

// Sinais da lista Atenção que o personal liga ou desliga (e, por aluno, abre exceção).
export const SINAIS_ATENCAO = [
  { id: "faltas", nome: "Faltas seguidas", texto: "Aluno com várias faltas nas últimas 3 semanas (usa a regra de faltas e reposição)." },
  { id: "queda", nome: "Queda de frequência", texto: "Treina bem menos nas últimas 2 semanas do que nas 2 anteriores." },
  { id: "checkin", nome: "Check-in parado", texto: "Deixou de responder o check-in da semana." },
  { id: "contato", nome: "Sem contato", texto: "Nenhum aviso, mensagem ou conversa registrada há alguns dias." },
  { id: "ciclo", nome: "Ciclo terminou", texto: "O ciclo da periodização acabou: o app mostra a aderência e sugere se o próximo ciclo progride ou recomeça mais leve." },
  { id: "checkinDiario", nome: "Check-in diário em alerta", texto: "Sono ou energia baixos, queda em relação à semana anterior ou dor repetida nos check-ins dos últimos 7 dias." },
  { id: "saude", nome: "Saúde pendente", texto: "O questionário de saúde (PAR-Q) tem alerta e a liberação médica ainda não foi registrada na ficha do aluno." },
];

// Sugestões de aviso de cuidado que o personal aprova e envia em um toque.
export const AVISOS_DE_CUIDADO = [
  { id: "aniversario", nome: "Aniversário", texto: "No dia do aniversário (precisa da data de nascimento na ficha)." },
  { id: "retorno", nome: "Voltou a treinar", texto: "Quando o aluno treina de novo depois de 10 dias ou mais parado." },
  { id: "parabens", nome: "Parabéns pela evolução", texto: "Quando a avaliação nova mostra melhora nas medidas ou nas cargas." },
  { id: "mensal", nome: "Resumo do mês", texto: "Nos primeiros dias do mês: quantos treinos o aluno fez no mês que passou." },
  { id: "reteste", nome: "Hora de reaplicar os testes", texto: "Quando o último teste físico do aluno tem 8 semanas ou mais." },
];

export const resumoSinais = (a) => {
  const ligados = SINAIS_ATENCAO.filter((s) => a[s.id]).map((s) => s.nome.toLowerCase());
  return ligados.length ? `Entram na lista: ${ligados.join(", ")}` : "Só os sinais básicos: sumiu, convite parado e sem treino";
};
