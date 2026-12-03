// Código de vídeo do YouTube a partir de um link (watch, youtu.be, shorts, embed).
// Usado para só aceitar links do YouTube nos recados em vídeo.

const valido = (id) => (/^[\w-]{11}$/.test(id || '') ? id : null);

function youtubeId(url) {
  if (!url) return null;
  try {
    const texto = String(url).trim();
    const u = new URL(/^https?:\/\//i.test(texto) ? texto : `https://${texto}`);
    const host = u.hostname.replace(/^(www|m|music)\./, '');
    if (host === 'youtu.be') return valido(u.pathname.slice(1).split('/')[0]);
    if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
      if (u.pathname === '/watch') return valido(u.searchParams.get('v'));
      const m = u.pathname.match(/^\/(embed|shorts|live|v)\/([\w-]{11})/);
      if (m) return m[2];
    }
  } catch {
    /* link inválido */
  }
  return null;
}

module.exports = { youtubeId };
