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
// A régua acompanha o tamanho da turma: o topo ("Lendária") vale N alunos x pontos por aluno, e os outros marcos são
// frações dele (10%, 30%, 60%). Com 1 ou 2 alunos os marcos vêm perto, sem os 100 pontos fixos de antes; com a sala cheia,
// ficam mais altos. O personal escolhe o nível (leve, normal, desafio) ou digita o total que quiser.
export const NIVEIS_ENERGIA = {
  leve: { rotulo: "Leve", porAluno: 150 },
  normal: { rotulo: "Normal", porAluno: 250 },
  desafio: { rotulo: "Desafio", porAluno: 400 },
};
export const FRACOES_TURMA = [
  { frac: 0.1, nome: "Aquecida" },
  { frac: 0.3, nome: "Pegando fogo" },
  { frac: 0.6, nome: "Em chamas" },
  { frac: 1, nome: "Lendária" },
];
export const ENERGIA_PADRAO = { modo: "auto", nivel: "normal", total: null };
export const ENERGIA_MIN = 20;
export const ENERGIA_MAX = 20000;

// Total de pontos do topo da régua: automático (presentes x nível) ou o número que o personal digitou.
export function totalDaEnergia(presentes, config) {
  const c = { ...ENERGIA_PADRAO, ...(config || {}) };
  if (c.modo === "manual" && Number(c.total) > 0) return Math.min(ENERGIA_MAX, Math.max(ENERGIA_MIN, Math.round(Number(c.total))));
  const n = Math.max(1, Math.round(Number(presentes) || 0));
  return n * (NIVEIS_ENERGIA[c.nivel] || NIVEIS_ENERGIA.normal).porAluno;
}

// Os quatro marcos da turma: [{ pts, nome }], crescentes, o último igual ao total.
export function marcosDaTurma(presentes, config) {
  const total = totalDaEnergia(presentes, config);
  const passo = total >= 100 ? 5 : 1; // marcos "redondos" (25, 75, 150...) quando o total é grande
  let anterior = 0;
  return FRACOES_TURMA.map((f, i) => {
    const bruto = i === FRACOES_TURMA.length - 1 ? total : Math.round((total * f.frac) / passo) * passo;
    const pts = Math.max(anterior + 1, bruto);
    anterior = pts;
    return { pts, nome: f.nome };
  });
}

// Marcos para 4 alunos no nível normal: 100, 300, 600 e 1000 (a régua de antes).
export const MARCOS_TURMA = marcosDaTurma(4);

// Onde a turma está: marco atual (ou null), próximo (ou null), % da régua inteira e % até o próximo marco.
export function marcoDaTurma(pontos, marcos = MARCOS_TURMA) {
  const conquistados = marcos.filter((m) => pontos >= m.pts);
  const atual = conquistados[conquistados.length - 1] || null;
  const proximo = marcos.find((m) => pontos < m.pts) || null;
  const base = atual ? atual.pts : 0;
  const topo = marcos[marcos.length - 1].pts;
  return {
    atual,
    proximo,
    pct: proximo ? ((pontos - base) / (proximo.pts - base)) * 100 : 100,
    pctTotal: Math.min(100, (pontos / topo) * 100),
    total: topo,
    completa: pontos >= topo,
  };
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

// Card de atleta (o card que o aluno posta): seis atributos de 35 a 99, tirados dos números reais de treino.
// A nota geral é a média; o tipo do card (bronze, prata, ouro, lenda) vem do nível. Nada fica guardado.
//   CON constância: semanas seguidas e dias treinados na semana
//   FOR força: volume levantado em 30 dias e exercícios com carga subindo
//   RES resistência: minutos de cardio na semana
//   INT intensidade: esforço médio informado nos treinos (1 a 10)
//   DIS disciplina: treinos concluídos por inteiro nos últimos 30 dias
//   EVO evolução: exercícios com carga subindo e nível
export function montarCartaoAtleta({ aluno, resumo, progressao, sessoes }) {
  const s = resumo?.semana || {};
  const nivel = nivelDoXP(calcularXP(resumo));
  const lim = (v) => Math.max(35, Math.min(99, Math.round(v)));
  const sat = (v, ref) => 1 - Math.exp(-(v || 0) / ref); // 0 a 1, cresce rápido no começo
  const semanas = resumo?.semanasSeguidas || 0;
  const vol30 = progressao?.totais?.volume30Kg ?? (s.volumeKg || 0) * 4;
  const melhorando = progressao?.totais?.melhorando || 0;
  const esforco = sessoes?.resumo?.esforcoMedio;
  const concluidas = sessoes?.resumo?.concluidasPct;
  const stats = [
    { sigla: "CON", valor: lim(38 + semanas * 8 + (s.diasTreinados || 0) * 5) },
    { sigla: "FOR", valor: lim(38 + 58 * sat(vol30, 30000) + melhorando * 2) },
    { sigla: "RES", valor: lim(38 + 60 * sat(s.cardioMinutos, 120)) },
    { sigla: "INT", valor: lim(esforco ? 38 + esforco * 6 : 52) },
    { sigla: "DIS", valor: lim(concluidas != null ? 36 + concluidas * 0.62 : 52) },
    { sigla: "EVO", valor: lim(38 + melhorando * 7 + nivel.numero * 4) },
  ];
  const ovr = lim(stats.reduce((t, x) => t + x.valor, 0) / stats.length);
  const tier = nivel.numero >= 6 ? "lenda" : nivel.numero >= 4 ? "ouro" : nivel.numero >= 2 ? "prata" : "bronze";
  return { nome: aluno?.nome, ovr, tier, tag: String(nivel.nome || "ATL").slice(0, 3).toUpperCase(), nivelNumero: nivel.numero, nivelNome: nivel.nome, xp: nivel.xp, stats, fotos: [aluno?.fotoUrl || null] };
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
