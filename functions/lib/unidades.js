// Unidade de cada exercício: repetições, segundos, minutos ou metros.
// Vem do sufixo do nome ("Prancha abdominal (segundos)") e, para o que se faz parado por um tempo (alongamentos,
// postura da criança, agachamento isométrico), do próprio nome: o aluno vê "30 s" no lugar de "30 repetições".
// Esta lista precisa ser a mesma de src/lib/metodos.js (um teste confere).

const semAcento = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

const TEMPO_PELO_NOME = /^(alongamento(?! mundial)|postura da crianca|cobra \(|cachorro olhando|ponte de coluna|agachamento isometrico|agachamento profundo \(mobilidade\))/;

function unidadeDoNome(nome) {
  const n = String(nome || '').toLowerCase();
  if (/\(.*minutos?.*\)/.test(n)) return 'min';
  if (/\(.*segundos?.*\)/.test(n) || TEMPO_PELO_NOME.test(semAcento(n))) return 'seg';
  if (/\(.*metros?.*\)/.test(n)) return 'm';
  return null;
}

// Exercício medido em tempo ou distância: não entra na prescrição de repetições.
const emTempoOuDistancia = (nome) => unidadeDoNome(nome) !== null;

module.exports = { unidadeDoNome, emTempoOuDistancia, TEMPO_PELO_NOME };
