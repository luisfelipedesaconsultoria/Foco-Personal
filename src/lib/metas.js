// Metas do cardio (gamificação): mesmas contas do servidor (functions/lib/metas.js).
// Escolhidas antes de começar a aula ou o treino; bater a meta rende META_XP de bônus na sessão.

export const META_XP = 25;
export const TIPOS_META = {
  calorias: { rotulo: "Calorias", unidade: "kcal", opcoes: [150, 250, 400, 600] },
  pontos: { rotulo: "Esforço", unidade: "pts", opcoes: [40, 80, 120, 200] },
  intensa: { rotulo: "Zona intensa", unidade: "min", opcoes: [5, 10, 15, 20] },
};

// "250 kcal", "80 pts de esforço", "10 min em zona intensa"
export function rotuloMeta(meta) {
  if (!meta || !TIPOS_META[meta.tipo]) return "";
  if (meta.tipo === "calorias") return `${meta.alvo} kcal`;
  if (meta.tipo === "pontos") return `${meta.alvo} pts de esforço`;
  return `${meta.alvo} min em zona intensa`;
}

const minutos = (seg) => Math.round((seg / 60) * 10) / 10;

export function valorDaMeta(meta, { calorias = 0, zonasSeg } = {}) {
  if (meta.tipo === "calorias") return Number(calorias) || 0;
  const z = Array.isArray(zonasSeg) && zonasSeg.length === 5 ? zonasSeg.map((v) => Number(v) || 0) : null;
  if (!z) return 0;
  if (meta.tipo === "pontos") return Math.round(z.reduce((t, s, i) => t + (s / 60) * (i + 1), 0));
  return minutos(z[3] + z[4]);
}

// { tipo, alvo, valor, pct (0 a 100), atingida } ou null sem meta
export function avaliarMeta(meta, medido) {
  if (!meta || !TIPOS_META[meta.tipo]) return null;
  const valor = valorDaMeta(meta, medido);
  return { tipo: meta.tipo, alvo: meta.alvo, valor, pct: Math.min(100, Math.round((valor / meta.alvo) * 100)), atingida: valor >= meta.alvo };
}
