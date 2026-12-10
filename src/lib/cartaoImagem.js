// Gerador de imagens para compartilhar (Instagram, WhatsApp, stories): card de atleta no estilo dos cards de
// jogo, treino no estilo dos apps de corrida, recorde, semana, antes e depois, avaliação e relatório.
// Tudo é desenhado no próprio aparelho, na cor da marca do personal, com o nome e a foto dele no rodapé.
// Nada sai do aparelho além do que a pessoa escolher compartilhar.
//
// Dados de cada tipo (todos aceitam `identidade` { treinador, marca, fotoUrl } e `fotos` [urls]):
//   atleta      { nome, ovr, tier, tag, nivelNumero, nivelNome, xp, stats: [{ sigla, valor }] }   fotos[0] = foto do aluno
//   treino      { titulo, series, previstas, volume, duracao, xp, exercicios: [{ nome, volume }] }
//   semana      { titulo, semanasSeguidas, diasSemana, meta, totalSessoes, dias: [{ rotulo, treinou, hoje }] }
//   recorde     { exercicio, valor, unidade, detalhe, delta }
//   comparativo { titulo, antes: { data }, depois: { data }, posicao, variacoes: [{ rotulo, valor }] }   fotos = [antes, depois]
//   avaliacao   { titulo, subtitulo, destaque: { rotulo, valor }, linhas: [{ rotulo, valor, delta, bom }] }
//   relatorio   { titulo, grande, legenda, barras: [{ valor, rotulo, destaque }], linhas: [texto] }
//   cardio      { titulo, nome, posicao?, participantes?, xp?, calorias, avgBpm, maxBpm, duracaoSeg, zonasSeg, meta?, gamificacao }   fotos[0] = foto do aluno
//   aula        { titulo, quando, duracaoSeg, calorias, xp, gamificacao, meta?, semTotais?, ranking: [{ nome, posicao, xp, calorias, mediaBpm, duracaoSeg, metaAtingida }] }   fotos = foto de cada item do ranking
//   treino      também aceita `bracelete` { avgBpm, maxBpm, calorias, duracaoSeg, zonasSeg } (o resultado do treino com bracelete)
//   agenda      { dia, alunos: [{ nome }] }   fotos = foto de cada aluno, na mesma ordem; identidade = o personal

import { HR_ZONES } from "./calorieCalc";

export const FORMATOS_IMAGEM = [
  { id: "feed", rotulo: "Feed", largura: 1080, altura: 1350 },
  { id: "story", rotulo: "Story", largura: 1080, altura: 1920 },
  { id: "quadrado", rotulo: "Quadrado", largura: 1080, altura: 1080 },
];

const FAM = '"Archivo", "Figtree", system-ui, -apple-system, "Segoe UI", sans-serif';
const M = 84; // margem lateral

// ---------- cor ----------
function corDaMarca() {
  const bruto = getComputedStyle(document.documentElement).getPropertyValue("--c-marca").trim();
  const [r, g, b] = bruto.split(/\s+/).map(Number);
  return [r, g, b].every(Number.isFinite) ? [r, g, b] : [242, 183, 5];
}
const lum = ([r, g, b]) => 0.299 * r + 0.587 * g + 0.114 * b;
const sobre = (c) => (lum(c) > 140 ? "#14100A" : "#FFFFFF");
const rgba = ([r, g, b], a = 1) => `rgba(${r},${g},${b},${a})`;
const mistura = (c, alvo, t) => c.map((v, i) => Math.round(v + (alvo[i] - v) * t));

// ---------- imagens ----------
function carregarImagem(src) {
  return new Promise((resolve) => {
    if (!src) return resolve(null);
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

// ---------- texto ----------
function cortar(ctx, texto, largura) {
  let t = String(texto ?? "");
  if (ctx.measureText(t).width <= largura) return t;
  while (t.length > 1 && ctx.measureText(`${t}…`).width > largura) t = t.slice(0, -1);
  return `${t}…`;
}
function txt(ctx, s, x, y, { px = 40, peso = 700, cor = "#FFF", al = "left", max = 0, exp = false, esp = 0, brilho = null } = {}) {
  ctx.font = `${peso} ${px}px ${FAM}`;
  if ("fontStretch" in ctx) ctx.fontStretch = exp ? "expanded" : "normal";
  if ("letterSpacing" in ctx) ctx.letterSpacing = esp ? `${esp}px` : "0px";
  ctx.fillStyle = cor;
  ctx.textAlign = al;
  if (brilho) {
    ctx.shadowColor = brilho;
    ctx.shadowBlur = 36;
  }
  ctx.fillText(max ? cortar(ctx, s, max) : String(s ?? ""), x, y);
  ctx.shadowBlur = 0;
  ctx.shadowColor = "transparent";
  if ("letterSpacing" in ctx) ctx.letterSpacing = "0px";
}
// Texto inclinado para frente (a pegada de "velocidade" dos números grandes).
function italico(ctx, x, y, desenhar, fator = 0.2) {
  ctx.save();
  ctx.translate(x, y);
  ctx.transform(1, 0, -fator, 1, 0, 0);
  desenhar();
  ctx.restore();
}
function medir(ctx, s, px, peso = 800, exp = true) {
  ctx.font = `${peso} ${px}px ${FAM}`;
  if ("fontStretch" in ctx) ctx.fontStretch = exp ? "expanded" : "normal";
  return ctx.measureText(String(s)).width;
}
// Reduz o corpo do texto até caber na largura.
function pxQueCabe(ctx, s, pxMax, largura, peso = 800, exp = true) {
  let px = pxMax;
  while (px > 24 && medir(ctx, s, px, peso, exp) > largura) px -= 4;
  return px;
}
function linhasDe(ctx, texto, largura, px, peso, exp, max) {
  ctx.font = `${peso} ${px}px ${FAM}`;
  if ("fontStretch" in ctx) ctx.fontStretch = exp ? "expanded" : "normal";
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

// ---------- formas ----------
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
}
function estrela(ctx, cx, cy, r, pontas = 5, interno = 0.45) {
  ctx.beginPath();
  for (let i = 0; i < pontas * 2; i++) {
    const ang = (Math.PI / pontas) * i - Math.PI / 2;
    const raio = i % 2 === 0 ? r : r * interno;
    ctx.lineTo(cx + Math.cos(ang) * raio, cy + Math.sin(ang) * raio);
  }
  ctx.closePath();
}
function chama(ctx, cx, cy, s, claro, escuro) {
  const corpo = (k, sx, sy) => {
    ctx.beginPath();
    ctx.moveTo(cx + sx, cy - s * k);
    ctx.bezierCurveTo(cx + sx + s * 0.1 * k, cy - s * 0.55 * k, cx + s * 0.78 * k, cy - s * 0.2 * k, cx + s * 0.66 * k, cy + s * 0.3 * k);
    ctx.bezierCurveTo(cx + s * 0.6 * k, cy + s * 0.78 * k, cx + s * 0.22 * k, cy + s * k, cx + sx * 0, cy + s * k);
    ctx.bezierCurveTo(cx - s * 0.22 * k, cy + s * k, cx - s * 0.6 * k, cy + s * 0.78 * k, cx - s * 0.66 * k, cy + s * 0.3 * k);
    ctx.bezierCurveTo(cx - s * 0.74 * k, cy - s * 0.05 * k, cx - s * 0.34 * k, cy - s * 0.3 * k, cx - s * 0.3 * k, cy - s * 0.62 * k);
    ctx.bezierCurveTo(cx - s * 0.1 * k, cy - s * 0.5 * k, cx - s * 0.05 * k, cy - s * 0.8 * k, cx + sx, cy - s * k);
    ctx.closePath();
  };
  const g = ctx.createLinearGradient(0, cy - s, 0, cy + s);
  g.addColorStop(0, claro);
  g.addColorStop(1, escuro);
  corpo(1, 0);
  ctx.fillStyle = g;
  ctx.shadowColor = claro;
  ctx.shadowBlur = 80;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowColor = "transparent";
}
function silhueta(ctx, cx, base, tam, cor) {
  ctx.fillStyle = cor;
  ctx.beginPath();
  ctx.arc(cx, base - tam * 0.62, tam * 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(cx, base + tam * 0.05, tam * 0.42, tam * 0.4, 0, Math.PI, 0);
  ctx.fill();
}
function foto(ctx, img, x, y, w, h, tema) {
  if (img) {
    const e = Math.max(w / img.width, h / img.height);
    const sw = w / e;
    const sh = h / e;
    ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, y, w, h);
  } else {
    ctx.fillStyle = tema.painel;
    ctx.fillRect(x, y, w, h);
    silhueta(ctx, x + w / 2, y + h * 0.86, Math.min(w, h) * 0.78, tema.silhueta);
  }
}
function pilula(ctx, texto, x, y, { fundo = "rgba(0,0,0,0.6)", cor = "#FFF", px = 28, h = 54, al = "left" } = {}) {
  ctx.font = `800 ${px}px ${FAM}`;
  if ("fontStretch" in ctx) ctx.fontStretch = "normal";
  if ("letterSpacing" in ctx) ctx.letterSpacing = "2px";
  const w = ctx.measureText(String(texto)).width + 52;
  const x0 = al === "center" ? x - w / 2 : al === "right" ? x - w : x;
  ctx.fillStyle = fundo;
  rr(ctx, x0, y, w, h, h / 2);
  ctx.fill();
  ctx.textAlign = "left";
  ctx.fillStyle = cor;
  ctx.fillText(String(texto), x0 + 26, y + h / 2 + px * 0.35);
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

// ---------- fundos ----------
function listras(ctx, L, A, alfa = 0.045, cor = "#FFFFFF") {
  ctx.save();
  ctx.globalAlpha = alfa;
  ctx.fillStyle = cor;
  for (let i = -A; i < L + A; i += 96) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 38, 0);
    ctx.lineTo(i + 38 - A * 0.62, A);
    ctx.lineTo(i - A * 0.62, A);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}
function vinheta(ctx, L, A, forca = 0.6) {
  const g = ctx.createRadialGradient(L / 2, A * 0.45, Math.min(L, A) * 0.35, L / 2, A * 0.5, Math.max(L, A) * 0.78);
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(1, `rgba(0,0,0,${forca})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, L, A);
}
function fundoNoite(ctx, L, A, m, { cx = 0.5, cy = 0.3, brilho = 0.42 } = {}) {
  ctx.fillStyle = "#0A0A09";
  ctx.fillRect(0, 0, L, A);
  const g = ctx.createRadialGradient(L * cx, A * cy, 10, L * cx, A * cy, L * 1.05);
  g.addColorStop(0, rgba(m, brilho));
  g.addColorStop(0.5, rgba(m, brilho * 0.22));
  g.addColorStop(1, rgba(m, 0));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, L, A);
  listras(ctx, L, A, 0.04);
  vinheta(ctx, L, A, 0.55);
}
function fundoMarca(ctx, L, A, m) {
  const g = ctx.createLinearGradient(0, 0, L, A);
  g.addColorStop(0, rgba(mistura(m, [255, 255, 255], 0.16)));
  g.addColorStop(0.55, rgba(m));
  g.addColorStop(1, rgba(mistura(m, [0, 0, 0], 0.4)));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, L, A);
  listras(ctx, L, A, 0.07, "#000000");
  vinheta(ctx, L, A, 0.35);
}

// ---------- peças comuns ----------
// A marca do personal é o destaque de todo cartão: logo (inteira, sobre um ladrilho branco), foto (círculo) ou a inicial.
function ladrilhoLogo(ctx, img, x, y, s) {
  ctx.fillStyle = "#FFFFFF";
  rr(ctx, x, y, s, s, s * 0.26);
  ctx.fill();
  const pad = s * 0.1;
  const e = Math.min((s - pad * 2) / img.width, (s - pad * 2) / img.height);
  ctx.drawImage(img, x + (s - img.width * e) / 2, y + (s - img.height * e) / 2, img.width * e, img.height * e);
}
function circuloFoto(ctx, img, cx, cy, r, t) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  const e = Math.max((r * 2) / img.width, (r * 2) / img.height);
  ctx.drawImage(img, cx - (img.width * e) / 2, cy - (img.height * e) / 2, img.width * e, img.height * e);
  ctx.restore();
  ctx.lineWidth = Math.max(3, r * 0.07);
  ctx.strokeStyle = t.destaque;
  ctx.beginPath();
  ctx.arc(cx, cy, r + 3, 0, Math.PI * 2);
  ctx.stroke();
}
function circuloInicial(ctx, nome, cx, cy, r, t, m) {
  ctx.fillStyle = rgba(m);
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  txt(ctx, String(nome || "F").trim().slice(0, 1).toUpperCase(), cx, cy + r * 0.36, { px: r * 1.05, peso: 900, cor: sobre(m), al: "center" });
  ctx.lineWidth = Math.max(3, r * 0.07);
  ctx.strokeStyle = t.destaque;
  ctx.beginPath();
  ctx.arc(cx, cy, r + 3, 0, Math.PI * 2);
  ctx.stroke();
}
// Desenha a marca do personal dentro de um quadrado/círculo de lado 2r, com o centro em (cx, cy): logo, senão foto, senão inicial.
function marcaVisual(ctx, img, id, cx, cy, r, t, m) {
  if (img.marcaLogo) ladrilhoLogo(ctx, img.marcaLogo, cx - r, cy - r, r * 2);
  else if (img.avatar) circuloFoto(ctx, img.avatar, cx, cy, r, t);
  else circuloInicial(ctx, id.marca || id.treinador, cx, cy, r, t, m);
}
const temPersonal = (id) => !!(id && (id.treinador || id.marca));

// Topo: a marca do personal à esquerda (logo ou foto, nome e empresa), o tipo da imagem à direita.
// Sem dados do personal, mostra a marca do app.
function topo(ctx, L, cap, t, img, id, m) {
  const w = pilula(ctx, cap, L - M, 68, { fundo: t.destaque, cor: t.sobreDestaque, px: 24, h: 60, al: "right" });
  if (!temPersonal(id)) {
    if (img.logo) {
      ctx.fillStyle = "#FFFFFF";
      rr(ctx, M, 66, 64, 64, 18);
      ctx.fill();
      ctx.drawImage(img.logo, M + 5, 71, 54, 54);
    }
    txt(ctx, "FOCO PERSONAL", M + 84, 108, { px: 26, peso: 800, cor: t.texto, esp: 5 });
    return;
  }
  const r = 38;
  marcaVisual(ctx, img, id, M + r, 98, r, t, m);
  const tx = M + r * 2 + 22;
  const lim = L - M - w - 28 - tx;
  const principal = id.marca || id.treinador;
  txt(ctx, String(principal).toUpperCase(), tx, 94, { px: 32, peso: 900, cor: t.texto, esp: 2, max: lim });
  txt(ctx, id.marca && id.treinador ? id.treinador : "Seu personal", tx, 128, { px: 24, peso: 600, cor: t.mudo, max: lim });
}
function tituloItalico(ctx, texto, x, y, largura, t, { px = 84, linhas = 2 } = {}) {
  const tam = Math.min(px, pxQueCabe(ctx, String(texto).toUpperCase(), px, largura * 0.95));
  const ls = linhasDe(ctx, String(texto).toUpperCase(), largura * 0.95, tam, 900, true, linhas);
  ls.forEach((l, i) => italico(ctx, x, y + i * tam * 1.02, () => txt(ctx, l, 0, 0, { px: tam, peso: 900, cor: t.texto, exp: true })));
  return y + (ls.length - 1) * tam * 1.02;
}
// Rodapé: a assinatura do personal em destaque (foto e/ou logo, "treine com", nome e empresa) e o crédito do app, pequeno.
function rodape(ctx, L, A, id, t, img, m) {
  const py = A - 200;
  const ph = 146;
  const cy = py + ph / 2;
  ctx.fillStyle = t.painel;
  rr(ctx, M, py, L - 2 * M, ph, 36);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = t.linha;
  rr(ctx, M, py, L - 2 * M, ph, 36);
  ctx.stroke();

  const personal = temPersonal(id);
  const r = 54;
  let ex = M + 26 + r; // centro da marca à esquerda
  // Com foto E logo, a foto fica à esquerda e a logo à direita; com uma só, ela fica à esquerda.
  const duas = personal && img.avatar && img.marcaLogo;
  if (personal) {
    if (duas) circuloFoto(ctx, img.avatar, ex, cy, r, t);
    else marcaVisual(ctx, img, id, ex, cy, r, t, m);
  } else {
    // Sem dados do personal: a marca do app.
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.arc(ex, cy, r, 0, Math.PI * 2);
    ctx.fill();
    if (img.logo) ctx.drawImage(img.logo, ex - r * 0.86, cy - r * 0.86, r * 1.72, r * 1.72);
  }
  const dir = duas ? 96 + 26 : 26;
  if (duas) ladrilhoLogo(ctx, img.marcaLogo, L - M - 26 - 96, cy - 48, 96);
  const tx = ex + r + 30;
  const lim = L - M - dir - tx;
  const nome = id.treinador || id.marca || "Foco Personal";
  txt(ctx, personal ? "TREINE COM" : "TREINO ACOMPANHADO", tx, cy - 34, { px: 22, peso: 800, cor: t.destaque, esp: 5 });
  txt(ctx, nome, tx, cy + 14, { px: 48, peso: 900, cor: t.texto, max: lim });
  txt(ctx, id.treinador && id.marca ? id.marca : personal ? "Personal trainer" : "Seu treino, com foco", tx, cy + 52, { px: 28, peso: 600, cor: t.mudo, max: lim });
  if (personal) txt(ctx, "Feito com Foco Personal", L / 2, A - 22, { px: 22, peso: 600, cor: t.mudo, al: "center", esp: 1 });
}

function temaDe(nome, m) {
  if (nome === "marca") {
    const s = sobre(m);
    return { texto: s, mudo: s === "#FFFFFF" ? "rgba(255,255,255,0.78)" : "rgba(20,16,10,0.7)", linha: "rgba(0,0,0,0.3)", destaque: s, sobreDestaque: rgba(m), painel: "rgba(0,0,0,0.18)", silhueta: "rgba(0,0,0,0.3)", suave: "rgba(0,0,0,0.16)" };
  }
  return { texto: "#F7F5EF", mudo: "rgba(247,245,239,0.62)", linha: "rgba(247,245,239,0.28)", destaque: rgba(m), sobreDestaque: sobre(m), painel: "rgba(255,255,255,0.07)", silhueta: "rgba(255,255,255,0.16)", suave: "rgba(255,255,255,0.08)" };
}

// ---------- peças dos cartões de resultado com bracelete ----------
const MEDALHA = { 1: "#F4BC12", 2: "#C9D0D8", 3: "#C98A4B" };
const tempoCurto = (seg) => {
  const t = Math.max(0, Math.round(seg || 0));
  const h = Math.floor(t / 3600);
  const mm = Math.floor((t % 3600) / 60);
  const ss = t % 60;
  return h ? `${h}h${String(mm).padStart(2, "0")}` : `${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}`;
};
// Foto do aluno em círculo (ou a inicial) com um anel da cor pedida.
function avatarRedondo(ctx, imgFoto, nome, cx, cy, r, t, anel) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  if (imgFoto) foto(ctx, imgFoto, cx - r, cy - r, r * 2, r * 2, t);
  else {
    ctx.fillStyle = t.painel;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    txt(ctx, String(nome || "A").trim().slice(0, 1).toUpperCase(), cx, cy + r * 0.36, { px: r * 1.05, peso: 900, cor: t.texto, al: "center", exp: true });
  }
  ctx.restore();
  ctx.lineWidth = Math.max(3, r * 0.08);
  ctx.strokeStyle = anel;
  ctx.beginPath();
  ctx.arc(cx, cy, r + 3, 0, Math.PI * 2);
  ctx.stroke();
}
// Tempo em cada zona: barra colorida proporcional e, abaixo, a legenda das cinco zonas.
function barraDeZonas(ctx, x, y, w, t, zonasSeg, { legenda = true, alt = 22 } = {}) {
  const z = (zonasSeg || [0, 0, 0, 0, 0]).map((v) => Math.max(0, Number(v) || 0));
  const total = z.reduce((a, b) => a + b, 0);
  ctx.save();
  rr(ctx, x, y, w, alt, alt / 2);
  ctx.clip();
  ctx.fillStyle = t.suave;
  ctx.fillRect(x, y, w, alt);
  if (total > 0) {
    let cx = x;
    z.forEach((v, i) => {
      const lw = (v / total) * w;
      ctx.fillStyle = HR_ZONES[i].color;
      ctx.fillRect(cx, y, lw, alt);
      cx += lw;
    });
  }
  ctx.restore();
  if (!legenda) return alt;
  const col = w / 5;
  z.forEach((v, i) => {
    const cx = x + col * i + col / 2;
    txt(ctx, `Z${i + 1}`, cx, y + alt + 38, { px: 26, peso: 900, cor: HR_ZONES[i].color, al: "center", exp: true });
    txt(ctx, tempoCurto(v), cx, y + alt + 72, { px: 26, peso: 700, cor: t.mudo, al: "center" });
  });
  return alt + 84;
}

// ---------- os cartões ----------
const TIERS = {
  bronze: { grad: ["#F1C29A", "#C07A3D", "#7A441F"], texto: "#2B1708", brilho: "#E8A96B", nome: "BRONZE" },
  prata: { grad: ["#FBFCFD", "#C3CAD2", "#7C8590"], texto: "#1B2026", brilho: "#DCE3EA", nome: "PRATA" },
  ouro: { grad: ["#FFF0A6", "#F4BC12", "#A87100"], texto: "#2A1A00", brilho: "#FFD84D", nome: "OURO" },
  lenda: { grad: ["#34302A", "#141210", "#050505"], texto: "#F2B705", brilho: "#F2B705", nome: "LENDA" },
};

const CARTOES = {
  // ---- Card de atleta (estilo dos cards de jogo) ----
  atleta: {
    cap: "Meu desempenho",
    fundo: "noite",
    // Sem moldura de "carta": foto do aluno, nível e os seis indicadores direto sobre o fundo.
    desenhar(ctx, L, A, d, o, m, t, img) {
      const tier = TIERS[d.tier] || TIERS.ouro;
      const cor = tier.brilho;
      const topoY = 190;
      const baseY = A - 222;
      const avail = baseY - topoY;
      // O formato quadrado é baixo: a foto encolhe para os seis indicadores caberem sem tocar na assinatura.
      const r = Math.max(56, Math.min(140, (avail - 6 * 60 - 192) / 2.7));
      const cx = L / 2;
      const cy = topoY + 14 + r;

      // brilho atrás da foto, na cor do nível
      const halo = ctx.createRadialGradient(cx, cy, r * 0.4, cx, cy, r * 3.2);
      halo.addColorStop(0, cor + "44");
      halo.addColorStop(1, cor + "00");
      ctx.fillStyle = halo;
      ctx.fillRect(0, topoY - 60, L, r * 6.4);

      // foto (ou inicial) em círculo com anel
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.clip();
      if (img.fotos[0]) {
        foto(ctx, img.fotos[0], cx - r, cy - r, r * 2, r * 2, t);
      } else {
        ctx.fillStyle = t.painel;
        ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
        txt(ctx, String(d.nome || "A").trim().slice(0, 1).toUpperCase(), cx, cy + r * 0.36, { px: r * 1.05, peso: 900, cor, al: "center", exp: true });
      }
      ctx.restore();
      ctx.lineWidth = 8;
      ctx.strokeStyle = cor;
      ctx.beginPath();
      ctx.arc(cx, cy, r + 6, 0, Math.PI * 2);
      ctx.stroke();

      // nome
      const nome = String(d.nome || "ATLETA").toUpperCase();
      const pxNome = pxQueCabe(ctx, nome, Math.min(88, r * 0.7), L - 2 * M, 900, true);
      const yNome = cy + r + 22 + pxNome;
      txt(ctx, nome, cx, yNome, { px: pxNome, peso: 900, cor: t.texto, al: "center", exp: true });

      // nível e XP
      const yPil = yNome + 26;
      pilula(ctx, `NÍVEL ${d.nivelNumero} · ${String(d.nivelNome || "").toUpperCase()}`, cx, yPil, { fundo: cor, cor: "#17140C", px: 28, h: 56, al: "center" });
      txt(ctx, `${Number(d.xp || 0).toLocaleString("pt-BR")} XP  ·  desempenho geral ${d.ovr}`, cx, yPil + 56 + 40, { px: 28, peso: 700, cor: t.mudo, al: "center", max: L - 2 * M });

      // seis indicadores em barras
      const NOMES = { CON: "Consistência", FOR: "Força", RES: "Resistência", INT: "Intensidade", DIS: "Disciplina", EVO: "Evolução" };
      const stats = (d.stats || []).slice(0, 6);
      const y0 = yPil + 56 + 40 + 34;
      const rh = Math.max(46, Math.min(84, (baseY - y0) / Math.max(1, stats.length)));
      const barX = M + 300;
      const barW = L - M - 110 - barX;
      stats.forEach((s, i) => {
        const yy = y0 + i * rh + rh * 0.66;
        txt(ctx, NOMES[s.sigla] || s.sigla, M, yy, { px: Math.min(34, rh * 0.5), peso: 700, cor: t.texto, max: 290 });
        ctx.fillStyle = t.painel;
        rr(ctx, barX, yy - 20, barW, 18, 9);
        ctx.fill();
        const g = ctx.createLinearGradient(barX, 0, barX + barW, 0);
        g.addColorStop(0, cor + "AA");
        g.addColorStop(1, cor);
        ctx.fillStyle = g;
        rr(ctx, barX, yy - 20, Math.max(18, (barW * Math.max(0, Math.min(100, s.valor))) / 100), 18, 9);
        ctx.fill();
        txt(ctx, s.valor, L - M, yy, { px: Math.min(38, rh * 0.55), peso: 900, cor, al: "right", exp: true });
      });
    },
  },

  // ---- Treino concluído (estilo dos apps de corrida) ----
  treino: {
    cap: "Treino concluído",
    fundo: "noite",
    desenhar(ctx, L, A, d, o, m, t) {
      const esc = Math.max(0.8, Math.min(1.25, A / 1350));
      let y = tituloItalico(ctx, d.titulo || "Treino de hoje", M, 270, L - 2 * M, t, { px: 82, linhas: 2 });
      y += 70 * esc;
      // volume: o número grande
      const vol = d.volume ? Math.round(d.volume).toLocaleString("pt-BR") : String(d.series ?? "—");
      const pxVol = pxQueCabe(ctx, vol, (d.bracelete ? 180 : 250) * esc, L - 2 * M, 900, true);
      italico(ctx, M, y + pxVol * 0.8, () => txt(ctx, vol, 0, 0, { px: pxVol, peso: 900, cor: t.destaque, exp: true, brilho: rgba(m, 0.5) }));
      y += pxVol * 0.8 + 56;
      txt(ctx, d.volume ? "QUILOS LEVANTADOS" : "SÉRIES FEITAS", M, y, { px: 38, peso: 800, cor: t.mudo, esp: 6 });
      y += 52;
      // três números
      const trio = [
        [d.series ?? "—", d.previstas ? `séries de ${d.previstas}` : "séries"],
        [d.duracao || "—", "de treino"],
        [d.xp != null ? `+${d.xp}` : "—", "XP"],
      ];
      const w3 = (L - 2 * M - 40) / 3;
      trio.forEach(([v, r], i) => {
        const x = M + i * (w3 + 20);
        ctx.fillStyle = t.suave;
        rr(ctx, x, y, w3, 150 * esc, 28);
        ctx.fill();
        txt(ctx, v, x + 28, y + 80 * esc, { px: pxQueCabe(ctx, String(v), 62, w3 - 56, 900, true), peso: 900, cor: t.texto, exp: true });
        txt(ctx, r, x + 28, y + 122 * esc, { px: 28, peso: 600, cor: t.mudo, max: w3 - 40 });
      });
      y += 150 * esc + 50;
      // com o bracelete: o resultado do cardio feito junto com o treino
      const br = d.bracelete;
      if (br && (br.avgBpm || br.calorias || br.duracaoSeg)) {
        txt(ctx, "COM BRACELETE", M, y, { px: 26, peso: 800, cor: t.mudo, esp: 6 });
        y += 22;
        const trio2 = [[br.avgBpm ?? "—", "bpm médio"], [br.maxBpm ?? "—", "bpm máximo"], [br.calorias ?? "—", "kcal"]];
        trio2.forEach(([v, r], i) => {
          const x = M + i * (w3 + 20);
          ctx.fillStyle = t.suave;
          rr(ctx, x, y, w3, 118 * esc, 26);
          ctx.fill();
          txt(ctx, v, x + 26, y + 66 * esc, { px: pxQueCabe(ctx, String(v), 54, w3 - 52, 900, true), peso: 900, cor: t.texto, exp: true });
          txt(ctx, r, x + 26, y + 100 * esc, { px: 26, peso: 600, cor: t.mudo, max: w3 - 40 });
        });
        y += 118 * esc + 26;
        y += barraDeZonas(ctx, M, y, L - 2 * M, t, br.zonasSeg, { legenda: A - 230 - y > 190, alt: 20 }) + 36;
      }
      // parciais por exercício, como as parciais de um treino de corrida
      const lista = (d.exercicios || []).map((e) => (typeof e === "string" ? { nome: e, volume: 0 } : e)).slice(0, Math.max(0, (A >= 1700 ? 6 : A >= 1300 ? 4 : 0) - (br ? (A >= 1700 ? 1 : 3) : 0)));
      if (lista.length && A - 230 - y > 150) {
        txt(ctx, "PARCIAIS", M, y, { px: 26, peso: 800, cor: t.mudo, esp: 6 });
        y += 24;
        const maior = Math.max(...lista.map((e) => e.volume || 0), 1);
        const alt = Math.min(92, (A - 230 - y - 20) / lista.length);
        lista.forEach((e, i) => {
          const yy = y + i * alt;
          txt(ctx, `${i + 1}`, M, yy + alt * 0.62, { px: 32, peso: 900, cor: t.destaque, exp: true });
          txt(ctx, e.nome, M + 52, yy + alt * 0.52, { px: 31, peso: 700, cor: t.texto, max: L - 2 * M - 320 });
          const largura = L - 2 * M - 52;
          const bw = e.volume ? Math.max(40, (e.volume / maior) * (largura - 230)) : largura - 230;
          const grad = ctx.createLinearGradient(M + 52, 0, M + 52 + bw, 0);
          grad.addColorStop(0, rgba(m, 0.95));
          grad.addColorStop(1, rgba(m, 0.45));
          ctx.fillStyle = grad;
          rr(ctx, M + 52, yy + alt * 0.66, bw, 14, 7);
          ctx.fill();
          if (e.volume) txt(ctx, `${Math.round(e.volume).toLocaleString("pt-BR")} kg`, L - M, yy + alt * 0.6, { px: 32, peso: 800, cor: t.texto, al: "right" });
        });
      }
    },
  },

  // ---- Semana (sequência) ----
  semana: {
    cap: "Minha semana",
    fundo: "noite",
    desenhar(ctx, L, A, d, o, m, t) {
      const esc = Math.max(0.8, Math.min(1.2, A / 1350));
      const destaque = d.semanasSeguidas > 0 ? d.semanasSeguidas : d.diasSemana;
      const cy = A * 0.335;
      const claro = rgba(mistura(m, [255, 255, 255], 0.35));
      const escuro = rgba(mistura(m, [0, 0, 0], 0.18));
      chama(ctx, L / 2, cy, 205 * esc, claro, escuro);
      // marca da chama em volta
      const numero = String(destaque);
      const pxN = pxQueCabe(ctx, numero, 280 * esc, 270, 900, true);
      italico(ctx, L / 2 + (pxN * 0.04), cy + pxN * 0.42, () => txt(ctx, numero, 0, 0, { px: pxN, peso: 900, cor: sobre(m), al: "center", exp: true }), 0.14);
      const legenda = d.semanasSeguidas > 0 ? (d.semanasSeguidas === 1 ? "SEMANA SEGUIDA" : "SEMANAS SEGUIDAS") : destaque === 1 ? "DIA DE TREINO" : "DIAS DE TREINO";
      const yl = cy + 205 * esc + 112;
      txt(ctx, legenda, L / 2, yl, { px: 58, peso: 900, cor: t.texto, al: "center", exp: true, esp: 3 });
      txt(ctx, d.titulo || "", L / 2, yl + 62, { px: 36, peso: 600, cor: t.mudo, al: "center", max: L - 2 * M });
      // sete dias
      const dias = d.dias && d.dias.length === 7 ? d.dias : [];
      if (dias.length) {
        const gap = (L - 2 * M) / 7;
        const yd = yl + 150;
        dias.forEach((dia, i) => {
          const cx = M + gap * i + gap / 2;
          ctx.beginPath();
          ctx.arc(cx, yd, 40, 0, Math.PI * 2);
          if (dia.treinou) {
            ctx.fillStyle = rgba(m);
            ctx.fill();
            ctx.strokeStyle = sobre(m);
            ctx.lineWidth = 9;
            ctx.lineCap = "round";
            ctx.lineJoin = "round";
            ctx.beginPath();
            ctx.moveTo(cx - 15, yd + 1);
            ctx.lineTo(cx - 4, yd + 13);
            ctx.lineTo(cx + 17, yd - 12);
            ctx.stroke();
          } else {
            ctx.fillStyle = t.suave;
            ctx.fill();
            if (dia.hoje) {
              ctx.lineWidth = 5;
              ctx.strokeStyle = rgba(m);
              ctx.stroke();
            }
          }
          txt(ctx, dia.rotulo, cx, yd + 86, { px: 30, peso: 800, cor: dia.hoje ? rgba(m) : t.mudo, al: "center" });
        });
      }
      txt(ctx, `${d.diasSemana} de ${d.meta} treinos na semana  ·  ${d.totalSessoes} no total`, L / 2, A - 245, { px: 36, peso: 600, cor: t.mudo, al: "center", max: L - 2 * M });
    },
  },

  // ---- Recorde pessoal ----
  recorde: {
    cap: "Novo recorde",
    fundo: "noite",
    desenhar(ctx, L, A, d, o, m, t) {
      const esc = Math.max(0.8, Math.min(1.2, A / 1350));
      const compacto = A < 1200;
      const cy = A * (compacto ? 0.24 : 0.265);
      // raios saindo da medalha
      ctx.save();
      ctx.translate(L / 2, cy);
      for (let i = 0; i < 28; i++) {
        ctx.rotate((Math.PI * 2) / 28);
        const g = ctx.createLinearGradient(0, 0, 0, -L);
        g.addColorStop(0, rgba(m, 0.28));
        g.addColorStop(1, rgba(m, 0));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(-10, 0);
        ctx.lineTo(10, 0);
        ctx.lineTo(60, -L);
        ctx.lineTo(-60, -L);
        ctx.closePath();
        if (i % 2 === 0) ctx.fill();
      }
      ctx.restore();
      // medalha
      const R = compacto ? 80 : 118 * esc;
      const mg = ctx.createRadialGradient(L / 2 - R * 0.3, cy - R * 0.3, R * 0.1, L / 2, cy, R);
      mg.addColorStop(0, "#FFF3B0");
      mg.addColorStop(0.5, "#F4BC12");
      mg.addColorStop(1, "#9A6500");
      ctx.shadowColor = rgba(m, 0.7);
      ctx.shadowBlur = 90;
      ctx.beginPath();
      ctx.arc(L / 2, cy, R, 0, Math.PI * 2);
      ctx.fillStyle = mg;
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.lineWidth = 12;
      ctx.strokeStyle = "rgba(255,255,255,0.55)";
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(L / 2, cy, R * 0.74, 0, Math.PI * 2);
      ctx.lineWidth = 5;
      ctx.strokeStyle = "rgba(60,36,0,0.55)";
      ctx.stroke();
      estrela(ctx, L / 2, cy + R * 0.02, R * 0.5);
      ctx.fillStyle = "#4A2E00";
      ctx.fill();
      // texto
      let y = cy + R + (compacto ? 70 : 92 * esc);
      txt(ctx, "RECORDE PESSOAL", L / 2, y, { px: 40, peso: 900, cor: rgba(m), al: "center", esp: 8, exp: true });
      y += compacto ? 62 : 74;
      txt(ctx, d.exercicio, L / 2, y, { px: pxQueCabe(ctx, d.exercicio, 62, L - 2 * M, 800, false), peso: 800, cor: t.texto, al: "center", max: L - 2 * M });
      if (d.detalhe) {
        y += compacto ? 46 : 54;
        txt(ctx, d.detalhe, L / 2, y, { px: 36, peso: 600, cor: t.mudo, al: "center", max: L - 2 * M });
      }
      const val = String(d.valor);
      const pxV = pxQueCabe(ctx, val, compacto ? 170 : 250 * esc, L - 2 * M - 220, 900, true);
      y += pxV * 0.9 + (compacto ? 30 : 34);
      const wV = medir(ctx, val, pxV, 900, true);
      const ouro = ctx.createLinearGradient(0, y - pxV, 0, y);
      ouro.addColorStop(0, "#FFF3B0");
      ouro.addColorStop(0.55, "#F4BC12");
      ouro.addColorStop(1, "#B27800");
      italico(ctx, (L - wV - 120) / 2, y, () => txt(ctx, val, 0, 0, { px: pxV, peso: 900, cor: ouro, exp: true, brilho: rgba(m, 0.55) }));
      txt(ctx, d.unidade || "", (L + wV - 120) / 2 + 30, y, { px: 76, peso: 900, cor: t.texto, exp: true });
      y += compacto ? 70 : 84;
      if (d.delta) pilula(ctx, `▲ ${d.delta}`, L / 2, y, { fundo: rgba(m), cor: sobre(m), px: 34, h: 66, al: "center" });
    },
  },

  // ---- Antes e depois ----
  comparativo: {
    cap: "Transformação",
    fundo: "noite",
    desenhar(ctx, L, A, d, o, m, t, img) {
      const esc = Math.max(0.8, Math.min(1.25, A / 1350));
      let y = tituloItalico(ctx, d.titulo || "Minha evolução", M, 262, L - 2 * M, t, { px: 86, linhas: 1 });
      y += 40;
      const temVar = d.variacoes && d.variacoes.length && !o.ocultar;
      const altMax = A - 250 - y - (temVar ? 250 * esc : 100);
      const h = Math.min(altMax, 880 * esc);
      const x0 = M;
      const w = L - 2 * M;
      const meio = x0 + w / 2;
      const incl = 60;
      const lado = (i, poly) => {
        ctx.save();
        ctx.beginPath();
        poly.forEach(([px, py], k) => (k ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
        ctx.closePath();
        ctx.clip();
        const x = i === 0 ? x0 : meio - incl;
        foto(ctx, img.fotos[i], x, y, w / 2 + incl, h, t);
        ctx.restore();
      };
      lado(0, [[x0, y], [meio + incl, y], [meio - incl, y + h], [x0, y + h]]);
      lado(1, [[meio + incl + 16, y], [x0 + w, y], [x0 + w, y + h], [meio - incl + 16, y + h]]);
      // linha divisória
      ctx.fillStyle = rgba(m);
      ctx.beginPath();
      ctx.moveTo(meio + incl, y);
      ctx.lineTo(meio + incl + 16, y);
      ctx.lineTo(meio - incl + 16, y + h);
      ctx.lineTo(meio - incl, y + h);
      ctx.closePath();
      ctx.fill();
      // etiquetas
      pilula(ctx, `ANTES  ${d.antes?.data || ""}`.trim(), x0 + 22, y + h - 82, { fundo: "rgba(0,0,0,0.72)", px: 26, h: 56 });
      pilula(ctx, `DEPOIS  ${d.depois?.data || ""}`.trim(), x0 + w - 22, y + h - 82, { fundo: rgba(m), cor: sobre(m), px: 26, h: 56, al: "right" });
      y += h + 30;
      if (d.posicao) txt(ctx, `Posição: ${d.posicao}`, M, y + 36, { px: 30, peso: 600, cor: t.mudo });
      if (temVar) {
        y += 70;
        const n = Math.min(3, d.variacoes.length);
        d.variacoes.slice(0, n).forEach((v, i) => {
          const x = M + i * (w / n);
          const val = String(v.valor);
          const px = pxQueCabe(ctx, val, 92, w / n - 30, 900, true);
          italico(ctx, x, y + 90, () => txt(ctx, val, 0, 0, { px, peso: 900, cor: t.destaque, exp: true }));
          txt(ctx, String(v.rotulo).toUpperCase(), x, y + 138, { px: 28, peso: 800, cor: t.mudo, esp: 4 });
        });
      }
    },
  },

  // ---- Avaliação (placar do jogador) ----
  avaliacao: {
    cap: "Avaliação física",
    fundo: "noite",
    desenhar(ctx, L, A, d, o, m, t) {
      const esc = Math.max(0.8, Math.min(1.25, A / 1350));
      let y = tituloItalico(ctx, d.titulo || "Avaliação", M, 262, L - 2 * M, t, { px: 80, linhas: 2 });
      if (d.subtitulo) txt(ctx, d.subtitulo, M, y + 56, { px: 36, peso: 600, cor: t.mudo });
      y += 130;
      if (d.destaque) {
        const val = String(d.destaque.valor);
        const px = pxQueCabe(ctx, val, 230 * esc, L - 2 * M, 900, true);
        italico(ctx, M, y + px * 0.8, () => txt(ctx, val, 0, 0, { px, peso: 900, cor: t.destaque, exp: true, brilho: rgba(m, 0.5) }));
        y += px * 0.8 + 56;
        txt(ctx, String(d.destaque.rotulo).toUpperCase(), M, y, { px: 36, peso: 800, cor: t.mudo, esp: 5, max: L - 2 * M });
        y += 56;
      }
      if (o.ocultar) {
        const melhoraram = (d.linhas || []).filter((l) => l.bom === true).length;
        ctx.fillStyle = t.suave;
        rr(ctx, M, y, L - 2 * M, 220, 36);
        ctx.fill();
        txt(ctx, melhoraram ? `${melhoraram} ${melhoraram === 1 ? "INDICADOR MELHOROU" : "INDICADORES MELHORARAM"}` : "AVALIAÇÃO FEITA", M + 40, y + 100, { px: 46, peso: 900, cor: t.texto, exp: true, max: L - 2 * M - 80 });
        txt(ctx, "desde a avaliação anterior", M + 40, y + 160, { px: 34, peso: 500, cor: t.mudo });
        return;
      }
      const linhas = (d.linhas || []).slice(0, Math.max(3, Math.floor((A - 250 - y - 10) / 92)));
      linhas.forEach((l, i) => {
        const yy = y + i * 92;
        if (i % 2 === 0) {
          ctx.fillStyle = t.suave;
          rr(ctx, M - 16, yy, L - 2 * M + 32, 82, 22);
          ctx.fill();
        }
        txt(ctx, l.rotulo, M + 10, yy + 56, { px: 38, peso: 600, cor: t.mudo, max: (L - 2 * M) * 0.45 });
        let xd = L - M - 10;
        txt(ctx, l.valor, xd, yy + 56, { px: 44, peso: 900, cor: t.texto, al: "right", max: (L - 2 * M) * 0.36 });
        if (l.delta) {
          const cor = l.bom === false ? "#FF5C5C" : l.bom === true ? "#4BE38A" : "rgba(255,255,255,0.55)";
          const txtD = `${String(Math.abs(l.delta)).replace(".", ",")}`;
          const wV = medir(ctx, l.valor, 44, 900, false);
          xd = L - M - 10 - Math.min(wV, (L - 2 * M) * 0.36) - 34;
          txt(ctx, txtD, xd, yy + 56, { px: 36, peso: 800, cor, al: "right" });
          triangulo(ctx, xd - medir(ctx, txtD, 36, 800, false) - 24, yy + 41, 12, l.delta > 0, cor);
        }
      });
    },
  },

  // ---- Relatório do período ----
  relatorio: {
    cap: "Meu relatório",
    fundo: "marca",
    desenhar(ctx, L, A, d, o, m, t) {
      const esc = Math.max(0.8, Math.min(1.25, A / 1350));
      let y = tituloItalico(ctx, d.titulo || "Relatório", M, 262, L - 2 * M, t, { px: 80, linhas: 1 });
      y += 70;
      const val = String(d.grande);
      const px = pxQueCabe(ctx, val, 320 * esc, L - 2 * M, 900, true);
      italico(ctx, M, y + px * 0.8, () => txt(ctx, val, 0, 0, { px, peso: 900, cor: t.texto, exp: true }));
      y += px * 0.8 + 60;
      txt(ctx, String(d.legenda || "").toUpperCase(), M, y, { px: 44, peso: 900, cor: t.texto, exp: true, max: L - 2 * M });
      y += 70;
      if (d.barras && d.barras.length) {
        const altMax = Math.max(120, Math.min(330 * esc, A - 250 - y - 330));
        const n = d.barras.length;
        const bw = (L - 2 * M - (n - 1) * 22) / n;
        const maior = Math.max(...d.barras.map((b) => b.valor), 1);
        d.barras.forEach((b, i) => {
          const hb = Math.max(18, (b.valor / maior) * altMax);
          ctx.fillStyle = b.destaque ? t.texto : "rgba(0,0,0,0.22)";
          rr(ctx, M + i * (bw + 22), y + altMax - hb, bw, hb, 20);
          ctx.fill();
          txt(ctx, b.rotulo, M + i * (bw + 22) + bw / 2, y + altMax + 48, { px: 30, peso: 800, cor: t.texto, al: "center", max: bw + 10 });
        });
        y += altMax + 120;
      }
      (d.linhas || []).slice(0, 3).forEach((l, i) => txt(ctx, l, M, y + i * 58, { px: 40, peso: 800, cor: t.texto, max: L - 2 * M }));
    },
  },
  // ---- Agenda presencial: quem treinou no dia, com a foto de cada aluno ----
  // dados: { dia: "AAAA-MM-DD", alunos: [{ nome }] }, fotos alinhadas aos alunos; identidade = o personal (foto ou logo dele).
  // ---- Resultado do cardio com bracelete (um aluno) ----
  cardio: {
    cap: "Cardio com bracelete",
    fundo: "noite",
    desenhar(ctx, L, A, d, o, m, t, img) {
      const esc = Math.max(0.78, Math.min(1.3, A / 1350));
      const gam = d.gamificacao !== false;
      let y = tituloItalico(ctx, d.titulo || "Cardio", M, 262, L - 2 * M, t, { px: Math.round(72 * Math.min(esc, 1.05)), linhas: A < 1200 ? 1 : 2 });
      y += 44 * esc;

      // o aluno: foto, nome e a posição na aula (quando houve aula)
      const r = Math.round(74 * esc);
      const ouro = d.posicao ? MEDALHA[d.posicao] || t.destaque : t.destaque;
      avatarRedondo(ctx, img.fotos[0], d.nome, M + r, y + r, r, t, ouro);
      const tx = M + r * 2 + 30;
      txt(ctx, String(d.nome || "Aluno"), tx, y + r - 6, { px: 54 * Math.min(esc, 1.05), peso: 900, cor: t.texto, max: L - tx - M });
      const sub = gam && d.posicao ? `${d.posicao}º lugar${d.participantes ? ` entre ${d.participantes}` : ""}` : d.quando || "Treino individual";
      txt(ctx, sub, tx, y + r + 38 * esc, { px: 32 * Math.min(esc, 1.05), peso: 800, cor: d.posicao && gam ? ouro : t.mudo, max: L - tx - M });
      y += r * 2 + 50 * esc;

      // o destaque: XP (gamificação ligada) ou as calorias
      const grande = gam && d.xp != null ? [`+${d.xp}`, "XP GANHO"] : [String(d.calorias ?? 0), "KCAL GASTAS"];
      const pxG = pxQueCabe(ctx, grande[0], 190 * esc, L - 2 * M, 900, true);
      italico(ctx, M, y + pxG * 0.8, () => txt(ctx, grande[0], 0, 0, { px: pxG, peso: 900, cor: t.destaque, exp: true, brilho: rgba(m, 0.5) }));
      y += pxG * 0.8 + 50 * esc;
      txt(ctx, grande[1], M, y, { px: 36, peso: 800, cor: t.mudo, esp: 6 });
      y += 44 * esc;

      const trio = [
        [d.calorias ?? 0, "kcal"],
        [d.avgBpm ?? "—", "bpm médio"],
        [d.maxBpm ?? "—", "bpm máximo"],
      ];
      const w3 = (L - 2 * M - 40) / 3;
      trio.forEach(([v, rot], i) => {
        const x = M + i * (w3 + 20);
        ctx.fillStyle = t.suave;
        rr(ctx, x, y, w3, 140 * esc, 28);
        ctx.fill();
        txt(ctx, v, x + 28, y + 78 * esc, { px: pxQueCabe(ctx, String(v), 62, w3 - 56, 900, true), peso: 900, cor: t.texto, exp: true });
        txt(ctx, rot, x + 28, y + 118 * esc, { px: 28, peso: 600, cor: t.mudo, max: w3 - 40 });
      });
      y += 140 * esc + 40 * esc;

      txt(ctx, `TEMPO NAS ZONAS · ${tempoCurto(d.duracaoSeg)}`, M, y, { px: 26, peso: 800, cor: t.mudo, esp: 5 });
      y += 22;
      y += barraDeZonas(ctx, M, y, L - 2 * M, t, d.zonasSeg, { legenda: A - y > 330 });
      if (d.meta && y + 18 + 62 < A - 218) {
        y += 18;
        pilula(ctx, d.meta, M, y, { fundo: t.suave, cor: t.texto, px: 28, h: 62 });
      }
    },
  },

  // ---- Resultado da aula ao vivo: todos os participantes ----
  aula: {
    cap: "Aula ao vivo",
    fundo: "noite",
    desenhar(ctx, L, A, d, o, m, t, img) {
      const esc = Math.max(0.78, Math.min(1.3, A / 1350));
      const gam = d.gamificacao !== false;
      const lista = (d.ranking || []).map((p, i) => ({ ...p, foto: img.fotos[i] || null }));
      let y = tituloItalico(ctx, d.titulo || "Aula ao vivo", M, 262, L - 2 * M, t, { px: Math.round(76 * Math.min(esc, 1.05)), linhas: A < 1200 ? 1 : 2 });
      if (d.quando) {
        y += 44 * esc;
        txt(ctx, d.quando, M, y, { px: 30, peso: 700, cor: t.mudo, max: L - 2 * M });
      }
      y += 34 * esc;

      // totais da turma (o pódio compartilhado pelo aluno não os mostra)
      const trio = d.semTotais ? [] : [
        [lista.length, lista.length === 1 ? "aluno" : "alunos"],
        [d.calorias ?? 0, "kcal da turma"],
        gam ? [d.xp ?? 0, "XP gerado"] : [tempoCurto(d.duracaoSeg), "de aula"],
      ];
      const w3 = (L - 2 * M - 40) / 3;
      trio.forEach(([v, rot], i) => {
        const x = M + i * (w3 + 20);
        ctx.fillStyle = t.suave;
        rr(ctx, x, y, w3, 132 * esc, 28);
        ctx.fill();
        txt(ctx, v, x + 26, y + 72 * esc, { px: pxQueCabe(ctx, String(v), 60, w3 - 52, 900, true), peso: 900, cor: t.texto, exp: true });
        txt(ctx, rot, x + 26, y + 110 * esc, { px: 26, peso: 600, cor: t.mudo, max: w3 - 36 });
      });
      if (trio.length) y += 132 * esc + 36 * esc;
      if (d.meta) {
        pilula(ctx, d.meta, M, y, { fundo: t.suave, cor: t.texto, px: 26, h: 56 });
        y += 56 + 26 * esc;
      }

      const base = A - 226; // acima da assinatura do personal
      if (!lista.length) {
        txt(ctx, "Ninguém teve a frequência registrada nesta aula.", L / 2, y + 120, { px: 34, peso: 700, cor: t.mudo, al: "center", max: L - 2 * M });
        return;
      }

      // pódio: os três primeiros, o primeiro maior e no centro
      const top = gam ? lista.slice(0, 3) : [];
      const resto = gam ? lista.slice(3) : lista;
      if (top.length) {
        const rBase = Math.round(Math.min(104, Math.max(64, (base - y) * (resto.length ? 0.2 : 0.3))) );
        const ordem = top.length === 3 ? [top[1], top[0], top[2]] : top.length === 2 ? [top[1], top[0]] : [top[0]];
        const col = (L - 2 * M) / Math.max(ordem.length, 3);
        const cy0 = y + rBase * 1.25 + 16;
        ordem.forEach((p, i) => {
          const centro = top.length === 1 ? L / 2 : M + col * (i + (3 - ordem.length) / 2) + col / 2;
          const primeiro = p.posicao === 1;
          const r = primeiro ? rBase * 1.18 : rBase * 0.9;
          const cy = primeiro ? cy0 - rBase * 0.12 : cy0 + rBase * 0.12;
          avatarRedondo(ctx, p.foto, p.nome, centro, cy, r, t, MEDALHA[p.posicao] || t.destaque);
          // medalha numerada
          ctx.fillStyle = MEDALHA[p.posicao] || t.destaque;
          ctx.beginPath();
          ctx.arc(centro + r * 0.78, cy + r * 0.78, 26, 0, Math.PI * 2);
          ctx.fill();
          txt(ctx, String(p.posicao), centro + r * 0.78, cy + r * 0.78 + 11, { px: 32, peso: 900, cor: "#1B1405", al: "center", exp: true });
          txt(ctx, String(p.nome || "Aluno").split(/\s+/)[0].toUpperCase(), centro, cy + r + 44, { px: 30, peso: 900, cor: t.texto, al: "center", max: col - 12, esp: 1 });
          txt(ctx, `${p.xp} XP`, centro, cy + r + 82, { px: 30, peso: 800, cor: primeiro ? "#F4BC12" : t.destaque, al: "center", exp: true });
        });
        y = cy0 + rBase * 1.18 + 96;
      }

      // os demais participantes, em duas colunas (foto pequena, nome, XP ou kcal)
      if (resto.length) {
        const linhasMax = Math.max(1, Math.floor((base - y) / (74 * esc)));
        const cabem = Math.min(resto.length, linhasMax * 2);
        const sobra = resto.length - cabem;
        const mostrados = sobra > 0 ? resto.slice(0, cabem - 1) : resto.slice(0, cabem);
        const extra = resto.length - mostrados.length;
        const altL = 74 * esc;
        const wC = (L - 2 * M - 24) / 2;
        const itens = extra > 0 ? [...mostrados, { extra }] : mostrados;
        const porColuna = Math.ceil(itens.length / 2);
        itens.forEach((p, i) => {
          const c = Math.floor(i / porColuna);
          const l = i % porColuna;
          const x = M + c * (wC + 24);
          const yy = y + l * altL;
          ctx.fillStyle = t.suave;
          rr(ctx, x, yy, wC, altL - 10, 20);
          ctx.fill();
          if (p.extra) {
            txt(ctx, `+${p.extra} ${p.extra === 1 ? "aluno" : "alunos"}`, x + wC / 2, yy + (altL - 10) / 2 + 11, { px: 30, peso: 800, cor: t.mudo, al: "center" });
            return;
          }
          const rr0 = (altL - 10) * 0.36;
          if (gam) txt(ctx, `${p.posicao}`, x + 20, yy + (altL - 10) / 2 + 11, { px: 28, peso: 900, cor: t.destaque, exp: true });
          avatarRedondo(ctx, p.foto, p.nome, x + (gam ? 84 : 52), yy + (altL - 10) / 2, rr0, t, "rgba(255,255,255,0.25)");
          const nx = x + (gam ? 84 : 52) + rr0 + 16;
          txt(ctx, String(p.nome || "Aluno").split(/\s+/)[0], nx, yy + (altL - 10) / 2 + 10, { px: 28, peso: 800, cor: t.texto, max: wC - (nx - x) - 130 });
          txt(ctx, gam ? `${p.xp} XP` : `${p.calorias || 0} kcal`, x + wC - 18, yy + (altL - 10) / 2 + 10, { px: 28, peso: 800, cor: t.destaque, al: "right", exp: true });
        });
      }
    },
  },

  agenda: {
    cap: "Agenda do dia",
    fundo: "noite",
    semTopo: true,
    semRodape: true,
    desenhar(ctx, L, A, d, o, m, t, { fotos, logo, avatar, marcaLogo }) {
      const esc = Math.max(0.85, Math.min(1.25, A / 1350));
      const id = d.identidade || {};
      const data = new Date(`${d.dia}T12:00:00`);
      const semana = data.toLocaleDateString("pt-BR", { weekday: "long" }).toUpperCase();
      const longa = data.toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" }).toUpperCase();

      // Cabeçalho: a marca do personal (foto ou logo) à frente.
      const r = 66;
      const cx = M + r;
      const cy = 64 + r;
      if (temPersonal(id)) {
        marcaVisual(ctx, { avatar, marcaLogo }, id, cx, cy, r, t, m);
      } else {
        ctx.fillStyle = "#FFFFFF";
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
        if (logo) ctx.drawImage(logo, cx - r * 0.86, cy - r * 0.86, r * 1.72, r * 1.72);
      }
      const tx = M + r * 2 + 30;
      txt(ctx, id.treinador || id.marca || "Foco Personal", tx, cy - 4, { px: 46, peso: 900, cor: t.texto, max: L - tx - M - 250 });
      txt(ctx, id.treinador && id.marca ? id.marca : "Agenda presencial", tx, cy + 42, { px: 30, peso: 600, cor: t.mudo, max: L - tx - M - 250 });
      pilula(ctx, "AGENDA DO DIA", L - M, 70, { fundo: t.destaque, cor: t.sobreDestaque, px: 24, h: 60, al: "right" });

      // Dia da semana grande e a data completa.
      let y = 300 * esc;
      const px = pxQueCabe(ctx, semana, 150 * esc, L - 2 * M);
      italico(ctx, M, y, () => txt(ctx, semana, 0, 0, { px, peso: 900, cor: t.texto, exp: true, brilho: rgba(m, 0.4) }));
      y += 62 * esc;
      txt(ctx, longa, M, y, { px: 40 * esc, peso: 800, cor: t.destaque, exp: true, esp: 2, max: L - 2 * M });
      y += 32 * esc;

      const alunos = (d.alunos || []).slice(0, 24);
      const extra = (d.alunos || []).length - alunos.length;
      const n = alunos.length + (extra > 0 ? 1 : 0);
      const qtd = (d.alunos || []).length;
      pilula(ctx, `${qtd} ${qtd === 1 ? "ALUNO TREINOU" : "ALUNOS TREINARAM"}`, M, y, { fundo: t.suave, cor: t.texto, px: 30, h: 64 });
      y += 64 + 48 * esc;

      // Grade de fotos: escolhe as colunas que dão a maior miniatura dentro do espaço livre.
      const base = A - 190;
      const largura = L - 2 * M;
      const altura = base - y;
      const gap = 26;
      const rotulo = 46;
      let melhor = { tam: 0, cols: 1 };
      for (let cols = 1; cols <= 6; cols += 1) {
        const linhas = Math.ceil(Math.max(n, 1) / cols);
        const tam = Math.min((largura - (cols - 1) * gap) / cols, (altura - linhas * rotulo - (linhas - 1) * gap) / linhas, 440);
        if (tam > melhor.tam) melhor = { tam, cols };
      }
      const { tam, cols } = melhor;
      const linhas = Math.ceil(Math.max(n, 1) / cols);
      const alto = linhas * (tam + rotulo) + (linhas - 1) * gap;
      const y0 = y + Math.max(0, (altura - alto) / 2);
      for (let i = 0; i < n; i += 1) {
        const lin = Math.floor(i / cols);
        const naLinha = Math.min(cols, n - lin * cols);
        const col = i % cols;
        const x0 = M + (largura - (naLinha * tam + (naLinha - 1) * gap)) / 2 + col * (tam + gap);
        const yy = y0 + lin * (tam + rotulo + gap);
        const mais = i >= alunos.length;
        ctx.save();
        rr(ctx, x0, yy, tam, tam, tam * 0.24);
        ctx.clip();
        if (mais) {
          ctx.fillStyle = t.suave;
          ctx.fillRect(x0, yy, tam, tam);
          txt(ctx, `+${extra + 1}`, x0 + tam / 2, yy + tam / 2 + tam * 0.14, { px: tam * 0.4, peso: 900, cor: t.texto, al: "center", exp: true });
        } else {
          foto(ctx, fotos[i], x0, yy, tam, tam, t);
        }
        ctx.restore();
        ctx.lineWidth = 4;
        ctx.strokeStyle = mais ? t.linha : rgba(m, 0.9);
        rr(ctx, x0, yy, tam, tam, tam * 0.24);
        ctx.stroke();
        const primeiro = mais ? "E MAIS" : String((alunos[i].nome || "Aluno").split(/\s+/)[0]).toUpperCase();
        txt(ctx, primeiro, x0 + tam / 2, yy + tam + 36, { px: Math.max(24, Math.min(36, tam * 0.15)), peso: 800, cor: t.texto, al: "center", max: tam + gap - 6, esp: 1 });
      }

      // Rodapé: marca do app, discreta.
      const yf = A - 120;
      ctx.fillStyle = t.linha;
      ctx.fillRect(M, yf - 40, L - 2 * M, 3);
      txt(ctx, "Treino presencial · feito no Foco Personal", M, yf + 14, { px: 30, peso: 600, cor: t.mudo, max: L - 2 * M - 100 });
      if (logo) {
        ctx.fillStyle = "#FFFFFF";
        rr(ctx, L - M - 62, yf - 26, 62, 62, 18);
        ctx.fill();
        ctx.drawImage(logo, L - M - 57, yf - 21, 52, 52);
      }
    },
  },
};

async function desenhar(tipo, dados, { formato = "feed", ocultar = false, semFotos = false } = {}) {
  const f = FORMATOS_IMAGEM.find((x) => x.id === formato) || FORMATOS_IMAGEM[0];
  const L = f.largura;
  const A = f.altura;
  const cartao = CARTOES[tipo];
  if (!cartao) throw new Error("Tipo de imagem desconhecido");
  try {
    await Promise.all([document.fonts.load(`900 40px ${FAM}`), document.fonts.load(`700 40px ${FAM}`), document.fonts.load(`500 40px ${FAM}`)]);
  } catch {
    /* sem a fonte da marca o desenho usa a do sistema */
  }
  const m = corDaMarca();
  const t = temaDe(cartao.fundo, m);
  const canvas = document.createElement("canvas");
  canvas.width = L;
  canvas.height = A;
  const ctx = canvas.getContext("2d");

  const id = dados.identidade || {};
  const [logo, avatar, marcaLogo, fotos] = await Promise.all([
    carregarImagem("/logo.png"),
    semFotos ? null : carregarImagem(id.fotoUrl),
    semFotos ? null : carregarImagem(id.logoUrl),
    Promise.all((dados.fotos || []).map((u) => (semFotos ? null : carregarImagem(u)))),
  ]);

  if (cartao.fundo === "marca") fundoMarca(ctx, L, A, m);
  else fundoNoite(ctx, L, A, m);
  const img = { fotos, logo, avatar, marcaLogo };
  if (!cartao.semTopo) topo(ctx, L, cartao.cap.toUpperCase(), t, img, id, m);
  cartao.desenhar(ctx, L, A, dados, { ocultar }, m, t, img);
  if (!cartao.semRodape) rodape(ctx, L, A, id, t, img, m);

  return new Promise((resolve, reject) => {
    try {
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Imagem não gerada"))), "image/png");
    } catch (err) {
      reject(err);
    }
  });
}

// Gera o PNG. Se o navegador bloquear as fotos (servidor sem CORS), refaz sem elas e avisa em `fotosOmitidas`.
export async function gerarImagem(tipo, dados, opcoes = {}) {
  try {
    return { blob: await desenhar(tipo, dados, opcoes), fotosOmitidas: false };
  } catch (err) {
    const temFoto = (dados.fotos && dados.fotos.some(Boolean)) || (dados.identidade && (dados.identidade.fotoUrl || dados.identidade.logoUrl));
    if (opcoes.semFotos || !temFoto) throw err;
    return { blob: await desenhar(tipo, dados, { ...opcoes, semFotos: true }), fotosOmitidas: true };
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

// Quem aparece no rodapé: o personal do aluno.
export const identidadeDoAluno = (aluno) => ({ treinador: aluno?.treinadorNome || null, marca: aluno?.marca || null, fotoUrl: aluno?.treinadorFotoUrl || null, logoUrl: aluno?.treinadorLogoUrl || null });

// O mesmo para quem é o próprio personal (ele gera cartões com a marca dele).
export const identidadeDoPersonal = (t) => ({ treinador: t?.nome || null, marca: t?.marca || null, fotoUrl: t?.fotoUrl || null, logoUrl: t?.logoUrl || null });
