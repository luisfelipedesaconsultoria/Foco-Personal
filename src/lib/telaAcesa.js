// Mantém a tela do aparelho acesa enquanto algo importante roda (aula ao vivo, treino com bracelete).
//
// 1) Onde existe o Wake Lock (Chrome, Safari recente), usa ele e o pede de novo ao voltar para a página.
// 2) Onde não existe (navegadores de iPhone como o Bluefy), usa o truque do vídeo: um vídeo mudo, minúsculo e em
//    repetição. O iOS trata a página como "tocando vídeo" e não apaga a tela. O vídeo é gerado na hora (um canvas de
//    2x2 pixels virando fluxo de vídeo), sem arquivo nem biblioteca. Exige um toque do usuário para começar: se o
//    navegador recusar o play, tentamos de novo no próximo toque na tela.
//
// Vários trechos do app podem pedir ao mesmo tempo (a aula e o telão): a tela só volta ao normal quando todos liberam.

let usos = 0;
let trava = null; // Wake Lock ativo
let video = null; // vídeo do truque
let relogio = null; // pinta o canvas para o fluxo não ficar parado
let ouvindo = false;

const temWakeLock = () => typeof navigator !== "undefined" && "wakeLock" in navigator;

async function pedirWakeLock() {
  if (!temWakeLock() || trava) return !!trava;
  try {
    trava = await navigator.wakeLock.request("screen");
    trava.addEventListener?.("release", () => {
      trava = null;
    });
    return true;
  } catch {
    trava = null;
    return false;
  }
}

function criarVideo() {
  if (video || typeof document === "undefined") return video;
  try {
    const canvas = document.createElement("canvas");
    canvas.width = 2;
    canvas.height = 2;
    if (!canvas.captureStream) return null;
    const ctx = canvas.getContext("2d");
    let n = 0;
    const pintar = () => {
      n += 1;
      ctx.fillStyle = n % 2 ? "#000000" : "#010101"; // muda um pouco a cada quadro, para o fluxo seguir "vivo"
      ctx.fillRect(0, 0, 2, 2);
    };
    pintar();
    relogio = setInterval(pintar, 500);
    const v = document.createElement("video");
    v.setAttribute("playsinline", "");
    v.setAttribute("muted", "");
    v.setAttribute("aria-hidden", "true");
    v.muted = true;
    v.loop = true;
    v.srcObject = canvas.captureStream(2);
    Object.assign(v.style, { position: "fixed", width: "2px", height: "2px", left: "0", top: "0", opacity: "0.01", pointerEvents: "none", zIndex: "-1" });
    document.body.appendChild(v);
    video = v;
    return v;
  } catch {
    return null;
  }
}

function tocarVideo() {
  const v = criarVideo();
  if (!v) return;
  const p = v.play?.();
  if (p?.catch) p.catch(() => {}); // sem toque ainda: o próximo toque tenta de novo (ver `aoTocar`)
}

function soltarVideo() {
  if (relogio) clearInterval(relogio);
  relogio = null;
  if (video) {
    try {
      video.pause();
      video.srcObject = null;
      video.remove();
    } catch {
      /* já removido */
    }
  }
  video = null;
}

// Toque na tela e volta ao app: reforça a trava (o navegador pode ter pausado o vídeo ou soltado o Wake Lock).
function reforcar() {
  if (!usos) return;
  if (temWakeLock()) {
    pedirWakeLock().then((ok) => {
      if (!ok) tocarVideo();
    });
  } else {
    tocarVideo();
  }
}
const aoTocar = () => reforcar();
const aoVoltar = () => document.visibilityState === "visible" && reforcar();

function ouvir(ligar) {
  if (typeof document === "undefined" || ouvindo === ligar) return;
  ouvindo = ligar;
  const acao = ligar ? "addEventListener" : "removeEventListener";
  document[acao]("visibilitychange", aoVoltar);
  document[acao]("touchend", aoTocar, { passive: true });
  document[acao]("pointerup", aoTocar, { passive: true });
}

// Pede a tela acesa. Devolve a função que libera o pedido (chame ao terminar).
export function manterTelaAcesa() {
  usos += 1;
  ouvir(true);
  reforcar();
  let liberado = false;
  return () => {
    if (liberado) return;
    liberado = true;
    usos = Math.max(0, usos - 1);
    if (usos) return;
    ouvir(false);
    soltarVideo();
    trava?.release?.().catch(() => {});
    trava = null;
  };
}
