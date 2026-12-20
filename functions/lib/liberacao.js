// Liberação das semanas de um plano (musculação e corrida): quem abre a próxima semana.
//   sistema  a semana avança sozinha (como a periodização sempre fez).
//   personal a próxima semana só abre quando o personal libera (um toque).
//   travas   avança sozinha, mas segura e avisa o personal em semana de pico ou de prova (só abre quando ele libera),
//            quando o último treino teve dor relatada e quando os dois últimos foram "muito pesados" (esforço 9 ou 10).
// Contas puras: quem chama diz em que semana o aluno estaria (`natural`, base 0) e o que aconteceu nos últimos treinos (`segurar`).
// O que o personal liberou (`liberadas`, números de semana de base 1) vale mais que qualquer trava.

const MODOS = ['sistema', 'personal', 'travas'];
const ROTULO_MOTIVO = {
  personal: 'Aguardando o seu personal liberar a próxima semana.',
  pico: 'A próxima semana é de pico: o seu personal confere antes de liberar.',
  prova: 'A semana da prova: o seu personal confere antes de liberar.',
  dor: 'Você relatou dor no último treino: o seu personal vê antes de liberar a próxima semana.',
  pesado: 'Os dois últimos treinos foram muito pesados: o seu personal vê antes de liberar a próxima semana.',
};

const numeros = (v) => [...new Set((Array.isArray(v) ? v : []).map(Number).filter((n) => Number.isInteger(n) && n >= 2 && n <= 60))].sort((a, b) => a - b);

// Lê { modo, liberadas } que veio do corpo ou do banco; o que não vale volta ao anterior (ou ao padrão `sistema`).
function lerLiberacao(bruto, anterior = null) {
  const base = anterior && typeof anterior === 'object' ? anterior : null;
  if (!bruto || typeof bruto !== 'object') return base;
  const modo = MODOS.includes(bruto.modo) ? bruto.modo : (base && base.modo) || 'sistema';
  const liberadas = bruto.liberadas === undefined ? (base && base.liberadas) || [] : numeros(bruto.liberadas);
  return { modo, liberadas };
}

// Semana de pico que abre um trecho de picos, ou semana da prova: as que o personal confere antes de abrir.
const exigeConferencia = (tipos, i) => i > 0 && ((tipos[i] === 'pico' && tipos[i - 1] !== 'pico') || tipos[i] === 'prova');

// `natural`: índice (base 0) em que o aluno estaria sem trava. `tipos`: o tipo de cada semana do plano.
// `segurar`: { indice, motivo } se o último treino pede atenção (indice = semana do treino), ou null.
function aplicarLiberacao({ modo, natural, tipos, liberadas = [], segurar = null }) {
  const livre = { indice: natural, aguardando: false, motivo: null, proxima: null };
  if (!MODOS.includes(modo) || modo === 'sistema') return livre;
  const lib = new Set(numeros(liberadas));
  const maiorLiberada = lib.size ? Math.max(...lib) : 1;
  let teto = natural;
  let motivo = null;
  if (modo === 'personal') {
    let k = 1;
    while (k < tipos.length && lib.has(k + 1)) k += 1;
    if (k - 1 < teto) {
      teto = k - 1;
      motivo = 'personal';
    }
  } else {
    const bloqueada = tipos.findIndex((_, i) => exigeConferencia(tipos, i) && !lib.has(i + 1));
    if (bloqueada >= 0 && bloqueada - 1 < teto) {
      teto = bloqueada - 1;
      motivo = tipos[bloqueada] === 'prova' ? 'prova' : 'pico';
    }
    if (segurar) {
      const cap = Math.max(segurar.indice, maiorLiberada - 1);
      if (cap < teto) {
        teto = cap;
        motivo = segurar.motivo;
      }
    }
  }
  const aguardando = teto < natural;
  return aguardando ? { indice: teto, aguardando: true, motivo, proxima: teto + 2 } : livre;
}

// A semana `n` (base 1) pode ser liberada agora? É a seguinte à última aberta, dentro do plano.
const semanaLiberavel = (n, total) => Number.isInteger(n) && n >= 2 && n <= total;

module.exports = { MODOS, ROTULO_MOTIVO, lerLiberacao, aplicarLiberacao, semanaLiberavel, exigeConferencia };
