// Contas do cardio: zonas de FC, esforço da sessão e minutos ativos da semana.
//   Zonas (% da FC máxima): Z1 50-60, Z2 60-70, Z3 70-80, Z4 80-90, Z5 90+. Abaixo de 50% não conta.
//   Esforço (pontos): minutos em cada zona x o número da zona (TRIMP de Edwards).
//   Minutos ativos (o que enche a meta da semana, padrão 150, referência da OMS): cada minuto de Z1 a Z3 conta 1 e de Z4 e Z5 conta 2.
//   Só o tempo abaixo de 50% da FC máxima (parado, aquecendo) não conta. Sessão sem zonas (sem bracelete ou lançada à mão)
//   não tem como separar a intensidade: conta o tempo todo, para o cardio feito nunca valer zero.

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

// As zonas somam o tempo da sessão: quem manda zonas maiores que a duração está inflando o esforço (e o XP). Folga de 1 min para arredondamento.
const zonasCabemNaDuracao = (zonasSeg, duracaoSeg) => !Array.isArray(zonasSeg) || duracaoSeg == null || zonasSeg.reduce((t, s) => t + s, 0) <= duracaoSeg + 60;

const esforco = (zonasSeg) => Math.round(zonasSeg.reduce((t, seg, i) => t + (seg / 60) * (i + 1), 0));
// Segundos que valem para a meta: `zonasSeg` (ou null) e a duração total da sessão em segundos.
const segundosAtivos = (zonasSeg, duracaoSeg) => {
  if (Array.isArray(zonasSeg)) return zonasSeg[0] + zonasSeg[1] + zonasSeg[2] + 2 * (zonasSeg[3] + zonasSeg[4]);
  return Math.max(0, Number(duracaoSeg) || 0);
};
const minutosAtivos = (zonasSeg, duracaoSeg) => Math.round(segundosAtivos(zonasSeg, duracaoSeg) / 60);

// Série de BPM: até 360 pontos, cada um entre 30 e 250.
function limparSerie(bruta) {
  if (!Array.isArray(bruta) || bruta.length > 360) return null;
  const s = bruta.map((v) => Math.round(Number(v)));
  return s.every((n) => Number.isFinite(n) && n >= 30 && n <= 250) ? s : null;
}

module.exports = { CARDIO_MIN_SEG, diasComCardio, ehCardioExtra, META_SEMANAL_MIN, limparZonas, limparSerie, zonasCabemNaDuracao, esforco, segundosAtivos, minutosAtivos };
