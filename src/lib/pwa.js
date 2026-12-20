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

// Registra o service worker (o mesmo dos avisos) já na abertura: é ele que guarda a casca do app para abrir sem rede.
// Só na versão publicada; no desenvolvimento e nos fluxos de teste o app roda sem ele.
export function registrarCasca() {
  if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/firebase-messaging-sw.js").catch(() => {
      /* sem service worker o app funciona igual, só não abre sem rede */
    });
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
