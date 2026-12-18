// Rotina (check-in do dia: energia, sono e humor de 1 a 5, dor). O cálculo vem do servidor (functions/lib/rotina.js);
// aqui ficam só os rótulos, os textos e a montagem dos dias que o gráfico mostra.
import { somarDias } from "./agendaUi";

export const NIVEIS_NOTA = ["Péssimo", "Ruim", "Normal", "Bom", "Ótimo"];
const LETRAS = ["D", "S", "T", "Q", "Q", "S", "S"]; // domingo = 0

// 1 casa decimal em português ("4,3"); sem dado, travessão.
export const formatarNota = (v) => (v == null ? "—" : v.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 }));

const dia = (data, hoje) => ({ data, rotulo: LETRAS[new Date(`${data}T12:00:00`).getDay()], hoje: data === hoje });

// Segunda a domingo da semana de `hoje` (AAAA-MM-DD): o gráfico do Início do aluno.
export function diasDaSemana(hoje) {
  const dow = (new Date(`${hoje}T12:00:00`).getDay() + 6) % 7; // segunda = 0
  const segunda = somarDias(hoje, -dow);
  return Array.from({ length: 7 }, (_, i) => dia(somarDias(segunda, i), hoje));
}

// Os 7 dias que terminam em `hoje`: o gráfico da ficha do personal.
export const ultimosDias = (hoje, n = 7) => Array.from({ length: n }, (_, i) => dia(somarDias(hoje, i - (n - 1)), hoje));

const ROTULO = { energia: "Energia", sono: "Sono", humor: "Humor" };
const BAIXO = { energia: "baixa", sono: "baixo", humor: "baixo" };
const PARA_O_ALUNO = { energia: "sua energia", sono: "seu sono", humor: "seu humor" };
const dias = (n) => `${n} ${n === 1 ? "dia" : "dias"}`;

// Frase de uma leitura do servidor ({ id, metrica, valor, anterior, dias, locais }). `quem`: "aluno" fala com o aluno; "personal" fala dele.
export function textoDaLeitura(l, quem = "personal") {
  const aluno = quem === "aluno";
  const m = l.metrica;
  const local = l.locais?.length ? ` (${l.locais.join(", ")})` : "";
  if (l.id === "dor_repetida") return aluno ? `Você marcou dor em ${dias(l.dias)} nos últimos 7${local}. Conte ao seu personal.` : `Dor marcada em ${dias(l.dias)} dos últimos 7${local}.`;
  if (l.id.endsWith("_baixo")) return aluno ? `${ROTULO[m]} ${BAIXO[m]} nos últimos 7 dias (média ${formatarNota(l.valor)}). Vale conversar com seu personal.` : `${ROTULO[m]} ${BAIXO[m]}: média ${formatarNota(l.valor)} em ${l.dias} check-ins dos últimos 7 dias.`;
  if (l.id.endsWith("_queda")) return aluno ? `Em relação à semana anterior, ${PARA_O_ALUNO[m]} caiu de ${formatarNota(l.anterior)} para ${formatarNota(l.valor)}.` : `${ROTULO[m]} caiu de ${formatarNota(l.anterior)} para ${formatarNota(l.valor)} em relação à semana anterior.`;
  return aluno ? `Boa: ${PARA_O_ALUNO[m]} subiu de ${formatarNota(l.anterior)} para ${formatarNota(l.valor)} em relação à semana anterior.` : `${ROTULO[m]} subiu de ${formatarNota(l.anterior)} para ${formatarNota(l.valor)} em relação à semana anterior.`;
}

// "hoje", "ontem" ou "há 3 dias", entre duas datas AAAA-MM-DD.
export function quandoFoi(data, hoje) {
  const n = Math.max(0, Math.round((Date.parse(`${hoje}T12:00:00Z`) - Date.parse(`${data}T12:00:00Z`)) / 86400000));
  return n === 0 ? "hoje" : n === 1 ? "ontem" : `há ${n} dias`;
}

// Como o aluno chegou "hoje" comparado com a média dele: ajuda o personal a decidir a carga. Só avisa o que estiver bem abaixo.
export function comparadoComAMedia(atual, medias) {
  const avisos = [];
  for (const m of ["energia", "sono", "humor"]) {
    const v = atual?.[m];
    const media = medias?.[m];
    if (v && media != null && media - v >= 1.5) avisos.push(`${ROTULO[m]} ${v}, abaixo da média dele (${formatarNota(media)})`);
  }
  return avisos;
}
