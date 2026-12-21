// Textos e formatos do plano de corrida (as contas ficam no servidor, em functions/lib/corrida-plano.js).
import { ritmoTexto } from "./zonasCorrida";

export const DIAS_CURTOS = ["", "seg", "ter", "qua", "qui", "sex", "sáb", "dom"];
export const DIAS_LONGOS = ["", "segunda", "terça", "quarta", "quinta", "sexta", "sábado", "domingo"];

export const PAPEL = { aquecimento: "Aquecimento", principal: "Principal", volta: "Volta à calma", estimulo: "Estímulos", ritmo: "No ritmo de prova", teste: "Teste", prova: "Prova", caminhada_corrida: "Corrida e caminhada" };
export const TIPO_SESSAO = { leve: "Leve", recuperacao: "Recuperação", longao: "Longão", limiar: "Tempo run", cruise: "Limiar intervalado", progressivo: "Progressivo", piramide: "Pirâmide", intervalado: "Intervalado", repeticao: "Tiros curtos", fartlek: "Fartlek", subidas: "Subidas", ladeira: "Ladeira", ritmo: "Ritmo de prova", moderado: "Moderado", caminhada_corrida: "Corrida e caminhada", teste: "Teste", ativacao: "Ativação", shakeout: "Soltura", prova: "Prova" };
export const PROVAS_BOTOES = [["5k", "5 km"], ["10k", "10 km"], ["15k", "15 km"], ["21k", "21 km"], ["30k", "30 km"], ["42k", "42 km"], ["55k", "55 km"], ["ultra", "Ultra"]];
export const NIVEIS = [["iniciante", "Iniciante"], ["intermediario", "Intermediário"], ["avancado", "Avançado"]];
// Como o aluno entra no plano (o sistema lê a anamnese e o teste; o personal troca com um toque).
export const ENTRADAS = [["regular", "Já corre"], ["zero", "Do zero"], ["retorno", "Volta de lesão"]];
export const AMBICOES = [["conservador", "Conservador"], ["ideal", "Ideal"], ["ousado", "Ousado"]];
// As etapas da corrida e caminhada: [minutos correndo, minutos caminhando]. Mesma escada de functions/lib/corrida-plano.js.
export const ETAPAS_CAMINHADA = [[1, 2], [1, 1], [2, 1], [3, 1], [4, 1], [5, 1], [8, 1], [10, 1]];
export const MODOS = [["sistema", "O sistema libera", "A semana avança sozinha, pelo calendário."], ["travas", "Travas inteligentes", "Avança sozinha, mas pico, prova, dor e treino pesado esperam o seu OK."], ["personal", "Eu libero", "Cada semana nova só abre quando você libera."]];
export const AJUSTES = [["aprovar", "Eu aprovo", "O plano sugere o reajuste e você decide."], ["automatico", "Automático", "O plano se ajusta e você é avisado."]];

export const km = (n) => (n == null ? "" : `${String(Math.round(Number(n) * 10) / 10).replace(".", ",")} km`);
export const minTexto = (m) => {
  const t = Math.round(Number(m) || 0);
  return t >= 60 ? `${Math.floor(t / 60)} h ${String(t % 60).padStart(2, "0")}` : `${t} min`;
};
export const duracaoSeg = (s) => {
  const t = Math.round(Number(s) || 0);
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}` : `${m}:${String(t % 60).padStart(2, "0")}`;
};
// "2026-12-23" -> "23/12"
export const dataCurta = (iso) => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}` : "");
// Dia da semana (1 = segunda) de uma data ISO.
export const diaDaSemana = (iso) => ((new Date(`${iso}T12:00:00Z`).getUTCDay() + 6) % 7) + 1;

// "5 × 1.000 m · pausa de 2:30 em trote", "20 min", "8 km", "correr 3 min, caminhar 1 min (30 min)".
function pausaTexto(p) {
  if (!p) return "";
  const t = p.min != null ? (p.min % 1 ? `${Math.floor(p.min)}:${String(Math.round((p.min % 1) * 60)).padStart(2, "0")}` : `${p.min} min`) : `${p.seg} s`;
  return ` · pausa de ${t}${p.tipo ? ` em ${p.tipo}` : ""}`;
}
export function quantoDoBloco(b) {
  if (b.papel === "caminhada_corrida") return `correr ${b.correr} min, caminhar ${b.caminhar} min (${b.totalMin} min)`;
  if (b.reps) {
    const um = b.metros ? `${Number(b.metros).toLocaleString("pt-BR")} m` : b.min != null ? `${b.min} min` : `${b.seg} s`;
    return `${b.reps} × ${um}${pausaTexto(b.pausa)}`;
  }
  if (b.km != null) return km(b.km);
  if (b.min != null) return `${b.min} min`;
  return "";
}

// Quanto tempo o plano pede em cada zona, em minutos: [Z1..Z5] -> texto curto para o rótulo do gráfico.
export const zonasTexto = (z) => (Array.isArray(z) ? z.map((m, i) => `Z${i + 1} ${Math.round(m)} min`).join(", ") : "");

export { ritmoTexto };
