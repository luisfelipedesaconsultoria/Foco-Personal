// Mesa do atendimento presencial: os alunos que o personal está atendendo ao mesmo tempo (até 6), cada um um botão no topo.
// Fica só na aba do navegador (sessionStorage): é o estado de uma sessão de atendimento, não um dado do aluno.
// Cada botão mostra um ponto de estado:
//   novo       cinza     ainda não começou
//   ok         verde     check-in, treino ou testes já registrados
//   treinando  âmbar     treino em andamento ou testes sendo lançados
import { useSyncExternalStore } from "react";

export const MESA_MAX = 6;
const CHAVE_MESA = "foco:mesa";
const CHAVE_STATUS = "foco:mesa:status";

const ler = (chave, vazio) => {
  try {
    const v = JSON.parse(sessionStorage.getItem(chave));
    return v ?? vazio;
  } catch {
    return vazio;
  }
};
const gravar = (chave, valor) => {
  try {
    sessionStorage.setItem(chave, JSON.stringify(valor));
  } catch {
    /* sem armazenamento: a mesa só vale enquanto a tela estiver aberta */
  }
};

let mesa = (() => {
  const v = ler(CHAVE_MESA, []);
  return Array.isArray(v) ? v.filter((x) => typeof x === "string").slice(0, MESA_MAX) : [];
})();
let status = (() => {
  const v = ler(CHAVE_STATUS, {});
  return v && typeof v === "object" && !Array.isArray(v) ? v : {};
})();
// Um valor novo a cada mudança: é o que o useSyncExternalStore compara para redesenhar.
let versao = 0;
const ouvintes = new Set();
const avisar = () => {
  versao += 1;
  ouvintes.forEach((f) => f());
};
const assinar = (f) => {
  ouvintes.add(f);
  return () => ouvintes.delete(f);
};

export const mesaAtual = () => mesa;
export const statusAtual = () => status;

// Troca a mesa inteira (a ordem dada é a ordem dos botões). Sem repetidos, no máximo MESA_MAX.
export function definirMesa(ids) {
  const nova = [...new Set((ids || []).filter(Boolean))].slice(0, MESA_MAX);
  if (nova.length === mesa.length && nova.every((id, i) => id === mesa[i])) return;
  mesa = nova;
  gravar(CHAVE_MESA, mesa);
  avisar();
}

// Garante o aluno na mesa (ao abrir um atendimento). Com a mesa cheia, não entra: o personal tira alguém antes.
export function garantirNaMesa(id) {
  if (!id || mesa.includes(id)) return true;
  if (mesa.length >= MESA_MAX) return false;
  definirMesa([...mesa, id]);
  return true;
}

export function tirarDaMesa(id) {
  if (!mesa.includes(id)) return;
  definirMesa(mesa.filter((x) => x !== id));
  const { [id]: _fora, ...resto } = status;
  status = resto;
  gravar(CHAVE_STATUS, status);
  avisar();
}

// Marca o ponto de estado de um aluno ("novo" limpa).
export function marcarAluno(id, valor) {
  if (!id || (status[id] || "novo") === valor) return;
  status = { ...status, [id]: valor };
  if (valor === "novo") delete status[id];
  gravar(CHAVE_STATUS, status);
  avisar();
}

export const temRascunhoDeTestes = (id) => {
  try {
    const sel = JSON.parse(sessionStorage.getItem(`foco:testes:${id}:sel`) || "[]");
    return Array.isArray(sel) && sel.length > 0;
  } catch {
    return false;
  }
};

// Estado de um botão: testes escolhidos e ainda não registrados contam como "treinando".
export function estadoDoAluno(id) {
  if (status[id] === "treinando" || temRascunhoDeTestes(id)) return "treinando";
  return status[id] || "novo";
}

// Lê a mesa e os estados (redesenha quando qualquer um muda).
export function useMesa() {
  useSyncExternalStore(assinar, () => versao);
  return { ids: mesa, estados: Object.fromEntries(mesa.map((id) => [id, estadoDoAluno(id)])), cheia: mesa.length >= MESA_MAX };
}

// Nome curto do botão: o primeiro nome; se dois alunos da mesa começam igual, soma a inicial do sobrenome ("Ana S.").
export function nomesDosBotoes(alunos) {
  const primeiro = (n) => String(n || "Aluno").trim().split(/\s+/)[0];
  const contagem = {};
  alunos.forEach((a) => {
    const p = primeiro(a.nome).toLowerCase();
    contagem[p] = (contagem[p] || 0) + 1;
  });
  return Object.fromEntries(
    alunos.map((a) => {
      const partes = String(a.nome || "").trim().split(/\s+/);
      const p = primeiro(a.nome);
      return [a.id, contagem[p.toLowerCase()] > 1 && partes[1] ? `${p} ${partes[partes.length - 1][0].toUpperCase()}.` : p];
    })
  );
}
