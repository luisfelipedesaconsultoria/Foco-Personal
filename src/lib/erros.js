// Captura de erros do app: manda ao servidor (POST /api/erro-cliente) o que quebrou, com rota, papel e versão e SEM dado pessoal
// (o servidor ainda limpa de novo). Quem chama: ErrorBoundary, window.onerror e promessa sem tratamento.
// Regras: nada em desenvolvimento; ruído de rede/navegador e "app atualizado" não são defeito; no máximo 5 relatos por sessão e cada erro uma vez.
import { VERSAO, textoVersao } from "./versao.js";
import { apiBase, urlDaApi } from "./ambienteApp.js";

const IGNORAR = /Failed to fetch|NetworkError|Load failed|ResizeObserver|AbortError|dynamically imported module|Importing a module script failed|Loading chunk|Unexpected token '<'|Script error/i;
const MAX_POR_SESSAO = 5;

const contexto = { papel: null };
const vistos = new Set();

export const definirContextoDeErro = (c) => Object.assign(contexto, c);

export const deveIgnorar = (mensagem) => !String(mensagem || "").trim() || IGNORAR.test(String(mensagem));

// Relato pronto para enviar: só texto curto e a rota SEM query (a query pode ter e-mail ou código de convite).
export function montarRelato(erro, { origem = "app", area = "app", rota = "", papel = null, versao = VERSAO } = {}) {
  const mensagem = String((erro && erro.message) || erro || "").slice(0, 300);
  return {
    mensagem,
    pilha: String((erro && erro.stack) || "").slice(0, 1500),
    rota: String(rota || "").split(/[?#]/)[0].slice(0, 160),
    papel,
    versao: textoVersao(versao),
    area: `${area}${origem === "app" ? "" : `:${origem}`}`.slice(0, 40),
  };
}

export function relatarErro(erro, { origem = "app", area = "app" } = {}) {
  try {
    if (import.meta.env?.DEV || typeof window === "undefined") return;
    const relato = montarRelato(erro, { origem, area, rota: window.location.pathname, papel: contexto.papel });
    if (deveIgnorar(relato.mensagem) || vistos.size >= MAX_POR_SESSAO) return;
    const chave = `${relato.area}|${relato.mensagem}|${relato.rota}`;
    if (vistos.has(chave)) return;
    vistos.add(chave);
    fetch(urlDaApi("/api/erro-cliente", apiBase()), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(relato), keepalive: true }).catch(() => {});
  } catch {
    /* quem reporta nunca derruba o app */
  }
}

let instalada = false;
export function instalarCapturaDeErros() {
  if (instalada || typeof window === "undefined") return;
  instalada = true;
  window.addEventListener("error", (e) => relatarErro(e.error || e.message, { origem: "onerror", area: "janela" }));
  window.addEventListener("unhandledrejection", (e) => relatarErro(e.reason, { origem: "promessa", area: "janela" }));
}
