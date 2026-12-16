// Gerador de imagens para compartilhar (Instagram, WhatsApp, stories), no Padrão Foco v2:
// um CAMPO na cor do personal (curvas de nível sutis, título grande em caixa-alta condensada) e, por cima, a FOLHA com o
// conteúdo em quadros de cantos arredondados, sem sombras nem degradês. No pé, a assinatura do personal.
// Tudo é desenhado no próprio aparelho, na cor da marca do personal. Nada sai do aparelho além do que a pessoa escolher compartilhar.
//
// Dados de cada tipo (todos aceitam `identidade` { treinador, marca, fotoUrl, logoUrl, aluno: { nome, fotoUrl } } e `fotos` [urls]):
//   atleta      { nome, ovr, tier, tag, nivelNumero, nivelNome, xp, stats: [{ sigla, valor }] }   fotos[0] = foto do aluno
//   treino      { titulo, series, previstas, volume, duracao, xp, exercicios: [{ nome, volume }], bracelete? }
//   semana      { titulo, semanasSeguidas, diasSemana, meta, totalSessoes, dias: [{ rotulo, treinou, hoje }] }
//   recorde     { exercicio, valor, unidade, detalhe, delta }
//   comparativo { titulo, antes: { data }, depois: { data }, posicao, variacoes: [{ rotulo, valor }] }   fotos = [antes, depois]
//   avaliacao   { titulo, subtitulo, destaque: { rotulo, valor }, linhas: [{ rotulo, valor, delta, bom }] }
//   relatorio   { titulo, subtitulo?, grande, legenda, barras: [{ valor, rotulo, destaque }], linhas: [texto],
//                 numeros?: [{ valor, rotulo }], blocos?: [{ titulo, itens: [{ rotulo, valor, bom? }] }] }
//   cardio      { titulo, nome, posicao?, participantes?, xp?, calorias, avgBpm, maxBpm, duracaoSeg, zonasSeg, meta?, gamificacao }   fotos[0] = foto do aluno
//   aula        { titulo, quando, duracaoSeg, calorias, xp, gamificacao, meta?, semTotais?, ranking: [{ nome, posicao, xp, calorias, mediaBpm, duracaoSeg, metaAtingida }] }   fotos = foto de cada item do ranking
//   agenda      { dia, alunos: [{ nome }] }   fotos = foto de cada aluno, na mesma ordem; identidade = o personal

import { HR_ZONES } from "./calorieCalc";
import { caminho } from "./relevo";
import { calcularMarca, marcaEmUso } from "./tema";

export const FORMATOS_IMAGEM = [
  { id: "feed", rotulo: "Feed", largura: 1080, altura: 1350 },
  { id: "story", rotulo: "Story", largura: 1080, altura: 1920 },
  { id: "quadrado", rotulo: "Quadrado", largura: 1080, altura: 1080 },
];

const FAM = '"Archivo", "Figtree", system-ui, -apple-system, "Segoe UI", sans-serif';
const M = 72; // margem lateral
const RAIO = 40; // cantos dos quadros (o 14 do app, na escala da imagem)
const RAIO_FOLHA = 72;

// ---------- cores ----------
const css = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

const TEMAS = {
  escuro: { bg: [15, 15, 14], quadro: [26, 26, 24], quadro2: [37, 37, 34], linha: [52, 51, 47], tinta: [245, 243, 238], mudo: [157, 153, 143], ok: "#31E17A", ruim: "#FF7A45" },
  claro: { bg: [246, 243, 236], quadro: [255, 255, 255], quadro2: [238, 234, 225], linha: [222, 217, 206], tinta: [24, 23, 20], mudo: [108, 103, 93], ok: "#1F8A5B", ruim: "#C94210" },
};

// O tema da imagem: o que a pessoa escolher na prévia; sem escolha, o do app agora.
export function temaDoApp() {
  return document.documentElement.getAttribute("data-tema") === "claro" ? "claro" : "escuro";
}
function paleta(nome) {
  const claro = nome === "claro";
  const T = TEMAS[claro ? "claro" : "escuro"];
  const m = calcularMarca(marcaEmUso(), claro);
  return {
    claro,
    bg: css(T.bg),
    quadro: css(T.quadro),
    quadro2: css(T.quadro2),
    linha: css(T.linha),
    tinta: css(T.tinta),
    mudo: css(T.mudo),
    ok: T.ok,
    ruim: T.ruim,
    marca: css(m.marca),
    marcaRgb: m.marca,
    sobre: css(m.sobre),
    sobreRgb: m.sobre,
    destaque: css(m.texto), // a cor da marca para números e textos sobre a folha
  };
}

// ---------- imagens ----------
function viaImg(src, anonimo = false) {
  return new Promise((resolve) => {
    const img = new Image();
    if (anonimo) img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}
// Foto de outro endereço (Storage): baixa como dado para dentro da página (pedido CORS sempre novo) e desenha de lá.
// Importante: se o aplicativo já mostrou essa mesma foto numa tag <img> comum, o navegador guarda a resposta SEM o
// cabeçalho de CORS, e um pedido com crossOrigin pegaria essa cópia e seria bloqueado. O fetch com cache "reload"
// ignora essa cópia, e a foto entra no card.
async function carregarImagem(src, falhas) {
  if (!src) return null;
  const local = /^(data:|blob:|\/(?!\/))/.test(src);
  if (local) {
    const img = await viaImg(src);
    if (!img) falhas.push(src);
    return img;
  }
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 15000);
  try {
    const r = await fetch(src, { mode: "cors", cache: "reload", credentials: "omit", signal: ctrl.signal });
    if (!r.ok) throw new Error(String(r.status));
    const url = URL.createObjectURL(await r.blob());
    const img = await viaImg(url);
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    if (img) return img;
    throw new Error("imagem inválida");
  } catch {
    // Segunda chance: a tag <img> com um endereço que o navegador ainda não guardou.
    const img = await viaImg(`${src}${src.includes("?") ? "&" : "?"}_cors=${Date.now()}`, true);
    if (!img) falhas.push(src);
    return img;
  } finally {
    clearTimeout(timer);
  }
}

// ---------- texto ----------
function fonte(ctx, px, peso, cond) {
  ctx.font = `${peso} ${px}px ${FAM}`;
  if ("fontStretch" in ctx) ctx.fontStretch = cond ? "condensed" : "normal";
}
function medir(ctx, s, px, peso = 800, cond = false) {
  fonte(ctx, px, peso, cond);
  return ctx.measureText(String(s)).width;
}
function cortar(ctx, texto, largura) {
  let t = String(texto ?? "");
  if (ctx.measureText(t).width <= largura) return t;
  while (t.length > 1 && ctx.measureText(`${t}…`).width > largura) t = t.slice(0, -1);
  return `${t}…`;
}
function txt(ctx, s, x, y, { px = 40, peso = 700, cor = "#FFF", al = "left", max = 0, cond = false, esp = 0 } = {}) {
  fonte(ctx, px, peso, cond);
  if ("letterSpacing" in ctx) ctx.letterSpacing = esp ? `${esp}px` : "0px";
  ctx.fillStyle = cor;
  ctx.textAlign = al;
  ctx.fillText(max ? cortar(ctx, s, max) : String(s ?? ""), x, y);
  if ("letterSpacing" in ctx) ctx.letterSpacing = "0px";
}
// Reduz o corpo do texto até caber na largura.
function pxQueCabe(ctx, s, pxMax, largura, peso = 800, cond = true) {
  let px = pxMax;
  while (px > 24 && medir(ctx, s, px, peso, cond) > largura) px -= 4;
  return px;
}
function linhasDe(ctx, texto, largura, px, peso, cond, max) {
  fonte(ctx, px, peso, cond);
  const palavras = String(texto || "").split(/\s+/).filter(Boolean);
  const linhas = [];
  let atual = "";
  for (const p of palavras) {
    const t = atual ? `${atual} ${p}` : p;
    if (ctx.measureText(t).width > largura && atual) {
      linhas.push(atual);
      atual = p;
    } else atual = t;
  }
  if (atual) linhas.push(atual);
  if (linhas.length > max) {
    linhas.length = max;
    linhas[max - 1] = `${linhas[max - 1].replace(/\s+\S*$/, "")}…`;
  }
  return linhas;
}
const numeroBR = (v) => Number(v || 0).toLocaleString("pt-BR");
const tempoCurto = (seg) => {
  const t = Math.max(0, Math.round(seg || 0));
  const h = Math.floor(t / 3600);
  const mm = Math.floor((t % 3600) / 60);
  const ss = t % 60;
  return h ? `${h}h${String(mm).padStart(2, "0")}` : `${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}`;
};

// ---------- formas ----------
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
}
function quadro(ctx, P, x, y, w, h, { fundo, raio = RAIO, borda = true } = {}) {
  ctx.fillStyle = fundo || P.quadro;
  rr(ctx, x, y, w, h, raio);
  ctx.fill();
  if (borda) {
    ctx.lineWidth = 2;
    ctx.strokeStyle = P.linha;
    rr(ctx, x + 1, y + 1, w - 2, h - 2, raio);
    ctx.stroke();
  }
}
function barra(ctx, P, x, y, w, h, pct, cor) {
  ctx.fillStyle = P.quadro2;
  rr(ctx, x, y, w, h, h / 2);
  ctx.fill();
  const v = Math.max(0, Math.min(100, Number(pct) || 0));
  if (v > 0) {
    ctx.fillStyle = cor || P.marca;
    rr(ctx, x, y, Math.max(h, (w * v) / 100), h, h / 2);
    ctx.fill();
  }
}
function chip(ctx, texto, x, y, { fundo = "rgba(0,0,0,0.2)", cor = "#FFF", px = 26, h = 58, al = "left", esp = 3 } = {}) {
  fonte(ctx, px, 800, false);
  if ("letterSpacing" in ctx) ctx.letterSpacing = `${esp}px`;
  const w = ctx.measureText(String(texto)).width + 48;
  const x0 = al === "center" ? x - w / 2 : al === "right" ? x - w : x;
  ctx.fillStyle = fundo;
  rr(ctx, x0, y, w, h, 18);
  ctx.fill();
  ctx.textAlign = "left";
  ctx.fillStyle = cor;
  ctx.fillText(String(texto), x0 + 24, y + h / 2 + px * 0.35);
  if ("letterSpacing" in ctx) ctx.letterSpacing = "0px";
  return w;
}
function triangulo(ctx, cx, cy, r, cima, cor) {
  ctx.fillStyle = cor;
  ctx.beginPath();
  if (cima) {
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx + r, cy + r * 0.8);
    ctx.lineTo(cx - r, cy + r * 0.8);
  } else {
    ctx.moveTo(cx, cy + r);
    ctx.lineTo(cx + r, cy - r * 0.8);
    ctx.lineTo(cx - r, cy - r * 0.8);
  }
  ctx.closePath();
  ctx.fill();
}
function estrela(ctx, cx, cy, r, cor) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const ang = (Math.PI / 5) * i - Math.PI / 2;
    const raio = i % 2 === 0 ? r : r * 0.45;
    ctx.lineTo(cx + Math.cos(ang) * raio, cy + Math.sin(ang) * raio);
  }
  ctx.closePath();
  ctx.fillStyle = cor;
  ctx.fill();
}
function cobrir(ctx, img, x, y, w, h) {
  const e = Math.max(w / img.width, h / img.height);
  const sw = w / e;
  const sh = h / e;
  ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, y, w, h);
}
// Foto do aluno em círculo (ou a inicial dele) com um anel fino.
function avatar(ctx, P, img, nome, cx, cy, r, anel) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  if (img) cobrir(ctx, img, cx - r, cy - r, r * 2, r * 2);
  else {
    ctx.fillStyle = P.quadro2;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    txt(ctx, String(nome || "A").trim().slice(0, 1).toUpperCase(), cx, cy + r * 0.34, { px: r * 1.05, peso: 800, cor: P.mudo, al: "center", cond: true });
  }
  ctx.restore();
  ctx.lineWidth = Math.max(3, r * 0.06);
  ctx.strokeStyle = anel || P.linha;
  ctx.beginPath();
  ctx.arc(cx, cy, r + ctx.lineWidth / 2, 0, Math.PI * 2);
  ctx.stroke();
}
// Foto do aluno em quadrado arredondado (ou a inicial).
function fotoQuadrada(ctx, P, img, nome, x, y, s, raio = 56) {
  ctx.save();
  rr(ctx, x, y, s, s, raio);
  ctx.clip();
  if (img) cobrir(ctx, img, x, y, s, s);
  else {
    ctx.fillStyle = P.quadro2;
    ctx.fillRect(x, y, s, s);
    txt(ctx, String(nome || "A").trim().slice(0, 1).toUpperCase(), x + s / 2, y + s * 0.67, { px: s * 0.55, peso: 800, cor: P.mudo, al: "center", cond: true });
  }
  ctx.restore();
}

// ---------- relevo do campo ----------
const RELEVO = new Map();
function desenharRelevo(ctx, L, h, cor) {
  const chave = "cartao";
  if (!RELEVO.has(chave)) RELEVO.set(chave, new Path2D(caminho(5, 420, 300)));
  const esc = Math.max(L / 420, h / 300);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, L, h);
  ctx.clip();
  ctx.translate((L - 420 * esc) / 2, (h - 300 * esc) / 2);
  ctx.scale(esc, esc);
  ctx.lineWidth = 1;
  ctx.lineCap = "round";
  ctx.strokeStyle = cor;
  ctx.stroke(RELEVO.get(chave));
  ctx.restore();
}

// ---------- a marca do personal ----------
const temPersonal = (id) => !!(id && (id.treinador || id.marca));
// Logo (inteira, num ladrilho branco), senão a foto (círculo), senão a inicial. `fundoIni` é a cor da bolinha da inicial.
function marcaVisual(ctx, img, id, cx, cy, r, { fundoIni, corIni, anel }) {
  if (img.marcaLogo) {
    ctx.fillStyle = "#FFFFFF";
    rr(ctx, cx - r, cy - r, r * 2, r * 2, r * 0.5);
    ctx.fill();
    const pad = r * 0.2;
    const e = Math.min((r * 2 - pad * 2) / img.marcaLogo.width, (r * 2 - pad * 2) / img.marcaLogo.height);
    ctx.drawImage(img.marcaLogo, cx - (img.marcaLogo.width * e) / 2, cy - (img.marcaLogo.height * e) / 2, img.marcaLogo.width * e, img.marcaLogo.height * e);
  } else if (img.avatar) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();
    cobrir(ctx, img.avatar, cx - r, cy - r, r * 2, r * 2);
    ctx.restore();
    ctx.lineWidth = 3;
    ctx.strokeStyle = anel;
    ctx.beginPath();
    ctx.arc(cx, cy, r + 1.5, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.fillStyle = fundoIni;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    txt(ctx, String(id.marca || id.treinador || "F").trim().slice(0, 1).toUpperCase(), cx, cy + r * 0.34, { px: r * 1.05, peso: 800, cor: corIni, al: "center", cond: true });
  }
}
function logoApp(ctx, img, cx, cy, r) {
  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  if (img.logo) ctx.drawImage(img.logo, cx - r * 0.86, cy - r * 0.86, r * 1.72, r * 1.72);
}

// ---------- moldura: campo, folha e assinatura ----------
const ALT_ASSINATURA = 148;
const MARGEM_BASE = 40;

function moldura(ctx, L, A, cartao, d, P, img) {
  const id = d.identidade || {};
  // fundo da imagem inteira = a folha
  ctx.fillStyle = P.bg;
  ctx.fillRect(0, 0, L, A);

  // título (grande, condensado, em caixa-alta) e a linha de apoio
  const titulo = String(cartao.titulo ? cartao.titulo(d) : cartao.cap).toUpperCase();
  const sub = cartao.sub ? cartao.sub(d) : "";
  const larg = L - 2 * M;
  const compacto = A < 1200;
  const pxMax = A >= 1800 ? 136 : A >= 1300 ? 100 : 92;
  // quadrado: o título cabe numa linha (reduz até 64); nos outros, até duas linhas
  const maxLinhas = compacto ? 1 : 2;
  let px = pxMax;
  let ls = [];
  for (; px >= (compacto ? 64 : 52); px -= 4) {
    ls = linhasDe(ctx, titulo, larg, px, 800, true, 9);
    if (ls.length <= maxLinhas) break;
  }
  if (ls.length > 2 || (compacto && ls.length > 2)) ls = linhasDe(ctx, titulo, larg, px, 800, true, 2);

  const yTopo = compacto ? 56 : 72;
  const rTile = compacto ? 40 : 46;
  const yTitulo0 = yTopo + rTile * 2 + (compacto ? 36 : 48) + px * 0.82;
  const yUltima = yTitulo0 + (ls.length - 1) * px * 1.02;
  const subPx = compacto ? 30 : 33;
  const yCampoFim = yUltima + (sub ? 22 + subPx + 6 : 0) + (compacto ? 60 : 72);

  // campo
  ctx.fillStyle = P.marca;
  ctx.fillRect(0, 0, L, yCampoFim);
  desenharRelevo(ctx, L, yCampoFim, css(P.sobreRgb, 0.17));
  // folha
  const yFolha = yCampoFim - 36;
  ctx.fillStyle = P.bg;
  rr(ctx, 0, yFolha, L, A - yFolha + RAIO_FOLHA, [RAIO_FOLHA, RAIO_FOLHA, 0, 0]);
  ctx.fill();

  // linha do topo: marca do personal à esquerda, tipo do card à direita
  const chipW = chip(ctx, cartao.cap.toUpperCase(), L - M, yTopo + rTile - 29, { fundo: css(P.sobreRgb, 0.14), cor: P.sobre, px: 24, h: 58, al: "right" });
  const principal = temPersonal(id) ? id.marca || id.treinador : "Foco Personal";
  const secundaria = temPersonal(id) ? (id.marca && id.treinador ? id.treinador : "Seu personal") : "Treino acompanhado";
  const cx = M + rTile;
  const cy = yTopo + rTile;
  if (temPersonal(id)) marcaVisual(ctx, img, id, cx, cy, rTile, { fundoIni: css(P.sobreRgb, 0.16), corIni: P.sobre, anel: css(P.sobreRgb, 0.4) });
  else logoApp(ctx, img, cx, cy, rTile);
  const tx = M + rTile * 2 + 24;
  const lim = L - M - chipW - 24 - tx;
  txt(ctx, principal.toUpperCase(), tx, cy - 4, { px: 32, peso: 800, cor: P.sobre, esp: 2, max: lim });
  txt(ctx, secundaria, tx, cy + 34, { px: 26, peso: 600, cor: css(P.sobreRgb, 0.75), max: lim });

  // título
  ls.forEach((l, i) => txt(ctx, l, M, yTitulo0 + i * px * 1.02, { px, peso: 800, cor: P.sobre, cond: true }));
  if (sub) txt(ctx, sub, M, yUltima + 24 + subPx, { px: subPx, peso: 600, cor: css(P.sobreRgb, 0.8), max: larg });

  // assinatura do personal
  assinatura(ctx, L, A, id, P, img);

  return { y: yFolha + 56, base: A - MARGEM_BASE - ALT_ASSINATURA - 32 };
}

function assinatura(ctx, L, A, id, P, img) {
  const x = M;
  const w = L - 2 * M;
  const y = A - MARGEM_BASE - ALT_ASSINATURA;
  quadro(ctx, P, x, y, w, ALT_ASSINATURA, { raio: 44 });
  const cy = y + ALT_ASSINATURA / 2;
  const r = 46;
  const personal = temPersonal(id);
  const duas = personal && img.avatar && img.marcaLogo;
  const ex = x + 26 + r;
  if (personal) {
    if (duas) marcaVisual(ctx, { avatar: img.avatar }, id, ex, cy, r, { fundoIni: P.marca, corIni: P.sobre, anel: P.linha });
    else marcaVisual(ctx, img, id, ex, cy, r, { fundoIni: P.marca, corIni: P.sobre, anel: P.linha });
  } else logoApp(ctx, img, ex, cy, r);
  const dirW = 150;
  if (duas) {
    ctx.fillStyle = "#FFFFFF";
    rr(ctx, x + w - 26 - 84, cy - 42, 84, 84, 24);
    ctx.fill();
    const e = Math.min(64 / img.marcaLogo.width, 64 / img.marcaLogo.height);
    ctx.drawImage(img.marcaLogo, x + w - 26 - 42 - (img.marcaLogo.width * e) / 2, cy - (img.marcaLogo.height * e) / 2, img.marcaLogo.width * e, img.marcaLogo.height * e);
  } else if (personal && img.logo) {
    // o crédito do app, discreto, no canto direito
    ctx.fillStyle = "#FFFFFF";
    rr(ctx, x + w - 26 - 64, cy - 32, 64, 64, 18);
    ctx.fill();
    ctx.drawImage(img.logo, x + w - 26 - 64 + 5, cy - 32 + 5, 54, 54);
  }
  const tx = ex + r + 28;
  const lim = x + w - (personal ? dirW : 26) - tx;
  const nome = id.treinador || id.marca || "Foco Personal";
  txt(ctx, personal ? "TREINE COM" : "TREINO ACOMPANHADO", tx, cy - 30, { px: 21, peso: 800, cor: P.destaque, esp: 4 });
  txt(ctx, nome, tx, cy + 16, { px: 44, peso: 800, cor: P.tinta, max: lim });
  txt(ctx, id.treinador && id.marca ? id.marca : personal ? "Personal trainer · Foco Personal" : "Seu treino, com foco", tx, cy + 52, { px: 25, peso: 600, cor: P.mudo, max: lim });
}

// ---------- peças de conteúdo ----------
function rotulo(ctx, P, texto, x, y, extra = {}) {
  txt(ctx, String(texto).toUpperCase(), x, y, { px: 24, peso: 800, cor: P.mudo, esp: 4, ...extra });
}
function numero(ctx, valor, x, y, px, cor, al = "left", max = 0) {
  const p = max ? pxQueCabe(ctx, String(valor), px, max, 800, true) : px;
  txt(ctx, valor, x, y, { px: p, peso: 800, cor, al, cond: true });
  return p;
}
// Quem treinou: foto, nome e uma linha de apoio.
function linhaAluno(c, sub, { compacta = false } = {}) {
  const { ctx, P, img, d } = c;
  const al = (d.identidade || {}).aluno;
  if (!al || !al.nome) return;
  const r = compacta || c.base - c.y < 560 ? 40 : 54;
  avatar(ctx, P, img.aluno, al.nome, c.x + r, c.y + r, r, P.linha);
  if (r < 50) {
    txt(ctx, sub ? `${al.nome} · ${sub}` : al.nome, c.x + r * 2 + 24, c.y + r + 12, { px: 36, peso: 800, cor: P.tinta, max: c.w - r * 2 - 24 });
  } else {
    txt(ctx, al.nome, c.x + r * 2 + 28, c.y + r - 2, { px: 44, peso: 800, cor: P.tinta, max: c.w - r * 2 - 28 });
    if (sub) txt(ctx, sub, c.x + r * 2 + 28, c.y + r + 38, { px: 28, peso: 600, cor: P.mudo, max: c.w - r * 2 - 28 });
  }
  c.y += r * 2 + (r < 50 ? 26 : 34);
}
// Uma fileira de quadros com número e legenda.
function grade(c, itens, { alt = 150, px = 70 } = {}) {
  const { ctx, P } = c;
  const gap = 20;
  const w = (c.w - gap * (itens.length - 1)) / itens.length;
  itens.forEach(([v, rot, cor], i) => {
    const x = c.x + i * (w + gap);
    quadro(ctx, P, x, c.y, w, alt);
    numero(ctx, String(v), x + 26, c.y + alt * 0.6, px, cor || P.tinta, "left", w - 52);
    txt(ctx, rot, x + 26, c.y + alt * 0.86, { px: 26, peso: 600, cor: P.mudo, max: w - 40 });
  });
  c.y += alt + gap;
}
// Tempo em cada zona de frequência cardíaca: barra proporcional e, abaixo, a legenda das cinco zonas.
function barraDeZonas(ctx, P, x, y, w, zonasSeg, { legenda = true, alt = 24 } = {}) {
  const z = (zonasSeg || [0, 0, 0, 0, 0]).map((v) => Math.max(0, Number(v) || 0));
  const total = z.reduce((a, b) => a + b, 0);
  ctx.save();
  rr(ctx, x, y, w, alt, alt / 2);
  ctx.clip();
  ctx.fillStyle = P.quadro2;
  ctx.fillRect(x, y, w, alt);
  if (total > 0) {
    let px = x;
    z.forEach((v, i) => {
      const lw = (v / total) * w;
      ctx.fillStyle = HR_ZONES[i].color;
      ctx.fillRect(px, y, lw, alt);
      px += lw;
    });
  }
  ctx.restore();
  if (!legenda) return alt;
  const col = w / 5;
  z.forEach((v, i) => {
    const cx = x + col * i + col / 2;
    txt(ctx, `Z${i + 1}`, cx, y + alt + 38, { px: 26, peso: 800, cor: HR_ZONES[i].color, al: "center", cond: true });
    txt(ctx, tempoCurto(v), cx, y + alt + 70, { px: 25, peso: 600, cor: P.mudo, al: "center" });
  });
  return alt + 84;
}

// ---------- os cartões ----------
const MEDALHA = { 1: "#F4BC12", 2: "#C9D0D8", 3: "#C98A4B" };
const TIERS = {
  bronze: { cor: "#C07A3D", texto: "#2B1708", nome: "BRONZE" },
  prata: { cor: "#C3CAD2", texto: "#1B2026", nome: "PRATA" },
  ouro: { cor: "#F4BC12", texto: "#2A1A00", nome: "OURO" },
  lenda: { cor: "#2B2824", texto: "#F2B705", nome: "LENDA" },
};
const NOMES_STATS = { CON: "Consistência", FOR: "Força", RES: "Resistência", INT: "Intensidade", DIS: "Disciplina", EVO: "Evolução" };

const CARTOES = {
  // ---- Card de atleta ----
  atleta: {
    cap: "Meu desempenho",
    titulo: (d) => d.nome || "Atleta",
    sub: (d) => `Nível ${d.nivelNumero} · ${d.nivelNome || ""}`,
    corpo(c) {
      const { ctx, L, d, P, img } = c;
      const tier = TIERS[d.tier] || TIERS.ouro;
      const livre = c.base - c.y;
      const compacto = livre < 640;
      const pxOvr = compacto ? 84 : 150;
      const S = compacto ? 190 : Math.min(300, Math.max(250, livre - 6 * 66 - 30));
      fotoQuadrada(ctx, P, img.fotos[0], d.nome, c.x, c.y, S);
      const tx = c.x + S + 36;
      rotulo(ctx, P, "Desempenho geral", tx, c.y + 32);
      const yOvr = c.y + 32 + pxOvr * 0.95;
      numero(ctx, String(d.ovr ?? 0), tx, yOvr, pxOvr, P.destaque, "left", L - M - tx);
      const wChip = chip(ctx, tier.nome, tx, Math.min(yOvr + 24, c.y + S - 58), { fundo: tier.cor, cor: tier.texto, px: 26, h: 58 });
      txt(ctx, `${numeroBR(d.xp)} XP`, tx + wChip + 22, Math.min(yOvr + 24, c.y + S - 58) + 40, { px: 30, peso: 700, cor: P.mudo, max: L - M - tx - wChip - 22 });
      c.y += S + 32;
      const stats = (d.stats || []).slice(0, 6);
      const colunas = compacto ? 2 : 1;
      const linhas = Math.ceil(stats.length / colunas);
      const rh = Math.max(54, Math.min(86, (c.base - c.y) / Math.max(1, linhas)));
      const wc = (c.w - (colunas - 1) * 40) / colunas;
      stats.forEach((s, i) => {
        const col = colunas === 2 ? i % 2 : 0;
        const lin = colunas === 2 ? Math.floor(i / 2) : i;
        const x = c.x + col * (wc + 40);
        const yy = c.y + lin * rh;
        txt(ctx, NOMES_STATS[s.sigla] || s.sigla, x, yy + rh * 0.5, { px: Math.min(colunas === 2 ? 28 : 32, rh * 0.5), peso: 700, cor: P.tinta, max: wc * 0.48 });
        const bx = x + wc * (colunas === 2 ? 0.52 : 0.46);
        const bw = wc * (colunas === 2 ? 0.3 : 0.4);
        barra(ctx, P, bx, yy + rh * 0.5 - 12, bw, 16, s.valor, P.marca);
        numero(ctx, String(s.valor), x + wc, yy + rh * 0.62, Math.min(46, rh * 0.6), P.destaque, "right");
      });
    },
  },

  // ---- Treino concluído ----
  treino: {
    cap: "Treino concluído",
    titulo: (d) => d.titulo || "Treino de hoje",
    sub: () => "Feito. Um treino a mais na conta.",
    corpo(c) {
      const { ctx, d, P } = c;
      linhaAluno(c, d.duracao ? `treinou ${d.duracao}` : "");
      const livre = c.base - c.y;
      const br = d.bracelete && (d.bracelete.avgBpm || d.bracelete.calorias || d.bracelete.duracaoSeg) ? d.bracelete : null;
      const lista = (d.exercicios || []).map((e) => (typeof e === "string" ? { nome: e, volume: 0 } : e));
      // orçamento de altura: o essencial (número principal e trio) sempre entra; o resto, conforme couber
      const altTrio = livre < 520 ? 120 : 140;
      let usado = 150 + 20 + altTrio + 20;
      const com = { br: false, zonas: false, legenda: false, parciais: 0 };
      if (br && livre - usado >= 44 + 110 + 20) {
        com.br = true;
        usado += 44 + 110 + 20;
        if (livre - usado >= 56) {
          com.zonas = true;
          usado += 56;
          if (livre - usado >= 70) {
            com.legenda = true;
            usado += 70;
          }
        }
      }
      if (lista.length >= 2 && livre - usado >= 48 + 2 * 76) {
        com.parciais = Math.min(lista.length, 6, Math.floor((livre - usado - 48) / 76));
        usado += 48 + com.parciais * 76;
      }
      const hh = Math.min(290, 150 + Math.max(0, livre - usado));
      const vol = d.volume ? Math.round(d.volume).toLocaleString("pt-BR") : String(d.series ?? "—");
      quadro(ctx, P, c.x, c.y, c.w, hh);
      rotulo(ctx, P, d.volume ? "Quilos levantados" : "Séries feitas", c.x + 36, c.y + 56);
      numero(ctx, vol, c.x + 36, c.y + hh - 34, hh - 100, P.destaque, "left", c.w - 72);
      c.y += hh + 20;
      grade(c, [
        [d.series ?? "—", d.previstas ? `séries de ${d.previstas}` : "séries"],
        [d.duracao || "—", "de treino"],
        [d.xp != null ? `+${d.xp}` : "—", "XP"],
      ], { alt: altTrio, px: 62 });
      if (com.br) {
        rotulo(ctx, P, "Com bracelete", c.x, c.y + 20);
        c.y += 44;
        grade(c, [[br.avgBpm ?? "—", "bpm médio"], [br.maxBpm ?? "—", "bpm máximo"], [br.calorias ?? "—", "kcal"]], { alt: 110, px: 56 });
        if (com.zonas) c.y += barraDeZonas(ctx, P, c.x, c.y + 4, c.w, br.zonasSeg, { legenda: com.legenda, alt: 20 }) + 32;
      }
      if (com.parciais) {
        rotulo(ctx, P, "Parciais por exercício", c.x, c.y + 20);
        c.y += 48;
        const mostrar = lista.slice(0, com.parciais);
        const maior = Math.max(...mostrar.map((e) => e.volume || 0), 1);
        const alt = 76;
        mostrar.forEach((e, i) => {
          const yy = c.y + i * alt;
          txt(ctx, `${i + 1}`, c.x, yy + alt * 0.5, { px: 32, peso: 800, cor: P.destaque, cond: true });
          txt(ctx, e.nome, c.x + 48, yy + alt * 0.4, { px: 30, peso: 700, cor: P.tinta, max: c.w - 330 });
          const bw = e.volume ? Math.max(40, (e.volume / maior) * (c.w - 48 - 220)) : c.w - 48 - 220;
          barra(ctx, P, c.x + 48, yy + alt * 0.58, bw, 12, 100, P.marca);
          if (e.volume) txt(ctx, `${numeroBR(Math.round(e.volume))} kg`, c.x + c.w, yy + alt * 0.5, { px: 30, peso: 800, cor: P.tinta, al: "right" });
        });
      }
    },
  },

  // ---- Semana ----
  semana: {
    cap: "Minha semana",
    titulo: (d) => (d.semanasSeguidas > 0 ? `${d.semanasSeguidas} ${d.semanasSeguidas === 1 ? "semana seguida" : "semanas seguidas"}` : `${d.diasSemana} ${d.diasSemana === 1 ? "dia" : "dias"} de treino`),
    sub: (d) => d.titulo || "",
    corpo(c) {
      const { ctx, d, P } = c;
      linhaAluno(c, "");
      const dias = d.dias && d.dias.length === 7 ? d.dias : [];
      if (dias.length) {
        rotulo(ctx, P, "Esta semana", c.x, c.y + 22);
        c.y += 44;
        const gap = 14;
        const w = (c.w - gap * 6) / 7;
        const h = Math.min(190, Math.max(130, (c.base - c.y) * 0.3));
        dias.forEach((dia, i) => {
          const x = c.x + i * (w + gap);
          ctx.fillStyle = dia.treinou ? P.marca : P.quadro;
          rr(ctx, x, c.y, w, h, 30);
          ctx.fill();
          if (!dia.treinou) {
            ctx.lineWidth = dia.hoje ? 4 : 2;
            ctx.strokeStyle = dia.hoje ? P.destaque : P.linha;
            rr(ctx, x + 1, c.y + 1, w - 2, h - 2, 30);
            ctx.stroke();
          }
          txt(ctx, dia.rotulo, x + w / 2, c.y + 50, { px: 30, peso: 800, cor: dia.treinou ? P.sobre : dia.hoje ? P.destaque : P.mudo, al: "center" });
          if (dia.treinou) {
            ctx.strokeStyle = P.sobre;
            ctx.lineWidth = 9;
            ctx.lineCap = "round";
            ctx.lineJoin = "round";
            const cy = c.y + h * 0.68;
            ctx.beginPath();
            ctx.moveTo(x + w / 2 - 16, cy);
            ctx.lineTo(x + w / 2 - 4, cy + 13);
            ctx.lineTo(x + w / 2 + 18, cy - 14);
            ctx.stroke();
          }
        });
        c.y += h + 36;
      }
      const pct = d.meta ? Math.min(100, Math.round((d.diasSemana / d.meta) * 100)) : 0;
      const hq = 170;
      quadro(ctx, P, c.x, c.y, c.w, hq);
      rotulo(ctx, P, "Meta da semana", c.x + 36, c.y + 54);
      numero(ctx, `${d.diasSemana}/${d.meta}`, c.x + 36, c.y + 128, 84, P.destaque);
      txt(ctx, d.diasSemana >= d.meta ? "Meta batida" : `Faltam ${Math.max(0, d.meta - d.diasSemana)}`, c.x + c.w - 36, c.y + 60, { px: 28, peso: 700, cor: P.mudo, al: "right" });
      barra(ctx, P, c.x + c.w * 0.42, c.y + 100, c.w * 0.58 - 36, 22, pct, P.marca);
      c.y += hq + 20;
      if (c.base - c.y > 150) grade(c, [[d.totalSessoes ?? 0, "treinos no total"], [d.semanasSeguidas ?? 0, d.semanasSeguidas === 1 ? "semana seguida" : "semanas seguidas"]], { alt: 140, px: 64 });
    },
  },

  // ---- Recorde pessoal ----
  recorde: {
    cap: "Novo recorde",
    titulo: (d) => d.exercicio || "Recorde",
    sub: () => "Recorde pessoal batido",
    corpo(c) {
      const { ctx, d, P } = c;
      linhaAluno(c, "");
      const livre = c.base - c.y;
      const hh = Math.min(520, Math.max(300, livre - (d.delta ? 120 : 20)));
      quadro(ctx, P, c.x, c.y, c.w, hh);
      // medalha chapada: um círculo na cor da marca com a estrela
      const r = 62;
      ctx.fillStyle = P.marca;
      ctx.beginPath();
      ctx.arc(c.x + 36 + r, c.y + 36 + r, r, 0, Math.PI * 2);
      ctx.fill();
      estrela(ctx, c.x + 36 + r, c.y + 36 + r + 2, r * 0.56, P.sobre);
      rotulo(ctx, P, "Nova marca", c.x + 36 + r * 2 + 28, c.y + 36 + r - 6);
      if (d.detalhe) txt(ctx, d.detalhe, c.x + 36 + r * 2 + 28, c.y + 36 + r + 38, { px: 32, peso: 600, cor: P.tinta, max: c.w - (36 + r * 2 + 28) - 36 });
      const val = String(d.valor);
      const unidade = d.unidade || "";
      const wUn = unidade ? medir(ctx, unidade, 70, 800, true) + 24 : 0;
      const px = pxQueCabe(ctx, val, Math.min(300, hh - 36 - r * 2 - 60), c.w - 72 - wUn, 800, true);
      const yv = c.y + hh - 44;
      numero(ctx, val, c.x + 36, yv, px, P.destaque);
      if (unidade) txt(ctx, unidade, c.x + 36 + medir(ctx, val, px, 800, true) + 24, yv, { px: Math.min(70, px * 0.4), peso: 800, cor: P.tinta, cond: true });
      c.y += hh + 24;
      if (d.delta) chip(ctx, `▲ ${d.delta}`, c.x, c.y, { fundo: P.marca, cor: P.sobre, px: 32, h: 68, esp: 1 });
    },
  },

  // ---- Antes e depois ----
  comparativo: {
    cap: "Transformação",
    titulo: (d) => d.titulo || "Minha evolução",
    sub: (d) => d.posicao || "",
    corpo(c) {
      const { ctx, d, o, P, img } = c;
      const temVar = d.variacoes && d.variacoes.length && !o.ocultar;
      const alt = Math.min(c.base - c.y - (temVar ? 170 : 0), 900);
      const gap = 20;
      const w = (c.w - gap) / 2;
      [0, 1].forEach((i) => {
        const x = c.x + i * (w + gap);
        ctx.save();
        rr(ctx, x, c.y, w, alt, 44);
        ctx.clip();
        if (img.fotos[i]) cobrir(ctx, img.fotos[i], x, c.y, w, alt);
        else {
          ctx.fillStyle = P.quadro2;
          ctx.fillRect(x, c.y, w, alt);
          txt(ctx, "Sem foto", x + w / 2, c.y + alt / 2, { px: 30, peso: 600, cor: P.mudo, al: "center" });
        }
        ctx.restore();
        ctx.lineWidth = 2;
        ctx.strokeStyle = P.linha;
        rr(ctx, x + 1, c.y + 1, w - 2, alt - 2, 44);
        ctx.stroke();
        const rot = i === 0 ? "ANTES" : "DEPOIS";
        const data = (i === 0 ? d.antes : d.depois)?.data || "";
        chip(ctx, `${rot}${data ? `  ${data}` : ""}`, x + 20, c.y + alt - 78, { fundo: i === 0 ? "rgba(20,18,14,0.78)" : css(P.marcaRgb), cor: i === 0 ? "#FFFFFF" : P.sobre, px: 24, h: 54, esp: 2 });
      });
      c.y += alt + 28;
      if (temVar) {
        grade(c, d.variacoes.slice(0, 3).map((v) => [v.valor, String(v.rotulo)]), { alt: 130, px: 58 });
      }
    },
  },

  // ---- Avaliação ----
  avaliacao: {
    cap: "Avaliação física",
    titulo: (d) => d.titulo || "Avaliação",
    sub: (d) => d.subtitulo || "",
    corpo(c) {
      const { ctx, d, o, P } = c;
      linhaAluno(c, "", { compacta: true });
      if (d.destaque) {
        const hh = Math.min(230, Math.max(150, (c.base - c.y) * 0.24));
        quadro(ctx, P, c.x, c.y, c.w, hh);
        rotulo(ctx, P, d.destaque.rotulo, c.x + 36, c.y + 54, { max: c.w - 72 });
        numero(ctx, String(d.destaque.valor), c.x + 36, c.y + hh - 32, hh - 96, P.destaque, "left", c.w - 72);
        c.y += hh + 22;
      }
      if (o.ocultar) {
        const melhoraram = (d.linhas || []).filter((l) => l.bom === true).length;
        quadro(ctx, P, c.x, c.y, c.w, 200);
        txt(ctx, melhoraram ? `${melhoraram} ${melhoraram === 1 ? "indicador melhorou" : "indicadores melhoraram"}` : "Avaliação feita", c.x + 36, c.y + 92, { px: 52, peso: 800, cor: P.tinta, cond: true, max: c.w - 72 });
        txt(ctx, "desde a avaliação anterior", c.x + 36, c.y + 146, { px: 30, peso: 500, cor: P.mudo });
        return;
      }
      const linhas = (d.linhas || []).slice(0, Math.max(3, Math.floor((c.base - c.y - 8) / 74)));
      const rh = Math.min(92, (c.base - c.y - 8) / Math.max(1, linhas.length));
      quadro(ctx, P, c.x, c.y, c.w, rh * linhas.length + 8, { raio: 36 });
      linhas.forEach((l, i) => {
        const yy = c.y + 4 + i * rh;
        if (i > 0) {
          ctx.fillStyle = P.linha;
          ctx.fillRect(c.x + 32, yy, c.w - 64, 2);
        }
        txt(ctx, l.rotulo, c.x + 36, yy + rh * 0.62, { px: 32, peso: 600, cor: P.mudo, max: c.w * 0.42 });
        let xd = c.x + c.w - 36;
        txt(ctx, l.valor, xd, yy + rh * 0.64, { px: 40, peso: 800, cor: P.tinta, al: "right", max: c.w * 0.3 });
        if (l.delta) {
          const cor = l.bom === false ? P.ruim : l.bom === true ? P.ok : P.mudo;
          const td = String(Math.abs(l.delta)).replace(".", ",");
          xd -= Math.min(medir(ctx, l.valor, 40, 800, false), c.w * 0.3) + 34;
          txt(ctx, td, xd, yy + rh * 0.62, { px: 32, peso: 800, cor, al: "right" });
          triangulo(ctx, xd - medir(ctx, td, 32, 800, false) - 22, yy + rh * 0.5, 11, l.delta > 0, cor);
        }
      });
    },
  },

  // ---- Relatório do período ----
  relatorio: {
    cap: "Relatório",
    titulo: (d) => d.titulo || "Relatório",
    sub: (d) => d.subtitulo || "",
    corpo(c) {
      const { ctx, d, o, P } = c;
      linhaAluno(c, "", { compacta: true });
      const livre = () => c.base - c.y;
      const hh = Math.min(300, Math.max(190, livre() * 0.28));
      quadro(ctx, P, c.x, c.y, c.w, hh);
      rotulo(ctx, P, d.legenda || "", c.x + 36, c.y + 58, { max: c.w - 72 });
      numero(ctx, String(d.grande ?? "—"), c.x + 36, c.y + hh - 36, hh - 100, P.destaque, "left", c.w - 72);
      c.y += hh + 20;
      if (d.numeros && d.numeros.length && !o.ocultar) {
        grade(c, d.numeros.slice(0, 3).map((n) => [n.valor, n.rotulo]), { alt: livre() > 560 ? 140 : 120, px: 58 });
      }
      if (d.barras && d.barras.length && livre() > 300) {
        const altMax = Math.max(100, Math.min(260, livre() - 170 - (d.linhas && d.linhas.length ? 90 : 0)));
        quadro(ctx, P, c.x, c.y, c.w, altMax + 90);
        const n = d.barras.length;
        const gap = 18;
        const bw = (c.w - 72 - (n - 1) * gap) / n;
        const maior = Math.max(...d.barras.map((b) => b.valor), 1);
        d.barras.forEach((b, i) => {
          const hb = Math.max(14, (b.valor / maior) * altMax);
          ctx.fillStyle = b.destaque ? P.marca : P.quadro2;
          rr(ctx, c.x + 36 + i * (bw + gap), c.y + 28 + altMax - hb, bw, hb, 16);
          ctx.fill();
          txt(ctx, b.rotulo, c.x + 36 + i * (bw + gap) + bw / 2, c.y + 28 + altMax + 40, { px: 26, peso: 700, cor: b.destaque ? P.tinta : P.mudo, al: "center", max: bw + 10 });
        });
        c.y += altMax + 90 + 20;
      }
      const blocos = (d.blocos || []).filter((b) => b.itens && b.itens.length);
      if (blocos.length && !o.ocultar) {
        for (const b of blocos) {
          const espaco = livre() - 70;
          const rh = 62;
          const itens = b.itens.slice(0, Math.floor(espaco / rh));
          if (!itens.length) break;
          rotulo(ctx, P, b.titulo, c.x, c.y + 24);
          c.y += 40;
          itens.forEach((it) => {
            txt(ctx, it.rotulo, c.x, c.y + 40, { px: 30, peso: 600, cor: P.mudo, max: c.w * 0.55 });
            txt(ctx, it.valor, c.x + c.w, c.y + 40, { px: 32, peso: 800, cor: it.bom === false ? P.ruim : it.bom === true ? P.ok : P.tinta, al: "right", max: c.w * 0.4 });
            c.y += rh;
          });
          c.y += 14;
        }
      }
      const linhas = (d.linhas || []).slice(0, 3);
      linhas.forEach((l) => {
        if (livre() < 56) return;
        txt(ctx, `• ${l}`, c.x, c.y + 40, { px: 32, peso: 700, cor: P.tinta, max: c.w });
        c.y += 56;
      });
    },
  },

  // ---- Resultado do cardio com bracelete (um aluno) ----
  cardio: {
    cap: "Cardio com bracelete",
    titulo: (d) => d.titulo || "Cardio",
    sub: (d) => d.quando || "",
    corpo(c) {
      const { ctx, d, P, img } = c;
      const gam = d.gamificacao !== false;
      const al = (d.identidade || {}).aluno;
      // o aluno: foto, nome e a posição na aula (quando houve aula)
      const r = 60;
      const ouro = d.posicao ? MEDALHA[d.posicao] || P.marca : P.linha;
      avatar(ctx, P, img.fotos[0] || (al ? img.aluno : null), d.nome || al?.nome, c.x + r, c.y + r, r, ouro);
      const tx = c.x + r * 2 + 28;
      txt(ctx, String(d.nome || al?.nome || "Aluno"), tx, c.y + r - 2, { px: 50, peso: 800, cor: P.tinta, max: c.w - r * 2 - 28 });
      const sub = gam && d.posicao ? `${d.posicao}º lugar${d.participantes ? ` entre ${d.participantes}` : ""}` : d.quando || "Treino individual";
      txt(ctx, sub, tx, c.y + r + 40, { px: 30, peso: 700, cor: d.posicao && gam ? ouro : P.mudo, max: c.w - r * 2 - 28 });
      c.y += r * 2 + 34;
      const grande = gam && d.xp != null ? [`+${d.xp}`, "XP ganho"] : [String(d.calorias ?? 0), "kcal gastas"];
      const hh = Math.min(260, Math.max(170, (c.base - c.y) * 0.34));
      quadro(ctx, P, c.x, c.y, c.w, hh);
      rotulo(ctx, P, grande[1], c.x + 36, c.y + 58);
      numero(ctx, grande[0], c.x + 36, c.y + hh - 36, hh - 100, P.destaque, "left", c.w - 72);
      c.y += hh + 20;
      grade(c, [[d.calorias ?? 0, "kcal"], [d.avgBpm ?? "—", "bpm médio"], [d.maxBpm ?? "—", "bpm máximo"]], { alt: 130, px: 60 });
      rotulo(ctx, P, `Tempo nas zonas · ${tempoCurto(d.duracaoSeg)}`, c.x, c.y + 24);
      c.y += 46;
      c.y += barraDeZonas(ctx, P, c.x, c.y, c.w, d.zonasSeg, { legenda: c.base - c.y > 150 }) + 12;
      if (d.meta && c.y + 62 < c.base + 20) chip(ctx, d.meta, c.x, c.y, { fundo: P.quadro2, cor: P.tinta, px: 26, h: 58, esp: 0 });
    },
  },

  // ---- Resultado da aula ao vivo: todos os participantes ----
  aula: {
    cap: "Aula ao vivo",
    titulo: (d) => d.titulo || "Aula ao vivo",
    sub: (d) => d.quando || "",
    corpo(c) {
      const { ctx, d, P, img } = c;
      const gam = d.gamificacao !== false;
      const lista = (d.ranking || []).map((p, i) => ({ ...p, foto: img.fotos[i] || null }));
      if (!d.semTotais) {
        grade(c, [
          [lista.length, lista.length === 1 ? "aluno" : "alunos"],
          [d.calorias ?? 0, "kcal da turma"],
          gam ? [d.xp ?? 0, "XP gerado"] : [tempoCurto(d.duracaoSeg), "de aula"],
        ], { alt: 124, px: 58 });
      }
      if (d.meta) {
        chip(ctx, d.meta, c.x, c.y, { fundo: P.quadro2, cor: P.tinta, px: 26, h: 54, esp: 0 });
        c.y += 54 + 22;
      }
      if (!lista.length) {
        txt(ctx, "Ninguém teve a frequência registrada nesta aula.", c.x + c.w / 2, c.y + 100, { px: 32, peso: 600, cor: P.mudo, al: "center", max: c.w });
        return;
      }
      const top = gam ? lista.slice(0, 3) : [];
      const resto = gam ? lista.slice(3) : lista;
      if (top.length) {
        const rBase = Math.round(Math.min(c.A >= 1800 ? 150 : 100, Math.max(60, (c.base - c.y) * (resto.length ? 0.19 : 0.28))));
        const ordem = top.length === 3 ? [top[1], top[0], top[2]] : top.length === 2 ? [top[1], top[0]] : [top[0]];
        const col = c.w / Math.max(ordem.length, 3);
        const cy0 = c.y + rBase * 1.2 + 8;
        ordem.forEach((p, i) => {
          const centro = top.length === 1 ? c.x + c.w / 2 : c.x + col * (i + (3 - ordem.length) / 2) + col / 2;
          const primeiro = p.posicao === 1;
          const r = primeiro ? rBase * 1.15 : rBase * 0.9;
          const cy = primeiro ? cy0 - rBase * 0.1 : cy0 + rBase * 0.12;
          avatar(ctx, P, p.foto, p.nome, centro, cy, r, MEDALHA[p.posicao] || P.marca);
          ctx.fillStyle = MEDALHA[p.posicao] || P.marca;
          ctx.beginPath();
          ctx.arc(centro + r * 0.78, cy + r * 0.78, 25, 0, Math.PI * 2);
          ctx.fill();
          txt(ctx, String(p.posicao), centro + r * 0.78, cy + r * 0.78 + 10, { px: 30, peso: 800, cor: "#1B1405", al: "center", cond: true });
          txt(ctx, String(p.nome || "Aluno").split(/\s+/)[0], centro, cy + r + 42, { px: 30, peso: 800, cor: P.tinta, al: "center", max: col - 12 });
          txt(ctx, `${p.xp} XP`, centro, cy + r + 78, { px: 28, peso: 800, cor: P.destaque, al: "center" });
        });
        c.y = cy0 + rBase * 1.15 + 96;
      }
      if (resto.length) {
        const altL = 72;
        const linhasMax = Math.max(1, Math.floor((c.base - c.y) / altL));
        const cabem = Math.min(resto.length, linhasMax * 2);
        const mostrados = resto.length > cabem ? resto.slice(0, cabem - 1) : resto.slice(0, cabem);
        const extra = resto.length - mostrados.length;
        const itens = extra > 0 ? [...mostrados, { extra }] : mostrados;
        const wC = (c.w - 20) / 2;
        const porColuna = Math.ceil(itens.length / 2);
        itens.forEach((p, i) => {
          const col = Math.floor(i / porColuna);
          const lin = i % porColuna;
          const x = c.x + col * (wC + 20);
          const yy = c.y + lin * altL;
          quadro(ctx, P, x, yy, wC, altL - 10, { raio: 24 });
          const meio = yy + (altL - 10) / 2;
          if (p.extra) {
            txt(ctx, `+${p.extra} ${p.extra === 1 ? "aluno" : "alunos"}`, x + wC / 2, meio + 10, { px: 28, peso: 700, cor: P.mudo, al: "center" });
            return;
          }
          const ra = (altL - 10) * 0.34;
          if (gam) txt(ctx, `${p.posicao}`, x + 22, meio + 10, { px: 28, peso: 800, cor: P.destaque, cond: true });
          avatar(ctx, P, p.foto, p.nome, x + (gam ? 84 : 48), meio, ra, P.linha);
          const nx = x + (gam ? 84 : 48) + ra + 14;
          txt(ctx, String(p.nome || "Aluno").split(/\s+/)[0], nx, meio + 10, { px: 27, peso: 700, cor: P.tinta, max: wC - (nx - x) - 120 });
          txt(ctx, gam ? `${p.xp} XP` : `${p.calorias || 0} kcal`, x + wC - 18, meio + 10, { px: 26, peso: 800, cor: P.destaque, al: "right" });
        });
      }
    },
  },

  // ---- Agenda presencial: quem treinou no dia, com a foto de cada aluno ----
  agenda: {
    cap: "Agenda do dia",
    titulo: (d) => new Date(`${d.dia}T12:00:00`).toLocaleDateString("pt-BR", { weekday: "long" }),
    sub: (d) => new Date(`${d.dia}T12:00:00`).toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" }),
    corpo(c) {
      const { ctx, d, P, img } = c;
      const alunos = (d.alunos || []).slice(0, 24);
      const extra = (d.alunos || []).length - alunos.length;
      const n = alunos.length + (extra > 0 ? 1 : 0);
      const qtd = (d.alunos || []).length;
      chip(ctx, `${qtd} ${qtd === 1 ? "aluno treinou" : "alunos treinaram"}`.toUpperCase(), c.x, c.y, { fundo: P.marca, cor: P.sobre, px: 26, h: 60, esp: 2 });
      c.y += 60 + 34;
      const largura = c.w;
      const altura = c.base - c.y;
      const gap = 24;
      const rot = 44;
      let melhor = { tam: 0, cols: 1 };
      for (let cols = 1; cols <= 6; cols += 1) {
        const linhas = Math.ceil(Math.max(n, 1) / cols);
        const tam = Math.min((largura - (cols - 1) * gap) / cols, (altura - linhas * rot - (linhas - 1) * gap) / linhas, 420);
        if (tam > melhor.tam) melhor = { tam, cols };
      }
      const { tam, cols } = melhor;
      const linhas = Math.ceil(Math.max(n, 1) / cols);
      const alto = linhas * (tam + rot) + (linhas - 1) * gap;
      const y0 = c.y + Math.max(0, (altura - alto) / 2);
      for (let i = 0; i < n; i += 1) {
        const lin = Math.floor(i / cols);
        const naLinha = Math.min(cols, n - lin * cols);
        const col = i % cols;
        const x0 = c.x + (largura - (naLinha * tam + (naLinha - 1) * gap)) / 2 + col * (tam + gap);
        const yy = y0 + lin * (tam + rot + gap);
        const mais = i >= alunos.length;
        if (mais) {
          quadro(ctx, P, x0, yy, tam, tam, { raio: tam * 0.24 });
          txt(ctx, `+${extra + 1}`, x0 + tam / 2, yy + tam / 2 + tam * 0.12, { px: tam * 0.38, peso: 800, cor: P.tinta, al: "center", cond: true });
        } else fotoQuadrada(ctx, P, img.fotos[i], alunos[i].nome, x0, yy, tam, tam * 0.24);
        if (!mais) {
          ctx.lineWidth = 3;
          ctx.strokeStyle = P.linha;
          rr(ctx, x0, yy, tam, tam, tam * 0.24);
          ctx.stroke();
        }
        const primeiro = mais ? "e mais" : String((alunos[i].nome || "Aluno").split(/\s+/)[0]);
        txt(ctx, primeiro, x0 + tam / 2, yy + tam + 34, { px: Math.max(24, Math.min(34, tam * 0.15)), peso: 700, cor: P.tinta, al: "center", max: tam + gap - 6 });
      }
    },
  },
};

async function desenhar(tipo, dados, { formato = "feed", ocultar = false, semFotos = false, tema } = {}) {
  const f = FORMATOS_IMAGEM.find((x) => x.id === formato) || FORMATOS_IMAGEM[0];
  const L = f.largura;
  const A = f.altura;
  const cartao = CARTOES[tipo];
  if (!cartao) throw new Error("Tipo de imagem desconhecido");
  try {
    await Promise.all([document.fonts.load(`800 40px ${FAM}`), document.fonts.load(`600 40px ${FAM}`), document.fonts.load(`700 40px ${FAM}`)]);
  } catch {
    /* sem a fonte da marca o desenho usa a do sistema */
  }
  const P = paleta(tema || temaDoApp());
  const canvas = document.createElement("canvas");
  canvas.width = L;
  canvas.height = A;
  const ctx = canvas.getContext("2d");

  const id = dados.identidade || {};
  const falhas = [];
  const [logo, avatarPersonal, marcaLogo, alunoFoto, fotos] = await Promise.all([
    carregarImagem("/logo.png", []),
    semFotos ? null : carregarImagem(id.fotoUrl, falhas),
    semFotos ? null : carregarImagem(id.logoUrl, falhas),
    semFotos ? null : carregarImagem(id.aluno?.fotoUrl, falhas),
    Promise.all((dados.fotos || []).map((u) => (semFotos ? null : carregarImagem(u, falhas)))),
  ]);
  const img = { fotos, logo, avatar: avatarPersonal, marcaLogo, aluno: alunoFoto };

  const { y, base } = moldura(ctx, L, A, cartao, dados, P, img);
  cartao.corpo({ ctx, L, A, d: dados, o: { ocultar }, P, img, x: M, w: L - 2 * M, y, base });

  const blob = await new Promise((resolve, reject) => {
    try {
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Imagem não gerada"))), "image/png");
    } catch (err) {
      reject(err);
    }
  });
  return { blob, fotosOmitidas: falhas.length > 0 };
}

// Gera o PNG. Se alguma foto não puder entrar (bloqueio do navegador ou do servidor), o card sai igual e `fotosOmitidas` avisa.
export async function gerarImagem(tipo, dados, opcoes = {}) {
  try {
    return await desenhar(tipo, dados, opcoes);
  } catch (err) {
    const temFoto = (dados.fotos && dados.fotos.some(Boolean)) || (dados.identidade && (dados.identidade.fotoUrl || dados.identidade.logoUrl || dados.identidade.aluno?.fotoUrl));
    if (opcoes.semFotos || !temFoto) throw err;
    const r = await desenhar(tipo, dados, { ...opcoes, semFotos: true });
    return { ...r, fotosOmitidas: true };
  }
}

// Abre o menu de compartilhar do aparelho; sem ele, baixa o arquivo. Devolve "compartilhado", "baixado" ou "cancelado".
export async function entregarImagem(blob, nomeArquivo, titulo) {
  const arquivo = new File([blob], nomeArquivo, { type: "image/png" });
  if (navigator.canShare && navigator.canShare({ files: [arquivo] })) {
    try {
      await navigator.share({ files: [arquivo], title: titulo });
      return "compartilhado";
    } catch (err) {
      if (err && err.name === "AbortError") return "cancelado";
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nomeArquivo;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  return "baixado";
}

// Quem aparece no rodapé: o personal do aluno. A foto e o nome do próprio aluno também vão no card.
export const identidadeDoAluno = (aluno) => ({
  treinador: aluno?.treinadorNome || null,
  marca: aluno?.marca || null,
  fotoUrl: aluno?.treinadorFotoUrl || null,
  logoUrl: aluno?.treinadorLogoUrl || null,
  aluno: aluno?.nome ? { nome: aluno.nome, fotoUrl: aluno.fotoUrl || null } : null,
});

// O mesmo para quem é o próprio personal (ele gera cartões com a marca dele).
export const identidadeDoPersonal = (t) => ({ treinador: t?.nome || null, marca: t?.marca || null, fotoUrl: t?.fotoUrl || null, logoUrl: t?.logoUrl || null });
