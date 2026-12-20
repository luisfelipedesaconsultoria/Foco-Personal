// Formatação das zonas de corrida (as contas ficam no servidor, em functions/lib/zonas-corrida.js).
import { HR_ZONES } from "./calorieCalc";

export const corDaZona = (n) => (HR_ZONES[n - 1] || HR_ZONES[0]).color;

// 321 segundos por km -> "5:21".
export function ritmoTexto(segundos) {
  const s = Math.round(Number(segundos));
  if (!Number.isFinite(s) || s <= 0) return "";
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

// "4:41 a 5:21 /km" (Z1: "mais lento que 5:21 /km"; sem VAM: null).
export function faixaDeRitmo(r) {
  if (!r) return null;
  if (r.maisLento === null) return `mais lento que ${ritmoTexto(r.maisRapido)} /km`;
  return `${ritmoTexto(r.maisRapido)} a ${ritmoTexto(r.maisLento)} /km`;
}

// "133 a 152 bpm"
export const faixaDeFc = (f) => (f ? `${f.min} a ${f.max} bpm` : null);

// "Cooper 12 min, 10/12" / "Informada pelo personal"
export function origemDe(x) {
  if (!x) return "";
  const data = x.data ? ` · ${x.data.slice(8, 10)}/${x.data.slice(5, 7)}` : "";
  return `${x.detalhe}${data}`;
}

export const VAM_TEXTO = (kmh) => `${Number(kmh).toFixed(1).replace(".", ",")} km/h`;
