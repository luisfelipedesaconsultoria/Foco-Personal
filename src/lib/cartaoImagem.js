// Gerador único de imagens para compartilhar (Instagram, WhatsApp): avaliação, comparativo de fotos, relatório,
// recorde, treino concluído e a semana. Tudo é desenhado no próprio aparelho, na cor da marca do personal e com
// o nome e a foto dele no rodapé. Nada sai do aparelho além do que a pessoa escolher compartilhar.

export const FORMATOS_IMAGEM = [
  { id: "feed", rotulo: "Feed", largura: 1080, altura: 1350 },
  { id: "story", rotulo: "Story", largura: 1080, altura: 1920 },
  { id: "quadrado", rotulo: "Quadrado", largura: 1080, altura: 1080 },
];

const FAM = '"Archivo", "Figtree", system-ui, -apple-system, "Segoe UI", sans-serif';
const M = 84; // margem lateral

function corDaMarca() {
  const bruto = getComputedStyle(document.documentElement).getPropertyValue("--c-marca").trim();
  const [r, g, b] = bruto.split(/\s+/).map(Number);
  return [r, g, b].every(Number.isFinite) ? [r, g, b] : [49, 225, 122];
}
function corSobreMarca([r, g, b]) {
  // Texto escuro ou claro conforme a luminosidade da marca.
  return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? "#101410" : "#FFFFFF";
}
const rgb = ([r, g, b], a = 1) => `rgba(${r},${g},${b},${a})`;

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

function cortar(ctx, texto, largura) {
  let t = String(texto ?? "");
  if (ctx.measureText(t).width <= largura) return t;
  while (t.length > 1 && ctx.measureText(`${t}…`).width > largura) t = t.slice(0, -1);
  return `${t}…`;
}
function escrever(ctx, texto, x, y, { px = 40, peso = 600, cor = "#000", al = "left", max = 0, expandida = false } = {}) {
  ctx.font = `${peso} ${px}px ${FAM}`;
  if ("fontStretch" in ctx) ctx.fontStretch = expandida ? "expanded" : "normal";
  ctx.fillStyle = cor;
  ctx.textAlign = al;
  ctx.fillText(max ? cortar(ctx, texto, max) : String(texto ?? ""), x, y);
}
// Quebra em linhas (no máximo `linhas`) e devolve o y logo abaixo do texto.
function paragrafo(ctx, texto, x, y, largura, altura, linhas, estilo) {
  ctx.font = `${estilo.peso || 600} ${estilo.px}px ${FAM}`;
  const palavras = String(texto || "").split(/\s+/).filter(Boolean);
  const saida = [];
  let atual = "";
  for (const p of palavras) {
    const teste = atual ? `${atual} ${p}` : p;
    if (ctx.measureText(teste).width > largura && atual) {
      saida.push(atual);
      atual = p;
    } else atual = teste;
  }
  if (atual) saida.push(atual);
  const usadas = saida.slice(0, linhas);
  if (saida.length > linhas) usadas[linhas - 1] = `${usadas[linhas - 1].replace(/\s+\S*$/, "")}…`;
  usadas.forEach((l, i) => escrever(ctx, l, x, y + i * altura, { ...estilo, al: "left" }));
  return y + usadas.length * altura;
}
function retanguloArredondado(ctx, x, y, w, h, r) {
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
}
// Foto no formato "cover" dentro do retângulo; sem foto, um bloco neutro com o aviso.
function foto(ctx, img, x, y, w, h, r, tema) {
  ctx.save();
  retanguloArredondado(ctx, x, y, w, h, r);
  ctx.clip();
  if (img) {
    const escala = Math.max(w / img.width, h / img.height);
    const sw = w / escala;
    const sh = h / escala;
    ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, y, w, h);
  } else {
    ctx.fillStyle = tema.suave;
    ctx.fillRect(x, y, w, h);
    escrever(ctx, "Sem foto", x + w / 2, y + h / 2, { px: 34, peso: 600, cor: tema.mudo, al: "center" });
  }
  ctx.restore();
}
function pilula(ctx, texto, x, y, tema, { fundo, cor } = {}) {
  ctx.font = `800 30px ${FAM}`;
  const w = ctx.measureText(texto).width + 44;
  ctx.fillStyle = fundo || "rgba(0,0,0,0.6)";
  retanguloArredondado(ctx, x, y, w, 52, 26);
  ctx.fill();
  escrever(ctx, texto, x + 22, y + 37, { px: 30, peso: 800, cor: cor || "#FFFFFF" });
  return w;
}

function temaDe(nome, marca) {
  const sobre = corSobreMarca(marca);
  if (nome === "escuro") return { fundo: "#12120F", texto: "#F5F3EE", mudo: "rgba(245,243,238,0.62)", suave: "rgba(245,243,238,0.1)", linha: "rgba(245,243,238,0.18)", destaque: rgb(marca), sobreDestaque: sobre };
  if (nome === "marca") return { fundo: rgb(marca), texto: sobre, mudo: sobre === "#FFFFFF" ? "rgba(255,255,255,0.75)" : "rgba(16,20,16,0.68)", suave: "rgba(0,0,0,0.14)", linha: "rgba(0,0,0,0.2)", destaque: sobre, sobreDestaque: rgb(marca) };
  return { fundo: "#F6F3EC", texto: "#17160F", mudo: "rgba(23,22,15,0.6)", suave: "rgba(23,22,15,0.08)", linha: "rgba(23,22,15,0.16)", destaque: rgb(marca.map((v) => Math.round(v * 0.72))), sobreDestaque: "#FFFFFF" };
}

// ---------- corpos de cada tipo de imagem ----------
// c = área livre { x, y, w, h }. Devolvem nada: só desenham.
const CORPOS = {
  semana(ctx, c, d, o, t) {
    const destaque = d.semanasSeguidas > 0 ? d.semanasSeguidas : d.diasSemana;
    escrever(ctx, destaque, c.x + c.w / 2, c.y + c.h * 0.55, { px: Math.min(420, c.h * 0.7), peso: 800, cor: t.destaque, al: "center", expandida: true });
    const legenda = d.semanasSeguidas > 0 ? (d.semanasSeguidas === 1 ? "semana seguida treinando" : "semanas seguidas treinando") : destaque === 1 ? "dia de treino esta semana" : "dias de treino esta semana";
    escrever(ctx, legenda, c.x + c.w / 2, c.y + c.h * 0.55 + 90, { px: 54, peso: 700, cor: t.texto, al: "center" });
    escrever(ctx, `${d.diasSemana} de ${d.meta} dias na semana  ·  ${d.totalSessoes} treinos no total`, c.x + c.w / 2, c.y + c.h * 0.55 + 165, { px: 38, peso: 500, cor: t.mudo, al: "center" });
  },

  treino(ctx, c, d, o, t) {
    const itens = [
      [d.series, d.previstas ? `séries de ${d.previstas}` : "séries"],
      [d.volume ? Math.round(d.volume).toLocaleString("pt-BR") : "—", "kg levantados"],
      [d.duracao || "—", "de treino"],
      [d.xp != null ? `+${d.xp}` : "—", "XP ganhos"],
    ];
    const w = (c.w - 28) / 2;
    const h = Math.min(250, (c.h - 28) / 2);
    itens.forEach(([valor, rotulo], i) => {
      const x = c.x + (i % 2) * (w + 28);
      const y = c.y + Math.floor(i / 2) * (h + 28);
      ctx.fillStyle = t.suave;
      retanguloArredondado(ctx, x, y, w, h, 36);
      ctx.fill();
      escrever(ctx, valor, x + 36, y + h * 0.58, { px: 92, peso: 800, cor: t.texto, expandida: true, max: w - 60 });
      escrever(ctx, rotulo, x + 36, y + h * 0.58 + 52, { px: 34, peso: 600, cor: t.mudo, max: w - 60 });
    });
    if (d.exercicios && d.exercicios.length) {
      const y0 = c.y + 2 * (h + 28) + 24;
      escrever(ctx, d.exercicios.slice(0, 4).join("  ·  "), c.x, y0 + 30, { px: 34, peso: 600, cor: t.mudo, max: c.w });
    }
  },

  avaliacao(ctx, c, d, o, t) {
    let y = c.y;
    if (d.destaque) {
      escrever(ctx, d.destaque.valor, c.x, y + 150, { px: 170, peso: 800, cor: t.destaque, expandida: true, max: c.w });
      escrever(ctx, d.destaque.rotulo, c.x, y + 215, { px: 44, peso: 700, cor: t.texto, max: c.w });
      y += 290;
    }
    if (o.ocultar) {
      const melhoraram = (d.linhas || []).filter((l) => l.bom === true).length;
      escrever(ctx, melhoraram ? `${melhoraram} ${melhoraram === 1 ? "indicador melhorou" : "indicadores melhoraram"}` : "Avaliação feita", c.x, y + 70, { px: 58, peso: 800, cor: t.texto, max: c.w });
      escrever(ctx, "desde a avaliação anterior", c.x, y + 130, { px: 38, peso: 500, cor: t.mudo });
      return;
    }
    const linhas = (d.linhas || []).slice(0, Math.max(3, Math.floor((c.y + c.h - y) / 96)));
    linhas.forEach((l, i) => {
      const yy = y + i * 96;
      ctx.fillStyle = t.linha;
      ctx.fillRect(c.x, yy, c.w, 2);
      escrever(ctx, l.rotulo, c.x, yy + 62, { px: 40, peso: 500, cor: t.mudo, max: c.w * 0.5 });
      const dir = l.delta ? `  ${l.delta > 0 ? "+" : ""}${String(l.delta).replace(".", ",")}` : "";
      ctx.font = `800 44px ${FAM}`;
      const wDelta = dir ? ctx.measureText(dir).width : 0;
      escrever(ctx, l.valor, c.x + c.w - wDelta, yy + 62, { px: 44, peso: 800, cor: t.texto, al: "right", max: c.w * 0.45 });
      if (dir) escrever(ctx, dir, c.x + c.w, yy + 62, { px: 44, peso: 800, cor: l.bom === false ? "#E5484D" : l.bom === true ? t.destaque : t.mudo, al: "right" });
    });
  },

  comparativo(ctx, c, d, o, t) {
    const gap = 24;
    const w = (c.w - gap) / 2;
    const reservado = d.variacoes && d.variacoes.length && !o.ocultar ? 190 : 80;
    const h = Math.min(w * 1.33, c.h - reservado);
    [d.antes, d.depois].forEach((lado, i) => {
      const x = c.x + i * (w + gap);
      foto(ctx, o.fotos ? o.fotos[i] : null, x, c.y, w, h, 34, t);
      if (lado && lado.data) pilula(ctx, lado.data, x + 20, c.y + 20, t, i === 1 ? { fundo: t.destaque, cor: t.sobreDestaque } : {});
    });
    let y = c.y + h + 70;
    if (d.posicao) escrever(ctx, d.posicao, c.x, y, { px: 36, peso: 600, cor: t.mudo });
    if (d.variacoes && d.variacoes.length && !o.ocultar) {
      y += 30;
      d.variacoes.slice(0, 3).forEach((v, i) => {
        const x = c.x + i * (c.w / Math.min(3, d.variacoes.length));
        escrever(ctx, v.valor, x, y + 70, { px: 70, peso: 800, cor: t.texto, expandida: true });
        escrever(ctx, v.rotulo, x, y + 112, { px: 32, peso: 600, cor: t.mudo });
      });
    }
  },

  relatorio(ctx, c, d, o, t) {
    escrever(ctx, d.grande, c.x, c.y + 190, { px: 220, peso: 800, cor: t.destaque, expandida: true, max: c.w });
    escrever(ctx, d.legenda, c.x, c.y + 262, { px: 48, peso: 700, cor: t.texto, max: c.w });
    let y = c.y + 340;
    if (d.barras && d.barras.length) {
      const alturaMax = Math.min(300, c.h - 560);
      if (alturaMax > 90) {
        const n = d.barras.length;
        const largura = (c.w - (n - 1) * 20) / n;
        const maior = Math.max(...d.barras.map((b) => b.valor), 1);
        d.barras.forEach((b, i) => {
          const hb = Math.max(14, (b.valor / maior) * alturaMax);
          ctx.fillStyle = b.destaque ? t.destaque : t.suave;
          retanguloArredondado(ctx, c.x + i * (largura + 20), y + alturaMax - hb, largura, hb, 14);
          ctx.fill();
          escrever(ctx, b.rotulo, c.x + i * (largura + 20) + largura / 2, y + alturaMax + 44, { px: 30, peso: 600, cor: t.mudo, al: "center", max: largura + 10 });
        });
        y += alturaMax + 110;
      }
    }
    (d.linhas || []).slice(0, 3).forEach((l, i) => escrever(ctx, l, c.x, y + i * 56, { px: 38, peso: 600, cor: t.texto, max: c.w }));
  },

  recorde(ctx, c, d, o, t) {
    escrever(ctx, d.exercicio, c.x, c.y + 70, { px: 56, peso: 700, cor: t.texto, max: c.w });
    escrever(ctx, d.valor, c.x, c.y + 330, { px: 300, peso: 800, cor: t.destaque, expandida: true, max: c.w });
    escrever(ctx, d.unidade, c.x, c.y + 410, { px: 64, peso: 700, cor: t.texto });
    if (d.detalhe) paragrafo(ctx, d.detalhe, c.x, c.y + 520, c.w, 56, 2, { px: 40, peso: 500, cor: t.mudo });
  },
};

const CABECALHO = {
  semana: { cap: "Minha semana", tema: "claro" },
  treino: { cap: "Treino concluído", tema: "marca" },
  avaliacao: { cap: "Avaliação física", tema: "escuro" },
  comparativo: { cap: "Antes e depois", tema: "claro" },
  relatorio: { cap: "Meu relatório", tema: "marca" },
  recorde: { cap: "Novo recorde", tema: "escuro" },
};

async function desenhar(tipo, dados, { formato = "feed", ocultar = false, semFotos = false } = {}) {
  const f = FORMATOS_IMAGEM.find((x) => x.id === formato) || FORMATOS_IMAGEM[0];
  const L = f.largura;
  const A = f.altura;
  const corpo = CORPOS[tipo];
  if (!corpo) throw new Error("Tipo de imagem desconhecido");
  try {
    await Promise.all([document.fonts.load(`800 40px ${FAM}`), document.fonts.load(`500 40px ${FAM}`)]);
  } catch {
    /* sem a fonte da marca o desenho usa a do sistema */
  }
  const marca = corDaMarca();
  const cab = CABECALHO[tipo];
  const t = temaDe(cab.tema, marca);
  const canvas = document.createElement("canvas");
  canvas.width = L;
  canvas.height = A;
  const ctx = canvas.getContext("2d");

  const id = dados.identidade || {};
  const [avatar, fotos] = await Promise.all([
    semFotos ? null : carregarImagem(id.fotoUrl),
    Promise.all((dados.fotos || []).map((u) => (semFotos ? null : carregarImagem(u)))),
  ]);

  ctx.fillStyle = t.fundo;
  ctx.fillRect(0, 0, L, A);
  // Faixa de cor no topo (nas imagens que não são cor da marca inteira).
  if (cab.tema !== "marca") {
    ctx.fillStyle = rgb(marca);
    ctx.fillRect(0, 0, L, 18);
  }

  // Cabeçalho
  escrever(ctx, cab.cap.toUpperCase(), M, 150, { px: 30, peso: 800, cor: t.mudo });
  const yTitulo = paragrafo(ctx, dados.titulo || "", M, 236, L - 2 * M, 76, 2, { px: 68, peso: 800, cor: t.texto, expandida: true });
  if (dados.subtitulo) escrever(ctx, dados.subtitulo, M, yTitulo + 2, { px: 38, peso: 500, cor: t.mudo, max: L - 2 * M });

  // Corpo
  const topo = Math.max(330, yTitulo + 56);
  const rodapeY = A - 230;
  corpo(ctx, { x: M, y: topo, w: L - 2 * M, h: rodapeY - topo - 20 }, dados, { ocultar, fotos }, t);

  // Rodapé: quem treina com quem
  ctx.fillStyle = t.linha;
  ctx.fillRect(M, rodapeY, L - 2 * M, 2);
  const r = 52;
  const cx = M + r;
  const cy = rodapeY + 40 + r;
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  if (avatar) {
    const e = Math.max((r * 2) / avatar.width, (r * 2) / avatar.height);
    ctx.drawImage(avatar, cx - (avatar.width * e) / 2, cy - (avatar.height * e) / 2, avatar.width * e, avatar.height * e);
  } else {
    ctx.fillStyle = cab.tema === "marca" ? "rgba(0,0,0,0.25)" : rgb(marca);
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    const ini = String(id.treinador || id.marca || "F").trim().split(/\s+/).slice(0, 2).map((p) => p[0]).join("").toUpperCase();
    escrever(ctx, ini, cx, cy + 15, { px: 42, peso: 800, cor: cab.tema === "marca" ? "#FFFFFF" : corSobreMarca(marca), al: "center" });
  }
  ctx.restore();
  const tx = M + r * 2 + 28;
  escrever(ctx, id.treinador ? `Treino com ${id.treinador}` : id.marca ? `Treino com ${id.marca}` : "Treino com foco", tx, cy - 6, { px: 42, peso: 800, cor: t.texto, max: L - tx - M });
  escrever(ctx, id.treinador && id.marca ? `${id.marca}  ·  Foco Personal` : "Foco Personal", tx, cy + 40, { px: 32, peso: 500, cor: t.mudo, max: L - tx - M });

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
    if (opcoes.semFotos || !(dados.fotos && dados.fotos.length) && !(dados.identidade && dados.identidade.fotoUrl)) throw err;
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
export const identidadeDoAluno = (aluno) => ({ treinador: aluno?.treinadorNome || null, marca: aluno?.marca || null, fotoUrl: aluno?.treinadorFotoUrl || null });
