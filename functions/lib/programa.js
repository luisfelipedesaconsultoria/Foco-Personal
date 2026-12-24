// Programas de treino: vários dias (A/B/C...) com exercícios editáveis.
// Usado por treinos-templates (modelos) e treinos-atribuidos (treino do aluno).

const { metodoValido } = require('./metodos');

const MAX_DIAS = 7;
const MAX_EXERCICIOS = 40;
const MAX_SERIES = 12;

function numeroOuNulo(v, max) {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  if (!Number.isFinite(n) || n < 0 || n > max) return null;
  return n;
}

// O link de vídeo é aberto por alunos: só aceita http(s) (nada de javascript:).
function linkSeguro(v) {
  if (!v) return null;
  const s = String(v).trim().slice(0, 300);
  return /^https?:\/\/[^\s<>"']+$/i.test(s) ? s : null;
}

function sanitizarLinha(e) {
  const nome = String((e && e.nome) || '').trim().slice(0, 120);
  if (!nome) return null;
  const series = (Array.isArray(e.series) ? e.series : [])
    .slice(0, MAX_SERIES)
    .map((s) => ({ reps: numeroOuNulo(s && s.reps, 5000) ?? 10, carga: numeroOuNulo(s && s.carga, 999), feita: false }));
  const descanso = numeroOuNulo(e.descanso, 600);
  return {
    exercicioId: e.exercicioId ? String(e.exercicioId).slice(0, 60) : undefined,
    nome,
    videoUrl: linkSeguro(e.videoUrl) || undefined,
    obs: e.obs ? String(e.obs).trim().slice(0, 400) || undefined : undefined,
    descanso: descanso || undefined,
    metodo: metodoValido(e.metodo) && e.metodo !== 'normal' ? e.metodo : undefined,
    // Método colocado pelo sistema ao montar a periodização (marcado para ser refeito sem duplicar).
    metodoAuto: e.metodoAuto === true && metodoValido(e.metodo) && e.metodo !== 'normal' ? true : undefined,
    // Método que o sistema tirou da semana leve (o aluno vê o aviso).
    metodoPausado: metodoValido(e.metodoPausado) && e.metodoPausado !== 'normal' ? e.metodoPausado : undefined,
    // Linhas que o sistema acrescentou (mobilidade, alongamento, cardio): ficam marcadas para serem refeitas sem duplicar.
    tipoComplemento: ['mobilidade', 'alongamento', 'cardio'].includes(e.tipoComplemento) ? e.tipoComplemento : undefined,
    fase: e.fase === 'pre' || e.fase === 'pos' ? e.fase : undefined,
    series: series.length ? series : [{ reps: 10, carga: null, feita: false }],
  };
}

function sanitizarExercicios(lista) {
  if (!Array.isArray(lista)) return [];
  return lista.slice(0, MAX_EXERCICIOS).map(sanitizarLinha).filter(Boolean);
}

// dias: [{ nome, exercicios: [...] }] -> dias limpos com id estável ("d0", "d1"...).
function sanitizarDias(dias) {
  if (!Array.isArray(dias)) return [];
  return dias
    .slice(0, MAX_DIAS)
    .map((d) => ({ nome: String((d && d.nome) || '').trim().slice(0, 80), exercicios: sanitizarExercicios(d && d.exercicios) }))
    .filter((d) => d.exercicios.length)
    // O id vem depois do filtro: dias vazios não deixam buraco na numeração.
    .map((d, i) => ({ id: `d${i}`, nome: d.nome || `Treino ${String.fromCharCode(65 + i)}`, exercicios: d.exercicios }));
}

// O treino em andamento: o dia escolhido, com tudo por fazer.
function treinoDoDia(dia, indice) {
  return {
    title: dia.nome,
    diaIndex: indice,
    exercicios: dia.exercicios.map((e, i) => ({
      ...e,
      id: `${dia.id}-${i}`,
      concluido: false,
      atual: i === 0,
      series: (e.series || []).map((s) => ({ reps: s.reps, carga: s.carga ?? null, feita: false })),
    })),
  };
}

// Semana atual do programa, contada desde a atribuição (limitada ao total).
// Sem data válida (ou no futuro) é a semana 1: nunca NaN.
function semanaAtual(t) {
  const total = t.semanas_totais || null;
  const inicio = t.created_at ? new Date(t.created_at).getTime() : NaN; // new Date(null) seria 1970: não serve
  const desde = Math.floor((Date.now() - inicio) / (7 * 24 * 3600 * 1000)) + 1;
  const n = Number.isFinite(desde) ? Math.max(1, desde) : 1;
  return total ? Math.min(total, n) : n;
}

// Par que o aluno e o personal veem ("Semana 3/8"): ou os dois números válidos, ou nenhum. Nunca semanasTotais sem semanaNumero
// (a tela escreveria "Semana null/8" ou "NaN").
function semanaExibida(numero, total) {
  const t = Math.floor(Number(total));
  if (!Number.isFinite(t) || t < 1) return { semanaNumero: Number.isFinite(Number(numero)) && Number(numero) >= 1 ? Math.floor(Number(numero)) : null, semanasTotais: null };
  const n = Math.floor(Number(numero));
  return { semanaNumero: Number.isFinite(n) ? Math.min(Math.max(1, n), t) : 1, semanasTotais: t };
}

module.exports = { sanitizarLinha, sanitizarExercicios, sanitizarDias, treinoDoDia, semanaAtual, semanaExibida, linkSeguro, MAX_DIAS };
