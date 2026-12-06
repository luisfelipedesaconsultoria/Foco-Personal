// Calendário: datas (AAAA-MM-DD, no fuso do aparelho) e como cada tipo de evento aparece.
import { IconDumbbell, IconHeartbeat, IconCheckin, IconWallet, IconReport, IconVideo, IconCamera, IconCalendar, IconCheck } from "../icons";

const pad = (n) => String(n).padStart(2, "0");
export const isoDe = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const deIso = (iso) => new Date(`${iso}T12:00:00`);
export const hojeLocal = () => isoDe(new Date());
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
export const diaSemanaLongo = (iso) => deIso(iso).toLocaleDateString("pt-BR", { weekday: "long" });
export const diaCompleto = (iso) => deIso(iso).toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });
export const horaDe = (quando) => new Date(quando).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
export const DIAS_CURTOS = ["D", "S", "T", "Q", "Q", "S", "S"];

// Cada tipo: rótulo, cor do ponto e ícone. `semHora`: o horário do evento não é real (só vale o dia).
export const TIPOS = {
  agendado: { rotulo: "Atendimento", cor: "#7F77DD", icone: IconCalendar },
  treino: { rotulo: "Treino", cor: "#F2B705", icone: IconDumbbell },
  cardio: { rotulo: "Cardio", cor: "#E5484D", icone: IconHeartbeat },
  aula: { rotulo: "Aula ao vivo", cor: "#FF7A45", icone: IconHeartbeat },
  avaliacao: { rotulo: "Avaliação", cor: "#378ADD", icone: IconCheckin, semHora: true },
  pagamento: { rotulo: "Cobrança", cor: "#1D9E75", icone: IconWallet, semHora: true },
  relatorio: { rotulo: "Relatório", cor: "#D4537E", icone: IconReport },
  correcao: { rotulo: "Correção", cor: "#EF9F27", icone: IconVideo },
  recado: { rotulo: "Recado", cor: "#5DCAA5", icone: IconCamera },
  presenca: { rotulo: "Presença", cor: "#639922", icone: IconCheck, semHora: true },
};

// Filtros da tela (um toque): quais tipos cada um deixa passar.
export const FILTROS_AGENDA = [
  { valor: "tudo", rotulo: "Tudo", tipos: null },
  { valor: "atendimentos", rotulo: "Atendimentos", tipos: ["agendado", "presenca"] },
  { valor: "treinos", rotulo: "Treinos", tipos: ["treino", "cardio", "aula"] },
  { valor: "cobrancas", rotulo: "Cobranças", tipos: ["pagamento"] },
  { valor: "avaliacoes", rotulo: "Avaliações", tipos: ["avaliacao", "relatorio"] },
];
