// Chaves dos métodos de treino aceitos nos programas (a explicação de cada um fica em src/lib/metodos.js).
// Um teste confere que esta lista é igual à do app.

const CHAVES_METODO = [
  'normal', 'dropset', 'restpause', 'biset', 'superset', 'triset', 'piramide', 'piramideinv', 'cluster', 'preexaustao', 'picocontracao',
  'negativa', 'tempo', 'unilateral', 'falha', 'parciais', 'isometria', 'explosivo', 'circuito', 'emom', 'amrap', 'tabata', 'intervalado', 'continuo', 'tiro',
  'giantset', 'myoreps', 'dropmecanico', 'umemeia', 'parcialalongado', 'pausada', 'gvt', 'fst7',
];

const metodoValido = (v) => (typeof v === 'string' && CHAVES_METODO.includes(v) ? v : null);

module.exports = { CHAVES_METODO, metodoValido };
