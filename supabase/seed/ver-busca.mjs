// Mostra os primeiros resultados de uma busca no YouTube (para escolher a dedo).
//   node supabase/seed/ver-busca.mjs "consulta"
const q = process.argv[2];
const r = await fetch(`https://www.youtube.com/results?search_query=${encodeURIComponent(q)}&hl=pt-BR&gl=BR`, { headers: { 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/124 Safari/537.36', 'accept-language': 'pt-BR,pt;q=0.9' } });
const m = (await r.text()).match(/var ytInitialData = (\{.*?\});<\/script>/s);
const achar = (o, s = []) => { if (!o || typeof o !== 'object') return s; if (o.videoRenderer) s.push(o.videoRenderer); for (const v of Object.values(o)) achar(v, s); return s; };
for (const v of achar(JSON.parse(m[1])).slice(0, 8)) {
  const ok = (await fetch(`https://www.youtube.com/oembed?url=${encodeURIComponent('https://www.youtube.com/watch?v=' + v.videoId)}&format=json`)).ok;
  console.log(v.videoId, ok ? 'ok ' : 'XX ', (v.lengthText?.simpleText || '').padEnd(6), (v.title?.runs || []).map((x) => x.text).join('').slice(0, 70), '·', (v.ownerText?.runs || []).map((x) => x.text).join('').slice(0, 24));
}
