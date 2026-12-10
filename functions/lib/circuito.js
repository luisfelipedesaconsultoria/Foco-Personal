// Mobilidade e alongamento em circuito: os exercícios seguidos viram um bloco só (uma volta = um de cada, descanso
// curto só no fim da volta). Vale para os programas prontos e para os complementos que o personal liga na periodização.
// O aluno vê o bloco inteiro de uma vez, no lugar de abrir um exercício de cada vez.

const { unidadeDoNome } = require('./unidades');

const semAcento = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

const DESCANSO_ENTRE_VOLTAS = 15;
// Sem a categoria da biblioteca (exercícios antigos), o nome basta para reconhecer o que é mobilidade ou alongamento.
const PELO_NOME = /^(alongamento|mobilidade|postura da crianca|cobra \(|cachorro olhando|gato-camelo|rotacao toracica|joelhos ao peito|ponte de coluna|passada do aranha|passagem da agulha|agachamento profundo|minhoca|circulos de |deslizamento na parede)/;

// categoriaDe: nome -> categoria da biblioteca (quando se sabe).
function ehMobilidadeOuAlongamento(nome, categoria) {
  const u = unidadeDoNome(nome);
  if (u === 'min' || u === 'm') return false; // sequências em minutos e deslocamentos não entram na volta
  const c = semAcento(categoria);
  if (c === 'mobilidade' || c === 'alongamento') return true;
  if (c && c !== 'mobilidade' && c !== 'alongamento') return false;
  return PELO_NOME.test(semAcento(nome));
}

// Marca como circuito cada sequência de 2 ou mais exercícios de mobilidade/alongamento seguidos.
// Quem já tem método próprio (isometria, tempo...) é respeitado e quebra a sequência.
function circuitoDeMobilidade(exercicios, categoriaDe = () => '') {
  const lista = (exercicios || []).map((e) => ({ ...e }));
  const serve = (e) => !e.metodo && ehMobilidadeOuAlongamento(e.nome, categoriaDe(e.nome) || e.categoria);
  let i = 0;
  while (i < lista.length) {
    if (!serve(lista[i])) {
      i += 1;
      continue;
    }
    let j = i;
    while (j + 1 < lista.length && serve(lista[j + 1])) j += 1;
    if (j > i) {
      for (let k = i; k <= j; k += 1) {
        lista[k].metodo = 'circuito';
        if (!lista[k].descanso) lista[k].descanso = DESCANSO_ENTRE_VOLTAS;
      }
    }
    i = j + 1;
  }
  return lista;
}

module.exports = { circuitoDeMobilidade, ehMobilidadeOuAlongamento, DESCANSO_ENTRE_VOLTAS };
