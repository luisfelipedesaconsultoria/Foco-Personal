// Endereço canônico do app: https://sistemafocopersonal.web.app (Firebase Hosting). É o único que entra em link gerado
// (convite, link mágico, redefinição de senha, página pública, compartilhar). Os endereços antigos da Vercel só redirecionam para ele.
// No desenvolvimento (localhost) o link aponta para a própria máquina, para dar para testar o fluxo inteiro.
export const APP_URL = "https://sistemafocopersonal.web.app";

export function origemDoApp() {
  if (typeof window === "undefined") return APP_URL;
  const h = window.location.hostname;
  return h === "localhost" || h === "127.0.0.1" || h.endsWith(".localhost") ? window.location.origin : APP_URL;
}
