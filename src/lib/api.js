import { auth } from "./firebase";

async function authHeader() {
  if (!auth?.currentUser) return {};
  const token = await auth.currentUser.getIdToken();
  return { Authorization: `Bearer ${token}` };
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
  if (emAndamento.has(path)) return emAndamento.get(path);
  const promise = (async () => {
    const res = await fetch(path, { headers: await authHeader() });
    return handle(res);
  })().finally(() => emAndamento.delete(path));
  emAndamento.set(path, promise);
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
