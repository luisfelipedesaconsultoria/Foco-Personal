import { auth } from "./firebase";
import { atenderAluno, soltarAtendimento, alunoEmAtendimento as alunoAtendido } from "./atendimento";

// Atendimento presencial: enquanto o personal atende um aluno no celular dele, as chamadas levam o aluno no
// cabeçalho X-Aluno-Id e o servidor trata treino, sessão e séries como do aluno (só vale para aluno do personal).
export { atenderAluno, soltarAtendimento };

async function authHeader() {
  if (!auth?.currentUser) return {};
  const token = await auth.currentUser.getIdToken();
  return { Authorization: `Bearer ${token}`, ...(alunoAtendido() ? { "X-Aluno-Id": alunoAtendido() } : {}) };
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

async function pedir(path, opcoes, limiteMs) {
  const controle = new AbortController();
  const relogio = setTimeout(() => controle.abort(), limiteMs);
  try {
    return await fetch(path, { ...opcoes, signal: controle.signal });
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

export function apiGet(path) {
  const chave = `${alunoAtendido() || ""}|${path}`;
  if (emAndamento.has(chave)) return emAndamento.get(chave);
  const promise = (async () => {
    // Sempre do servidor: nada de resposta guardada (o treino do dia muda a cada toque do aluno ou do personal).
    const res = await pedir(path, { headers: await authHeader(), cache: "no-store" }, LIMITE_LEITURA_MS);
    return handle(res);
  })().finally(() => emAndamento.delete(chave));
  emAndamento.set(chave, promise);
  return promise;
}

export async function apiPost(path, body) {
  // Uma gravação invalida as leituras em andamento: um GET disparado antes dela traria o dado velho.
  emAndamento.clear();
  const res = await pedir(
    path,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(await authHeader()) },
      body: JSON.stringify(body || {}),
    },
    LIMITE_GRAVACAO_MS
  );
  return handle(res);
}
