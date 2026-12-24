export function formatDuration(sec) {
  const s = Math.max(0, Math.round(sec || 0));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, "0")}`;
}

// Valor em centavos -> "R$ 1.234,56". Sem valor devolve "—".
export function formatBRL(centavos) {
  if (centavos == null || centavos === "") return "—";
  return (Number(centavos) / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

// Dias que faltam até uma data (negativo = já passou). null se não há data.
export function diasAte(iso) {
  if (!iso) return null;
  return Math.ceil((new Date(iso).getTime() - Date.now()) / 86400000);
}

// Monta o link do WhatsApp (wa.me) a partir de um telefone brasileiro em
// qualquer formato. Sem telefone válido abre o WhatsApp sem destinatário
// (o treinador escolhe o contato). Só dígitos entram na URL.
export function whatsappUrl(telefone, texto) {
  let digitos = String(telefone || "").replace(/\D/g, "");
  if (digitos.startsWith("00")) digitos = digitos.slice(2);
  if (digitos.length === 10 || digitos.length === 11) digitos = `55${digitos}`;
  const valido = digitos.length >= 12 && digitos.length <= 13 && digitos.startsWith("55");
  return `https://wa.me/${valido ? digitos : ""}?text=${encodeURIComponent(texto)}`;
}

// "2026-12-05" (data sem hora) -> "05/12/2026". Fixa o meio-dia para o fuso
// horário não empurrar a data para o dia anterior (new Date("2026-12-05")
// vale meia-noite UTC, que no Brasil ainda é dia 4).
export function formatDateBR(isoDate) {
  if (!isoDate) return "—";
  return new Date(`${String(isoDate).slice(0, 10)}T12:00:00`).toLocaleDateString("pt-BR");
}

// Data de hoje no fuso do aparelho (nunca UTC: depois das 21h o UTC já é amanhã), no formato do <input type="date">: "2026-12-05".
// É o único jeito de dizer "hoje" no front; somarDias desloca para trás ou para frente.
export function hojeLocal(somarDias = 0) {
  const d = new Date();
  d.setDate(d.getDate() + somarDias);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

// Dias da semana abreviados, domingo = 0 (o getDay() do JavaScript). Três letras: "S, T, Q, Q, S, S" não diz qual é qual.
export const DIAS_ABREV = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
// Mesma lista começando na segunda, para gráficos de semana.
export const DIAS_ABREV_SEG = [...DIAS_ABREV.slice(1), DIAS_ABREV[0]];

// Plural do português: plural(1, "treino", "treinos") -> "1 treino". Único no app (nada de cópia local).
export const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
// O verbo concorda com o número: "Falta 1 treino", "Faltam 2 treinos". `verboFaltar` quando o número vai em negrito ou noutro elemento.
export const verboFaltar = (n) => (n === 1 ? "Falta" : "Faltam");
export const faltaTexto = (n, um, varios) => `${verboFaltar(n)} ${plural(n, um, varios)}`;

// Valor digitado em reais -> centavos. Aceita "149,90", "149.90", "1.234,56" e "R$ 1.234,56". Inválido: undefined; vazio: null.
export function reaisParaCentavos(texto) {
  const bruto = String(texto ?? "").replace(/R\$|\s/g, "");
  if (bruto === "") return null;
  if (!/^[\d.,]+$/.test(bruto)) return undefined;
  let s = bruto;
  const v = s.lastIndexOf(",");
  const p = s.lastIndexOf(".");
  if (v >= 0 && p >= 0) s = v > p ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, "");
  else if (v >= 0) s = s.replace(",", ".");
  else if (p >= 0 && /^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, ""); // "1.234" = mil duzentos e trinta e quatro
  const n = Number(s);
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : undefined;
}

// Centavos -> texto para o campo de valor ("14990" -> "149,90").
export const centavosParaCampo = (centavos) => (centavos == null ? "" : (Number(centavos) / 100).toFixed(2).replace(".", ","));
