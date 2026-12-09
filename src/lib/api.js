import { auth } from "./firebase";

// Atendimento presencial: enquanto o personal atende um aluno no celular dele, as chamadas levam o aluno no
// cabeçalho X-Aluno-Id e o servidor trata treino, sessão e séries como do aluno (só vale para aluno do personal).
let alunoEmAtendimento = null;
export function atenderAluno(id) {
  alunoEmAtendimento = id || null;
}

// No atendimento, o aluno também vai na URL (reserva do cabeçalho X-Aluno-Id; ver comoAluno no servidor).
function comAtendimento(path) {
  if (!alunoEmAtendimento) return path;
  return `${path}${path.includes("?") ? "&" : "?"}atendendo=${encodeURIComponent(alunoEmAtendimento)}`;
}

async function authHeader() {
  if (!auth?.currentUser) return {};
  const token = await auth.currentUser.getIdToken();
  return { Authorization: `Bearer ${token}`, ...(alunoEmAtendimento ? { "X-Aluno-Id": alunoEmAtendimento } : {}) };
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
  const chave = `${alunoEmAtendimento || ""}|${path}`;
  if (emAndamento.has(chave)) return emAndamento.get(chave);
  const promise = (async () => {
    const res = await fetch(comAtendimento(path), { headers: await authHeader() });
    return handle(res);
  })().finally(() => emAndamento.delete(chave));
  emAndamento.set(chave, promise);
  return promise;
}

export async function apiPost(path, body) {
  const res = await fetch(comAtendimento(path), {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(await authHeader()) },
    body: JSON.stringify(body || {}),
  });
  return handle(res);
}
