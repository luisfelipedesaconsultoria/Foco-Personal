// Curvas de nível (o "relevo" do campo do Padrão Foco) como caminho SVG. Serve ao app (SVG) e às imagens
// compartilháveis (Path2D no canvas): a mesma semente gera sempre o mesmo desenho.

// Mistura de ondas (sem biblioteca): o mesmo "semente" gera sempre o mesmo relevo.
function relevo(seed, w, h) {
  const nx = 46;
  const ny = Math.max(10, Math.round((46 * h) / w));
  const cw = w / nx;
  const ch = h / ny;
  const f = (x, y) => {
    const u = (x / w) * 6.283;
    const v = (y / h) * 6.283;
    return Math.sin(u * 1.1 + seed) + 0.9 * Math.sin(v * 1.6 + seed * 2.1) + 0.8 * Math.sin((u + v) * 0.9 + seed * 0.7) + 0.5 * Math.sin(u * 2.1 - v * 1.4 + seed * 1.3);
  };
  const V = [];
  for (let j = 0; j <= ny; j++) {
    V.push([]);
    for (let i = 0; i <= nx; i++) V[j].push(f(i * cw, j * ch));
  }
  const SEG = { 1: ["b", "l"], 2: ["b", "r"], 3: ["l", "r"], 4: ["t", "r"], 5: ["t", "l", "r", "b"], 6: ["t", "b"], 7: ["t", "l"], 8: ["t", "l"], 9: ["t", "b"], 10: ["t", "r", "b", "l"], 11: ["t", "r"], 12: ["l", "r"], 13: ["r", "b"], 14: ["l", "b"] };
  let d = "";
  for (let L = -2.6; L <= 2.6; L += 0.42) {
    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++) {
        const a = V[j][i];
        const b = V[j][i + 1];
        const c = V[j + 1][i + 1];
        const dd = V[j + 1][i];
        const k = (a > L ? 8 : 0) | (b > L ? 4 : 0) | (c > L ? 2 : 0) | (dd > L ? 1 : 0);
        if (k === 0 || k === 15) continue;
        const x = i * cw;
        const y = j * ch;
        const P = { t: [x + ((L - a) / (b - a)) * cw, y], r: [x + cw, y + ((L - b) / (c - b)) * ch], b: [x + ((L - dd) / (c - dd)) * cw, y + ch], l: [x, y + ((L - a) / (dd - a)) * ch] };
        const S = SEG[k];
        for (let s = 0; s < S.length; s += 2) {
          const p = P[S[s]];
          const q = P[S[s + 1]];
          d += `M${p[0].toFixed(1)} ${p[1].toFixed(1)}L${q[0].toFixed(1)} ${q[1].toFixed(1)}`;
        }
      }
    }
  }
  return d;
}

const CACHE = new Map();
export function caminho(seed, w, h) {
  const chave = `${seed}|${w}|${h}`;
  if (!CACHE.has(chave)) CACHE.set(chave, relevo(seed, w, h));
  return CACHE.get(chave);
}

