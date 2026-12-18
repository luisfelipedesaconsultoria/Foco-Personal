// Chaves dos métodos de treino aceitos nos programas (a explicação de cada um fica em src/lib/metodos.js).
// Um teste confere que esta lista é igual à do app.

const CHAVES_METODO = [
  'normal', 'dropset', 'restpause', 'biset', 'superset', 'triset', 'piramide', 'piramideinv', 'cluster', 'preexaustao', 'picocontracao',
  'negativa', 'tempo', 'unilateral', 'falha', 'parciais', 'isometria', 'explosivo', 'circuito', 'emom', 'amrap', 'tabata', 'intervalado', 'continuo', 'tiro',
  'giantset', 'myoreps', 'dropmecanico', 'umemeia', 'parcialalongado', 'pausada', 'gvt', 'fst7',
  // Estímulos por modalidade (corrida, ciclismo, natação, lutas, futebol e funcional).
  'rodagem', 'regenerativo', 'longao', 'progressivo', 'limiar', 'fartlek', 'subidas', 'vo2', 'strides', 'ritmoprova', 'repeticoes', 'escada',
  'cadencia', 'forcabike', 'serienado', 'rounds', 'sprintsrep', 'pliometria', 'agilidade', 'rft', 'escadareps',
];

const metodoValido = (v) => (typeof v === 'string' && CHAVES_METODO.includes(v) ? v : null);

// ---------- Registro próprio de cada método (series[i].extras e treino_registros.extras) ----------
// O que a tela do aluno pede além de repetições e carga: drops, mini-séries, blocos, fases do 21s, outro lado, se foi à falha etc.
// Os ids são os mesmos de CAPTURA em src/lib/metodos.js (um teste confere). Qualquer outra chave é descartada.
const CAMPOS_EXTRA = {
  drop1_carga: 'kg', drop2_carga: 'kg', lado2_carga: 'kg',
  drop1_reps: 'reps', drop2_reps: 'reps', mec_reps: 'reps', parciais_reps: 'reps', lado2_reps: 'reps',
  mini1_reps: 'reps', mini2_reps: 'reps', mini3_reps: 'reps', mini4_reps: 'reps',
  bloco1_reps: 'reps', bloco2_reps: 'reps', bloco3_reps: 'reps', bloco4_reps: 'reps',
  fase_baixo: 'reps', fase_cima: 'reps', fase_completas: 'reps',
  falha: 'sim', cumpriu: 'sim',
};

// Devolve só os campos conhecidos e válidos (carga 0 a 999, repetições 0 a 5000, sim/não), ou null se não sobrar nada.
function sanitizarExtras(entrada) {
  if (!entrada || typeof entrada !== 'object' || Array.isArray(entrada)) return null;
  const saida = {};
  for (const [id, tipo] of Object.entries(CAMPOS_EXTRA)) {
    const v = entrada[id];
    if (v === undefined || v === null || v === '') continue;
    if (tipo === 'sim') {
      if (typeof v === 'boolean') saida[id] = v;
    } else {
      const n = Number(v);
      if (!Number.isFinite(n) || n < 0) continue;
      if (tipo === 'kg' && n <= 999) saida[id] = Math.round(n * 100) / 100;
      if (tipo === 'reps' && n <= 5000) saida[id] = Math.round(n);
    }
  }
  return Object.keys(saida).length ? saida : null;
}

// Volume (kg) que o método acrescenta à série: drops, mini-séries, variação mais fácil e o outro lado. Cluster e 21s já estão nas repetições.
function volumeDosExtras(extras, carga) {
  if (!extras || typeof extras !== 'object') return 0;
  const c = Number(carga) || 0;
  const n = (v) => Number(v) || 0;
  let t = 0;
  for (const i of [1, 2]) t += n(extras[`drop${i}_carga`]) * n(extras[`drop${i}_reps`]);
  for (const i of [1, 2, 3, 4]) t += n(extras[`mini${i}_reps`]) * c;
  t += n(extras.mec_reps) * c;
  t += n(extras.lado2_reps) * (extras.lado2_carga != null ? n(extras.lado2_carga) : c);
  return t;
}

module.exports = { CHAVES_METODO, metodoValido, CAMPOS_EXTRA, sanitizarExtras, volumeDosExtras };
