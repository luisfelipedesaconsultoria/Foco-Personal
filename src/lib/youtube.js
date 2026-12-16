// Links do YouTube: extrai o código do vídeo de qualquer formato comum
// (watch, youtu.be, shorts, embed) e monta a miniatura e o endereço de
// incorporação. O app mostra o player dentro do próprio treino do aluno.

const valido = (id) => (/^[\w-]{11}$/.test(id || "") ? id : null);

// Garante o "https://" quando a pessoa cola "youtube.com/watch?v=..." sem ele.
export function normalizarLink(texto) {
  const t = String(texto || "").trim();
  if (!t) return "";
  if (/^https?:\/\//i.test(t)) return t;
  if (/^[\w.-]+\.[a-z]{2,}(\/|$)/i.test(t)) return `https://${t}`;
  return t;
}

export function youtubeId(url) {
  if (!url) return null;
  try {
    const u = new URL(normalizarLink(url));
    const host = u.hostname.replace(/^(www|m|music)\./, "");
    if (host === "youtu.be") return valido(u.pathname.slice(1).split("/")[0]);
    if (host === "youtube.com" || host === "youtube-nocookie.com") {
      if (u.pathname === "/watch") return valido(u.searchParams.get("v"));
      const m = u.pathname.match(/^\/(embed|shorts|live|v)\/([\w-]{11})/);
      if (m) return m[2];
    }
  } catch {
    /* link inválido: sem vídeo */
  }
  return null;
}

export const miniatura = (id) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;

export const embedUrl = (id) => `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1&playsinline=1&autoplay=1`;

// Vídeo curto na vertical (Shorts): o player usa a proporção de celular.
export const ehVertical = (url) => /youtube\.com\/shorts\//i.test(String(url || ""));

// Demonstração em repetição: começa sozinho, sem som, e recomeça quando termina (como um GIF).
export const embedLoop = (id) => `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1&playsinline=1&autoplay=1&mute=1&loop=1&playlist=${id}&controls=1&fs=1`;

// Palco (vídeo vertical dentro da tela do treino): repete sem som e SEM os controles do YouTube.
// Num quadro pequeno eles ficam cortados e confundem; o toque no quadro abre o modo cinema, com controles do app.
export const embedPalco = (id) => `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1&playsinline=1&autoplay=1&mute=1&loop=1&playlist=${id}&controls=0&disablekb=1&fs=0&iv_load_policy=3&enablejsapi=1`;

// Cinema: o mesmo endereço; quem comanda é o app (reproduzir, velocidade, som, reiniciar), por mensagens ao player
// (API do próprio YouTube via postMessage, sem carregar script de fora).
export const embedCinema = embedPalco;

// Manda um comando ao player incorporado (playVideo, pauseVideo, mute, unMute, seekTo, setPlaybackRate).
export function comandoYT(iframe, func, args = []) {
  try {
    iframe?.contentWindow?.postMessage(JSON.stringify({ event: "command", func, args }), "https://www.youtube-nocookie.com");
  } catch {
    /* player ainda não carregou: o próximo toque funciona */
  }
}

// Diz ao player que queremos ouvir o estado (tempo, duração, tocando/pausado).
export function ouvirYT(iframe) {
  try {
    iframe?.contentWindow?.postMessage(JSON.stringify({ event: "listening", id: 1, channel: "widget" }), "https://www.youtube-nocookie.com");
  } catch {
    /* sem player */
  }
}

// "Pode ser aberto?": link http(s) de qualquer site (mesma regra do servidor).
export const linkValido = (url) => /^https?:\/\/[^\s<>"']+$/i.test(String(url || "").trim());
