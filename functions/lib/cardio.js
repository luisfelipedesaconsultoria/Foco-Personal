// Contas do cardio: zonas de FC, esforço da sessão e minutos ativos da semana.
//   Zonas (% da FC máxima): Z1 50-60, Z2 60-70, Z3 70-80, Z4 80-90, Z5 90+. Abaixo de 50% não conta.
//   Esforço (pontos): minutos em cada zona x o número da zona (TRIMP de Edwards).
//   Minutos ativos: Z2 e Z3 contam 1, Z4 e Z5 contam 2 (meta padrão: 150 por semana, referência da OMS).

const META_SEMANAL_MIN = 150;
// Cardio que vale como "dia ativo" (dias seguidos) e que avisa o personal: a partir de 10 minutos medidos.
const CARDIO_MIN_SEG = 600;

// Dias (AAAA-MM-DD, pelo diaFn) em que o aluno fez cardio de verdade. `linhas`: foco_hr_sessions com created_at e duracao_seg.
function diasComCardio(linhas, diaFn) {
  const dias = new Set();
  for (const c of linhas || []) if ((c.duracao_seg || 0) >= CARDIO_MIN_SEG) dias.add(diaFn(c.created_at));
  return dias;
}

// Cardio extra = feito por conta do aluno: fora de aula e fora de um treino de musculação.
const ehCardioExtra = (s) => !s.aula_id && !s.treino_sessao_id;

// zonasSeg: [z1, z2, z3, z4, z5] em segundos.
function limparZonas(brutas) {
  if (!Array.isArray(brutas) || brutas.length !== 5) return null;
  const z = brutas.map((v) => Math.round(Number(v)));
  return z.every((n) => Number.isFinite(n) && n >= 0 && n <= 86400) ? z : null;
}

const esforco = (zonasSeg) => Math.round(zonasSeg.reduce((t, seg, i) => t + (seg / 60) * (i + 1), 0));
const minutosAtivos = (zonasSeg) => Math.round((zonasSeg[1] + zonasSeg[2] + 2 * (zonasSeg[3] + zonasSeg[4])) / 60);

// Série de BPM: até 360 pontos, cada um entre 30 e 250.
function limparSerie(bruta) {
  if (!Array.isArray(bruta) || bruta.length > 360) return null;
  const s = bruta.map((v) => Math.round(Number(v)));
  return s.every((n) => Number.isFinite(n) && n >= 30 && n <= 250) ? s : null;
}

module.exports = { CARDIO_MIN_SEG, diasComCardio, ehCardioExtra, META_SEMANAL_MIN, limparZonas, limparSerie, esforco, minutosAtivos };
