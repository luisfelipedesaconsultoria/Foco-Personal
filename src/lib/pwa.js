// Instalação do app na tela inicial (PWA). No iPhone o push só funciona com o
// app instalado; no Android/Chrome o navegador oferece um botão de instalar.
let eventoInstalar = null;

export function capturarInstalacao() {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    eventoInstalar = e;
  });
  window.addEventListener("appinstalled", () => {
    eventoInstalar = null;
  });
}

export const jaInstalado = () => window.matchMedia?.("(display-mode: standalone)").matches || window.navigator.standalone === true;
export const ehIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
export const podeInstalarAgora = () => !!eventoInstalar;

export async function instalar() {
  if (!eventoInstalar) return false;
  eventoInstalar.prompt();
  const { outcome } = await eventoInstalar.userChoice;
  eventoInstalar = null;
  return outcome === "accepted";
}
