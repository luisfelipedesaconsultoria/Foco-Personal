import { auth } from "./firebase";
import { atenderAluno, soltarAtendimento, alunoEmAtendimento as alunoAtendido } from "./atendimento";
import { invalidar as esquecerLeituras } from "./cacheDados";
import { apiBase, urlDaApi } from "./ambienteApp";

// Atendimento presencial: enquanto o personal atende um aluno no celular dele, as chamadas levam o aluno no
// cabeçalho X-Aluno-Id e o servidor trata treino, sessão e séries como do aluno (só vale para aluno do personal).
export { atenderAluno, soltarAtendimento };

// O aluno do atendimento é fixado NO MOMENTO da chamada (antes de esperar o token): com vários alunos na mesa, trocar de aluno
// enquanto um pedido ainda monta o cabeçalho não pode mandar o registro de um para o outro.
async function authHeader(alunoId) {
  if (!auth?.currentUser) return {};
  const token = await auth.currentUser.getIdToken();
  return { Authorization: `Bearer ${token}`, ...(alunoId ? { "X-Aluno-Id": alunoId } : {}) };
}

async function handle(res) {
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const err = new Error(body.error || body.warning || `Erro ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return res.json();
}

// Sem resposta o app não pode ficar girando para sempre (rede fraca no celular): a leitura desiste em 30 s e a gravação em
// 90 s, e a queda de rede vira uma frase em português em vez de "Failed to fetch".
const LIMITE_LEITURA_MS = 30000;
const LIMITE_GRAVACAO_MS = 90000;
const ESPERAS_LEITURA_MS = [700, 1600];

async function pedir(path, opcoes, limiteMs) {
  const controle = new AbortController();
  const relogio = setTimeout(() => controle.abort(), limiteMs);
  try {
    return await fetch(urlDaApi(path, apiBase()), { ...opcoes, signal: controle.signal });
  } catch (err) {
    const e = new Error(err && err.name === "AbortError" ? "A conexão demorou demais. Tente de novo." : "Sem conexão com a internet. Confira o sinal e tente de novo.");
    e.status = 0;
    throw e;
  } finally {
    clearTimeout(relogio);
  }
}

// GETs idênticos disparados ao mesmo tempo (ex.: dois hooks que leem
// /api/admin/treinadores na mesma tela) compartilham uma única requisição.
const emAndamento = new Map();

// `opcoes.alunoId`: lê em nome de OUTRO aluno da mesa (sem trocar o atendimento da tela), por exemplo o estado de cada botão.
export function apiGet(path, opcoes) {
  const alunoId = opcoes?.alunoId || alunoAtendido();
  const chave = `${alunoId || ""}|${path}`;
  if (emAndamento.has(chave)) return emAndamento.get(chave);
  const promise = (async () => {
    // Sempre do servidor: nada de resposta guardada (o treino do dia muda a cada toque do aluno ou do personal).
    // Leitura não altera nada: servidor acordando (502/503/504) ou rede que piscou (sem resposta) ganha até duas novas tentativas
    // antes de virar erro na tela. Tempo esgotado (30 s) e erros de verdade (401, 403, 404...) não repetem.
    for (let tentativa = 0; ; tentativa++) {
      let res;
      try {
        res = await pedir(path, { headers: await authHeader(alunoId), cache: "no-store" }, LIMITE_LEITURA_MS);
      } catch (err) {
        if (tentativa < ESPERAS_LEITURA_MS.length && /Sem conexão/.test(err.message)) {
          await new Promise((r) => setTimeout(r, ESPERAS_LEITURA_MS[tentativa]));
          continue;
        }
        throw err;
      }
      if (tentativa < ESPERAS_LEITURA_MS.length && [502, 503, 504].includes(res.status)) {
        await new Promise((r) => setTimeout(r, ESPERAS_LEITURA_MS[tentativa]));
        continue;
      }
      return handle(res);
    }
  })().finally(() => emAndamento.delete(chave));
  emAndamento.set(chave, promise);
  return promise;
}

export async function apiPost(path, body) {
  const alunoId = alunoAtendido();
  // Uma gravação invalida as leituras em andamento: um GET disparado antes dela traria o dado velho.
  emAndamento.clear();
  // Também apaga as listas guardadas na memória (cacheDados.js), antes E depois: uma leitura que saiu enquanto a gravação
  // estava a caminho pode ter trazido o dado de antes dela.
  esquecerLeituras();
  try {
    const res = await pedir(
      path,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(await authHeader(alunoId)) },
        body: JSON.stringify(body || {}),
      },
      LIMITE_GRAVACAO_MS
    );
    return await handle(res);
  } finally {
    esquecerLeituras();
  }
}
