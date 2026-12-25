// Calendário: datas (AAAA-MM-DD, no fuso do aparelho) e como cada tipo de evento aparece.
import { hojeLocal } from "./format.js";
import { IconDumbbell, IconHeartbeat, IconCheckin, IconWallet, IconReport, IconVideo, IconCamera, IconCalendar, IconCheck, IconTrophy, IconPeople, IconTimer, IconBolt } from "../icons";

const pad = (n) => String(n).padStart(2, "0");
export const isoDe = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const deIso = (iso) => new Date(`${iso}T12:00:00`);
export { hojeLocal };
export const somarDias = (iso, n) => {
  const d = deIso(iso);
  d.setDate(d.getDate() + n);
  return isoDe(d);
};
export const primeiroDoMes = (iso) => `${String(iso).slice(0, 7)}-01`;
export const somarMeses = (iso, n) => {
  const d = deIso(primeiroDoMes(iso));
  d.setMonth(d.getMonth() + n);
  return isoDe(d);
};
// 6 semanas completas (domingo a sábado) que cobrem o mês.
export function gradeDoMes(iso) {
  const ini = deIso(primeiroDoMes(iso));
  ini.setDate(1 - ini.getDay());
  return Array.from({ length: 42 }, (_, i) => {
    const d = new Date(ini);
    d.setDate(ini.getDate() + i);
    return isoDe(d);
  });
}
export const nomeDoMes = (iso) => deIso(iso).toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
export const diaCompleto = (iso) => deIso(iso).toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });
export const horaDe = (quando) => new Date(quando).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

// Cada tipo: rótulo, cor do ponto e ícone. `semHora`: o horário do evento não é real (só vale o dia).
export const TIPOS = {
  agendado: { rotulo: "Atendimento", cor: "#7F77DD", icone: IconCalendar },
  treino: { rotulo: "Treino", cor: "#F2B705", icone: IconDumbbell },
  cardio: { rotulo: "Cardio", cor: "#E5484D", icone: IconHeartbeat },
  corrida: { rotulo: "Corrida", cor: "#2BB5A0", icone: IconTimer, semHora: true },
  aula: { rotulo: "Aula ao vivo", cor: "#FF7A45", icone: IconHeartbeat },
  avaliacao: { rotulo: "Avaliação", cor: "#378ADD", icone: IconCheckin, semHora: true },
  pagamento: { rotulo: "Cobrança", cor: "#1D9E75", icone: IconWallet, semHora: true },
  relatorio: { rotulo: "Relatório", cor: "#D4537E", icone: IconReport },
  correcao: { rotulo: "Correção", cor: "#EF9F27", icone: IconVideo },
  recado: { rotulo: "Recado", cor: "#5DCAA5", icone: IconCamera },
  presenca: { rotulo: "Presença", cor: "#639922", icone: IconCheck, semHora: true },
  evento: { rotulo: "Evento", cor: "#C77DFF", icone: IconTrophy },
};

// O que o personal pode marcar na agenda (o mesmo `tipo` que o servidor guarda). `publicos`: para quem vale, o primeiro é o padrão:
// "aluno" (um aluno), "todos" (todos os alunos dele) ou "ninguem" (só na agenda do personal).
export const CATEGORIAS = {
  atendimento: { rotulo: "Atendimento", detalhe: "Treino com o personal, com um aluno", cor: "#7F77DD", icone: IconDumbbell, publicos: ["aluno", "ninguem"], duracoes: [30, 45, 60, 90], semanal: true, local: false },
  sessao: { rotulo: "Sessão de consultoria", detalhe: "Encontro online com um aluno de consultoria", cor: "#2FB59A", icone: IconVideo, publicos: ["aluno"], duracoes: [30, 45, 60, 90], semanal: true, local: false },
  aula: { rotulo: "Aula avulsa", detalhe: "Uma aula única, fora da rotina do aluno", cor: "#F2B705", icone: IconTimer, publicos: ["aluno", "ninguem"], duracoes: [30, 45, 60, 90], semanal: false, local: true },
  aula_grupo: { rotulo: "Aula em grupo", detalhe: "Turma, com aula ao vivo e cardio", cor: "#FF7A45", icone: IconPeople, publicos: ["todos", "ninguem"], duracoes: [30, 45, 60, 90], semanal: true, local: true },
  avaliacao: { rotulo: "Avaliação física", detalhe: "Medidas, fotos e cardio de um aluno", cor: "#378ADD", icone: IconCheckin, publicos: ["aluno"], duracoes: [30, 45, 60, 90], semanal: false, local: true },
  evento: { rotulo: "Evento", detalhe: "Corrida, workshop, confraternização...", cor: "#C77DFF", icone: IconTrophy, publicos: ["todos", "aluno"], duracoes: [60, 90, 120, 180], semanal: false, local: true },
  outro: { rotulo: "Compromisso", detalhe: "Qualquer outra coisa, do zero", cor: "#8A8F98", icone: IconBolt, publicos: ["ninguem", "aluno", "todos"], duracoes: [30, 45, 60, 90], semanal: true, local: true },
};
// Vagas de um evento: "3 de 10 vagas" (e a espera, se houver). Sem limite de vagas, não mostra nada.
export const textoVagas = (e) => (e.vagas ? `${e.confirmados || 0} de ${e.vagas} vagas${e.naEspera ? ` · ${e.naEspera} na espera` : ""}` : null);
// O que o aluno pode fazer em um evento com vagas, segundo a situação dele: entrar, entrar na espera ou sair. Evento que já passou não oferece nada.
export function acaoDeVagas(e, agora = Date.now()) {
  if (!e.vagas || Date.parse(e.quando) <= agora) return null;
  if (e.minha?.situacao === "confirmada") return { tipo: "sair", rotulo: "Sair da lista", texto: "Você está confirmado neste evento." };
  if (e.minha?.situacao === "espera") return { tipo: "sair", rotulo: "Sair da lista de espera", texto: `Você está na lista de espera (posição ${e.minha.posicao || 1}). Se abrir uma vaga, você é confirmado e recebe um aviso.` };
  return (e.confirmados || 0) >= e.vagas ? { tipo: "entrar", rotulo: "Entrar na lista de espera", texto: "A turma está cheia. Entre na lista de espera: se alguém desistir, você é o próximo." } : { tipo: "entrar", rotulo: "Quero participar", texto: "Garanta a sua vaga." };
}
export const ORDEM_CATEGORIAS = ["atendimento", "sessao", "aula", "aula_grupo", "avaliacao", "evento", "outro"];
export const PUBLICOS = { aluno: "Um aluno", todos: "Todos os alunos", ninguem: "Só eu" };
export const IDEIAS_DE_EVENTO = ["Corrida em grupo", "Aula aberta", "Workshop", "Confraternização", "Treino ao ar livre", "Desafio do mês"];

// Como cada item aparece na lista e no calendário: o atendimento marcado mostra o tipo que o personal escolheu.
export const aparenciaDe = (e) => (e.tipo === "agendado" && CATEGORIAS[e.categoria] ? CATEGORIAS[e.categoria] : TIPOS[e.tipo] || TIPOS.recado);

// Filtros da tela (um toque): quais tipos cada um deixa passar.
export const FILTROS_AGENDA = [
  { valor: "tudo", rotulo: "Tudo", tipos: null },
  { valor: "atendimentos", rotulo: "Atendimentos", tipos: ["agendado", "presenca"] },
  { valor: "treinos", rotulo: "Treinos", tipos: ["treino", "cardio", "corrida", "aula"] },
  { valor: "cobrancas", rotulo: "Cobranças", tipos: ["pagamento"] },
  { valor: "avaliacoes", rotulo: "Avaliações", tipos: ["avaliacao", "relatorio"] },
  { valor: "eventos", rotulo: "Eventos", tipos: ["evento"] },
];
