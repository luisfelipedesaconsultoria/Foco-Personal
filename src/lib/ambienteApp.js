// Onde o app está rodando e para onde ele fala. Na web nada muda: o endereço da API é o próprio site (caminho relativo, "/api/...")
// e a plataforma é "web". Num app nativo (Capacitor, ver docs/capacitor.md) o pacote vem de dentro do aparelho, então a API precisa
// de endereço completo (VITE_API_BASE) e a plataforma vem do Capacitor.

export const PLATAFORMAS = ["web", "ios", "android"];

// `VITE_API_BASE` vazio = mesmo endereço do site. Aceita só http(s) e tira a barra do fim.
export function apiBaseDe(valor) {
  const v = String(valor || "").trim();
  if (!v) return "";
  if (!/^https?:\/\//i.test(v)) return "";
  return v.replace(/\/+$/, "");
}

export const urlDaApi = (caminho, base = "") => (base && String(caminho).startsWith("/") ? `${base}${caminho}` : caminho);

export function plataformaDe(janela) {
  const nome = janela?.Capacitor?.getPlatform?.();
  return PLATAFORMAS.includes(nome) ? nome : "web";
}

// Endereço da API desta versão do app: "" na web (mesmo site); no app nativo, o endereço canônico vindo do build.
export const apiBase = () => apiBaseDe(import.meta.env?.VITE_API_BASE);
