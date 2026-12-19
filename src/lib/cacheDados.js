// Memória curta das LISTAS que o app já leu, só para a tela abrir na hora na segunda visita (sem girar o spinner).
// Não substitui a leitura: toda tela que usa o cache mostra o que tinha e confirma com o servidor logo em seguida
// (mostra o guardado, atualiza ao fundo). Por isso só entra aqui leitura de lista/painel, nunca treino em andamento,
// chat nem formulário que se monta a partir do dado.
//
// Regras que mantêm isso seguro:
//   · cada entrada é do dono (usuário + aluno em atendimento) e do recurso + parâmetros; trocar de conta não vaza dado;
//   · qualquer gravação (apiPost) apaga tudo e muda a "geração": uma leitura que saiu antes da gravação não pode
//     guardar o dado velho depois dela;
//   · o guardado vale 15 minutos; passou disso, a tela mostra o carregando de sempre.
const VALIDADE_MS = 15 * 60 * 1000;
const MAX_ITENS = 60;

let guardados = new Map();
let geracao = 0;

export const geracaoAtual = () => geracao;

export function chaveDe(dono, nome, deps) {
  if (!nome) return null;
  try {
    return `${dono || ""}|${nome}|${JSON.stringify(deps ?? [])}`;
  } catch {
    return null; // parâmetro que não vira texto: não guarda
  }
}

export function ler(chave, agora = Date.now()) {
  if (!chave) return null;
  const e = guardados.get(chave);
  if (!e) return null;
  if (agora - e.em > VALIDADE_MS) {
    guardados.delete(chave);
    return null;
  }
  return e;
}

// `geracaoDoPedido`: a geração de quando a leitura SAIU. Se uma gravação aconteceu no meio, o dado é descartado.
export function guardar(chave, dados, geracaoDoPedido, agora = Date.now()) {
  if (!chave || geracaoDoPedido !== geracao || dados === undefined || dados === null) return false;
  guardados.delete(chave);
  guardados.set(chave, { dados, em: agora });
  if (guardados.size > MAX_ITENS) guardados.delete(guardados.keys().next().value);
  return true;
}

// Gravação, saída da conta: nada do que estava guardado pode mais ser mostrado.
export function invalidar() {
  geracao += 1;
  guardados = new Map();
}

export const tamanho = () => guardados.size;
