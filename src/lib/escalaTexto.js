// Tamanho de letra ajustável: compensa o bloqueio do zoom por gesto. Todo o
// texto do app usa rem; mudar a escala da raiz muda tudo junto.
const CHAVE = "escalaTexto";
export const ESCALAS = [
  { valor: 1, rotulo: "Normal" },
  { valor: 1.125, rotulo: "Grande" },
  { valor: 1.25, rotulo: "Muito grande" },
];

export function escalaAtual() {
  const v = Number(window.localStorage.getItem(CHAVE));
  return ESCALAS.some((e) => e.valor === v) ? v : 1;
}

export function aplicarEscala(valor = escalaAtual()) {
  document.documentElement.style.setProperty("--escala-texto", String(valor));
}

export function salvarEscala(valor) {
  window.localStorage.setItem(CHAVE, String(valor));
  aplicarEscala(valor);
}
