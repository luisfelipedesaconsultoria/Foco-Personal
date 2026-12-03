// Nível, XP e meta semanal. Tudo é calculado dos números reais do aluno (treinos
// feitos e sequência de semanas); nada fica guardado, então nunca "desincroniza".

export const NIVEIS = ["Iniciante", "Constante", "Focado", "Imparável", "Elite", "Lenda"];

// XP: 100 por dia de treino, 50 por semana da sequência atual.
export function calcularXP(resumo) {
  if (!resumo) return 0;
  return (resumo.totalSessoes || resumo.totalSessoes120d || 0) * 100 + (resumo.semanasSeguidas || 0) * 50;
}

// Nível n começa em 120·(n-1)² XP: os primeiros níveis vêm rápido e depois ficam mais difíceis.
export function nivelDoXP(xp) {
  const n = 1 + Math.floor(Math.sqrt(Math.max(0, xp) / 120));
  const base = 120 * (n - 1) ** 2;
  const proximo = 120 * n ** 2;
  return {
    numero: n,
    nome: NIVEIS[Math.min(n - 1, NIVEIS.length - 1)],
    xp,
    faltam: proximo - xp,
    pct: ((xp - base) / (proximo - base)) * 100,
  };
}

// Dias da semana (segunda a domingo) com marca de "treinou" a partir da lista de datas AAAA-MM-DD.
export function diasDaSemana(datasTreinadas = [], hoje = new Date()) {
  const rotulos = ["S", "T", "Q", "Q", "S", "S", "D"];
  const dow = (hoje.getDay() + 6) % 7; // segunda = 0
  const segunda = new Date(hoje);
  segunda.setDate(hoje.getDate() - dow);
  const fmt = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  return rotulos.map((rotulo, i) => {
    const d = new Date(segunda);
    d.setDate(segunda.getDate() + i);
    return { rotulo, treinou: datasTreinadas.includes(fmt(d)), hoje: i === dow, futuro: i > dow };
  });
}
