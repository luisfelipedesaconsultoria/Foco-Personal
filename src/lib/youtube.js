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

// "Pode ser aberto?": link http(s) de qualquer site (mesma regra do servidor).
export const linkValido = (url) => /^https?:\/\/[^\s<>"']+$/i.test(String(url || "").trim());
