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

const luminancia = ([r, g, b]) => {
  const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};
const contraste = (a, b) => { const [x, y] = [luminancia(a), luminancia(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const ESCURO_SOBRE_MARCA = [24, 16, 2];
export const CONTRASTE_SOBRE_MARCA = 4.8;
// Texto sobre a cor da marca: o de maior contraste entre o escuro de sempre e o branco.
export const corSobre = (cor) => (contraste(cor, ESCURO_SOBRE_MARCA) >= contraste(cor, [255, 255, 255]) ? ESCURO_SOBRE_MARCA : [255, 255, 255]);
// Se nem o melhor texto chega a 4,8:1 sobre a marca (magenta, índigo, vermelho), clareia a marca em passos de 4% (no máximo 5).
function marcaLegivel(marca) {
  let m = marca;
  for (let i = 0; i < 5 && contraste(m, corSobre(m)) < CONTRASTE_SOBRE_MARCA; i += 1) m = misturar(m, [255, 255, 255], 0.04);
  return m;
}

// As cores da marca para um tema, como listas [R, G, B]. No tema claro o texto fica mais escuro (contraste).
// Cor chapada cansa a vista: o campo e os botões usam a cor do personal levemente diluída no fundo do tema
// (mais translúcida). O texto por cima escolhe sozinho entre escuro e branco, o que tiver mais contraste.
export function calcularMarca(hex = MARCA_PADRAO, claro = false) {
  if (!/^#[0-9A-Fa-f]{6}$/.test(hex)) hex = MARCA_PADRAO;
  const base = rgb(hex);
  const fundo = claro ? [246, 243, 236] : [15, 15, 14];
  const marca = marcaLegivel(misturar(claro ? misturar(base, [0, 0, 0], 0.1) : base, fundo, claro ? 0.1 : 0.13));
  return {
    marca,
    sobre: corSobre(marca),
    texto: claro ? misturar(base, [0, 0, 0], 0.55) : misturar(base, [255, 255, 255], 0.12),
    suave: claro ? misturar(base, [0, 0, 0], 0.35) : misturar(base, [255, 255, 255], 0.45),
    profunda: misturar(base, [0, 0, 0], claro ? 0.4 : 0.55),
  };
}
// A cor de marca em uso agora (a do personal, ou o dourado padrão).
export const marcaEmUso = () => marcaAtual;

export function aplicarMarca(hex = MARCA_PADRAO) {
  if (!/^#[0-9A-Fa-f]{6}$/.test(hex)) hex = MARCA_PADRAO;
  marcaAtual = hex;
  const c = calcularMarca(hex, document.documentElement.getAttribute("data-tema") === "claro");
  const raiz = document.documentElement.style;
  raiz.setProperty("--cor-marca", triplo(c.marca));
  raiz.setProperty("--cor-on-marca", triplo(c.sobre));
  raiz.setProperty("--cor-marca-texto", triplo(c.texto));
  raiz.setProperty("--cor-marca-suave", triplo(c.suave));
  raiz.setProperty("--cor-marca-profunda", triplo(c.profunda));
}

// Cor com transparência que funciona com variáveis CSS (substitui o truque de "#hex22").
export const suave = (cor, pct = 14) => `color-mix(in srgb, ${cor} ${pct}%, transparent)`;
