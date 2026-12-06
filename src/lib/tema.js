// Tema (claro, escuro ou automático) e cor da marca do treinador.
// O tema é uma escolha de cada pessoa neste aparelho. A cor da marca é do
// treinador e vale para o app dele e dos alunos dele (presets que mantêm contraste).

const CHAVE_TEMA = "tema";
export const MODOS_TEMA = [
  { valor: "auto", rotulo: "Automático" },
  { valor: "claro", rotulo: "Claro" },
  { valor: "escuro", rotulo: "Escuro" },
];

// Cores de marca oferecidas (todas claras o bastante para texto escuro por cima).
// O dourado é o padrão: combina com a logo dourada e preta. A mesma lista vale no servidor (config-treinador).
export const PALETA_MARCA = [
  { nome: "Dourado", hex: "#F2B705" },
  { nome: "Âmbar", hex: "#FF9F1C" },
  { nome: "Laranja", hex: "#FF7A2F" },
  { nome: "Vermelho", hex: "#FF4D4D" },
  { nome: "Rosa", hex: "#FF5C93" },
  { nome: "Magenta", hex: "#E04BD8" },
  { nome: "Roxo", hex: "#A27BFF" },
  { nome: "Índigo", hex: "#6E7BFF" },
  { nome: "Azul", hex: "#3B9CFF" },
  { nome: "Ciano", hex: "#22D3EE" },
  { nome: "Turquesa", hex: "#1FC8BE" },
  { nome: "Verde", hex: "#31E17A" },
  { nome: "Lima", hex: "#B6E63C" },
  { nome: "Prata", hex: "#D5DAE1" },
];
export const MARCA_PADRAO = PALETA_MARCA[0].hex;

export const modoSalvo = () => {
  const v = window.localStorage.getItem(CHAVE_TEMA);
  return MODOS_TEMA.some((m) => m.valor === v) ? v : "auto";
};

const prefereClaro = () => window.matchMedia?.("(prefers-color-scheme: light)").matches;
export const temaEfetivo = (modo = modoSalvo()) => (modo === "auto" ? (prefereClaro() ? "claro" : "escuro") : modo);

let marcaAtual = MARCA_PADRAO;

export function aplicarTema(modo = modoSalvo()) {
  const tema = temaEfetivo(modo);
  document.documentElement.setAttribute("data-tema", tema);
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", tema === "claro" ? "#F6F3EC" : "#0F0F0E");
  aplicarMarca(marcaAtual); // o texto da marca depende do tema
}

export function salvarTema(modo) {
  window.localStorage.setItem(CHAVE_TEMA, modo);
  aplicarTema(modo);
}

// "Automático" acompanha o aparelho em tempo real.
export function acompanharTemaDoAparelho() {
  window.matchMedia?.("(prefers-color-scheme: light)").addEventListener?.("change", () => {
    if (modoSalvo() === "auto") aplicarTema("auto");
  });
}

const rgb = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const misturar = (cor, com, t) => cor.map((c, i) => Math.round(c + (com[i] - c) * t));
const triplo = (c) => c.join(" ");

// Define as variáveis da marca. No tema claro o texto fica mais escuro (contraste).
export function aplicarMarca(hex = MARCA_PADRAO) {
  if (!/^#[0-9A-Fa-f]{6}$/.test(hex)) hex = MARCA_PADRAO;
  marcaAtual = hex;
  const claro = document.documentElement.getAttribute("data-tema") === "claro";
  const base = rgb(hex);
  const raiz = document.documentElement.style;
  if (hex.toUpperCase() === MARCA_PADRAO && !claro) {
    // Padrão no escuro: usa os valores do CSS.
    ["--c-marca", "--c-marca-texto", "--c-marca-suave", "--c-marca-profunda"].forEach((v) => raiz.removeProperty(v));
    return;
  }
  raiz.setProperty("--c-marca", triplo(claro ? misturar(base, [0, 0, 0], 0.12) : base));
  raiz.setProperty("--c-marca-texto", triplo(claro ? misturar(base, [0, 0, 0], 0.55) : misturar(base, [255, 255, 255], 0.12)));
  raiz.setProperty("--c-marca-suave", triplo(claro ? misturar(base, [0, 0, 0], 0.35) : misturar(base, [255, 255, 255], 0.45)));
  raiz.setProperty("--c-marca-profunda", triplo(misturar(base, [0, 0, 0], claro ? 0.4 : 0.55)));
}

// Cor com transparência que funciona com variáveis CSS (substitui o truque de "#hex22").
export const suave = (cor, pct = 14) => `color-mix(in srgb, ${cor} ${pct}%, transparent)`;
