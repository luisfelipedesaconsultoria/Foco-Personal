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

// GETs idênticos disparados ao mesmo tempo (ex.: dois hooks que leem
// /api/admin/treinadores na mesma tela) compartilham uma única requisição.
const emAndamento = new Map();

export function apiGet(path) {
  const chave = `${alunoAtendido() || ""}|${path}`;
  if (emAndamento.has(chave)) return emAndamento.get(chave);
  const promise = (async () => {
    const res = await fetch(path, { headers: await authHeader() });
    return handle(res);
  })().finally(() => emAndamento.delete(chave));
  emAndamento.set(chave, promise);
  return promise;
}

export async function apiPost(path, body) {
  const res = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(await authHeader()) },
    body: JSON.stringify(body || {}),
  });
  return handle(res);
}
