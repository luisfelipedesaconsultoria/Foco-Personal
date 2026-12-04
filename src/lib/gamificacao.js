// Nível, XP e meta semanal. Tudo é calculado dos números reais do aluno (treinos
// feitos e sequência de semanas); nada fica guardado, então nunca "desincroniza".

export const NIVEIS = ["Iniciante", "Constante", "Focado", "Imparável", "Elite", "Lenda"];

// XP: 100 por dia de treino, 50 por semana da sequência atual, mais o XP do cardio e das aulas ao vivo.
export function calcularXP(resumo) {
  if (!resumo) return 0;
  return (resumo.totalSessoes || resumo.totalSessoes120d || 0) * 100 + (resumo.semanasSeguidas || 0) * 50 + (resumo.cardioXp || 0);
}

// ---- Cardio e aulas ao vivo (mesmas contas do servidor, functions/lib/aulas.js) ----
// Pontos de esforço = minutos em cada zona x o número da zona. XP da sessão = pontos
// + 20 de presença numa aula de 5 min ou mais + 15 se ficou 5 min ou mais nas zonas 4 e 5.
export const PRESENCA_XP = 20;
export const INTENSA_XP = 15;

export const pontosDeZonas = (zonasSeg) => (zonasSeg || []).reduce((t, s, i) => t + ((s || 0) / 60) * (i + 1), 0);

export function xpAoVivo({ zonasSeg, elapsedSec = 0, naAula = false }) {
  const pontos = Math.round(pontosDeZonas(zonasSeg));
  const presenca = naAula && elapsedSec >= 300 ? PRESENCA_XP : 0;
  const intensa = zonasSeg && (zonasSeg[3] || 0) + (zonasSeg[4] || 0) >= 300 ? INTENSA_XP : 0;
  return { pontos, presenca, intensa, xp: pontos + presenca + intensa };
}

// Energia da turma: marcos coletivos na soma dos pontos de todos os alunos da aula.
export const MARCOS_TURMA = [
  { pts: 100, nome: "Aquecida" },
  { pts: 300, nome: "Pegando fogo" },
  { pts: 600, nome: "Em chamas" },
  { pts: 1000, nome: "Lendária" },
];
export function marcoDaTurma(pontos) {
  const conquistados = MARCOS_TURMA.filter((m) => pontos >= m.pts);
  const atual = conquistados[conquistados.length - 1] || null;
  const proximo = MARCOS_TURMA.find((m) => pontos < m.pts) || null;
  const base = atual ? atual.pts : 0;
  return { atual, proximo, pct: proximo ? ((pontos - base) / (proximo.pts - base)) * 100 : 100 };
}

// Medalhas do pódio (cores do ouro, prata e bronze).
export const MEDALHAS = { 1: "#FFD23F", 2: "#C9D1D9", 3: "#D8935A" };
export const ordinal = (n) => `${n}º`;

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
