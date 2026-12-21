// Curadoria de vídeos de execução para a biblioteca de exercícios.
// Para cada exercício busca no YouTube vídeos CURTOS, de demonstração direta (sem apresentação nem
// explicação falada), recentes e que podem ser incorporados no app. Escolhe o melhor por nota e grava
// functions/lib/catalogo/videos.json ({ nome: { id, vertical, seg, pub, canal, titulo, nota, fala } }).
//
// Uso: node scripts/buscar-videos.mjs [--so "parte do nome"] [--refazer] [--conc 3]
// O progresso fica em .cache-videos/ (continua de onde parou). Não precisa de chave nenhuma.

import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import crypto from 'node:crypto';

const require = createRequire(import.meta.url);
const { NOVOS: NOVOS_1 } = require('../functions/lib/catalogo/exercicios-novos.js');
const { LOTE2 } = require('../functions/lib/catalogo/exercicios-lote2.js');
const { LOTE3 } = require('../functions/lib/catalogo/exercicios-lote3.js');
const { LOTE4 } = require('../functions/lib/catalogo/exercicios-lote4.js');
const { LOTE5 } = require('../functions/lib/catalogo/exercicios-lote5.js');
const { LOTE6 } = require('../functions/lib/catalogo/exercicios-lote6.js');
const { LOTE7 } = require('../functions/lib/catalogo/exercicios-lote7.js');
const { TESTES: TESTES_PROTOCOLO } = require('../functions/lib/catalogo/exercicios-testes.js');
const NOVOS = [...NOVOS_1, ...LOTE2, ...LOTE3, ...LOTE4, ...LOTE5, ...LOTE6, ...LOTE7, ...TESTES_PROTOCOLO];
const { EXISTENTES_EN } = require('../functions/lib/catalogo/exercicios-existentes.js');

const RAIZ = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const SAIDA = path.join(RAIZ, 'functions/lib/catalogo/videos.json');
const CACHE = path.join(RAIZ, '.cache-videos');
fs.mkdirSync(CACHE, { recursive: true });

const args = process.argv.slice(2);
const opc = (n) => (args.includes(n) ? args[args.indexOf(n) + 1] : null);
const SO = opc('--so');
const CONC = Number(opc('--conc')) || 3;
const REFAZER = args.includes('--refazer');
// --pais US: busca como alguém de fora do Brasil (vídeos em inglês, de canais estrangeiros).
const PAIS = opc('--pais') || 'BR';
const IDIOMA = PAIS === 'BR' ? 'pt-BR' : 'en';
// --ingles: a segunda consulta também é em inglês (sem a busca em português).
const INGLES = args.includes('--ingles');
// --sem-fala: só aceita vídeo sem narração (sem legenda automática) e que possa ser incorporado.
const SEM_FALA = args.includes('--sem-fala');
// --ergo: consultas para equipamento funcionando (sem "exercise").
const ERGO = args.includes('--ergo');
// --max-seg: duração máxima aceita (padrão 90 s; sequências de alongamento aceitam mais).
const MAX_SEG = Number(opc('--max-seg')) || 90;

// Título em português: com --pais fora do Brasil, a escolha prefere vídeos de fora.
const PT = /[ãõç]|\b(de|do|da|dos|das|para|com|como|exerc[ií]cio|alongamento|treino|simples)\b/i;
const ERGO_RUIM = /form|technique|tutorial|how to|guide|review|tips|learn|proper|explained|mistake|stop |beginner|class|follow|workout|[0-9]+ ?min|vs |best|worth|unboxing|assembly/i;
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
const sem = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

async function baixar(url) {
  const arq = path.join(CACHE, crypto.createHash('sha1').update(url).digest('hex') + '.html');
  if (fs.existsSync(arq)) return fs.readFileSync(arq, 'utf8');
  for (let t = 0; t < 4; t++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': UA, 'Accept-Language': 'pt-BR,pt;q=0.9,en;q=0.5', Cookie: 'CONSENT=YES+1; SOCS=CAI' } });
      if (r.ok) {
        const txt = await r.text();
        fs.writeFileSync(arq, txt);
        await dormir(900);
        return txt;
      }
    } catch {
      /* tenta de novo */
    }
    // Limitação de requisições do YouTube: espera mais a cada tentativa em vez de gravar uma falha.
    await dormir(15000 * (t + 1));
  }
  throw new Error('YouTube não respondeu (limite de requisições)');
}

// Extrai um objeto JSON que começa depois de `marcador` (conta as chaves).
function jsonApos(html, marcador) {
  const i = html.indexOf(marcador);
  if (i < 0) return null;
  let j = html.indexOf('{', i);
  let nivel = 0;
  let emTexto = false;
  let esc = false;
  for (let k = j; k < html.length; k++) {
    const c = html[k];
    if (emTexto) {
      if (esc) esc = false;
      else if (c === '\\') esc = true;
      else if (c === '"') emTexto = false;
    } else if (c === '"') emTexto = true;
    else if (c === '{') nivel++;
    else if (c === '}' && --nivel === 0) {
      try {
        return JSON.parse(html.slice(j, k + 1));
      } catch {
        return null;
      }
    }
  }
  return null;
}

function segundos(texto) {
  if (!texto) return null;
  const p = texto.split(':').map(Number);
  return p.reduce((t, n) => t * 60 + n, 0);
}

// Resultados da busca: vídeos comuns e Shorts.
function candidatos(html) {
  const d = jsonApos(html, 'var ytInitialData =') || jsonApos(html, 'ytInitialData =');
  const out = new Map();
  const visitar = (o) => {
    if (!o || typeof o !== 'object') return;
    if (o.videoRenderer?.videoId) {
      const v = o.videoRenderer;
      out.set(v.videoId, { id: v.videoId, titulo: v.title?.runs?.[0]?.text || '', seg: segundos(v.lengthText?.simpleText), pub: v.publishedTimeText?.simpleText || '', canal: v.ownerText?.runs?.[0]?.text || '' });
    }
    const reel = o.reelWatchEndpoint?.videoId;
    if (reel && !out.has(reel)) out.set(reel, { id: reel, titulo: '', seg: null, pub: '', canal: '', short: true });
    if (o.shortsLockupViewModel) {
      const id = o.shortsLockupViewModel.onTap?.innertubeCommand?.reelWatchEndpoint?.videoId;
      const t = o.shortsLockupViewModel.overlayMetadata?.primaryText?.content || '';
      const acess = o.shortsLockupViewModel.accessibilityText || '';
      const dur = acess.match(/(\d+)\s*segundos?/i);
      if (id) out.set(id, { id, titulo: t, seg: dur ? Number(dur[1]) : null, pub: '', canal: '', short: true });
    }
    for (const k in o) visitar(o[k]);
  };
  if (d) visitar(d);
  return [...out.values()];
}

async function detalhes(id) {
  const html = await baixar(`https://www.youtube.com/watch?v=${id}&hl=pt-BR`);
  const r = jsonApos(html, 'var ytInitialPlayerResponse =') || jsonApos(html, 'ytInitialPlayerResponse =');
  if (!r) return null;
  const vd = r.videoDetails || {};
  const mf = r.microformat?.playerMicroformatRenderer || {};
  const faixas = r.captions?.playerCaptionsTracklistRenderer?.captionTracks || [];
  const fmt = (r.streamingData?.adaptiveFormats || []).find((f) => f.width && f.height);
  return {
    id,
    titulo: vd.title || '',
    canal: vd.author || '',
    seg: Number(vd.lengthSeconds) || null,
    ao_vivo: !!vd.isLiveContent,
    embed: r.playabilityStatus?.status === 'OK' && (mf.isUnlisted === false || mf.isUnlisted === undefined) && r.playabilityStatus?.playableInEmbed !== false,
    publicado: (mf.publishDate || mf.uploadDate || '').slice(0, 10),
    views: Number(vd.viewCount) || 0,
    fala: faixas.some((f) => f.kind === 'asr') ? 'auto' : faixas.length ? 'legenda' : 'nao',
    vertical: fmt ? fmt.height > fmt.width : false,
  };
}

const RUIM = /como fazer|aprenda|aprende|tutorial|dicas?\b|erros?\b|passo a passo|explica|\bvs\b|top ?\d|\d+ (exerc|dicas|erros)|treino completo|aula\b|curso|ensin|por ?que|segredo|anatomia|biomec|guia|ranking|melhor(es)?\b|pior(es)?\b|mito|verdade|review|an[aá]lise|reaction|react\b|vlog|rotina|meu treino|desafio|challenge|full workout|workout routine|how to|tips|mistakes|vs\.|explained|tutorial|beginner'?s guide|complete guide/i;
const HYPE = /viral|insane|crazy|😱|🔥|💀|🤯|😳|motivation|motiva[cç][aã]o|\bfail\b|\bpr\b|new pr|d+ ?(kg|lbs?|k\b)|shortvideo|trending|fyp|asmr|#gym ?(motivation|life|bro)|bodybuilder|cutting|bulking|transformation|before and after|antes e depois|promo|cupom|desconto|suplement|whey/i;
// Títulos de dica, correção ou "erro comum": o que queremos é só a demonstração do movimento.
const RUIM2 = /stop |never|don.?t|avoid|mistake|wrong|errad|master |fix |are you|anatomy|best |worst |nunca|pare de|cuidado|variations|(^| )vs( |$)|correct form|proper form|perfect form|do.s &/i;
const STOP = new Set(['com', 'na', 'no', 'de', 'do', 'da', 'em', 'a', 'o', 'e', 'para', 'the', 'of', 'with', 'on', 'and', 'in', 'to', 'minutos', 'segundos', 'metros', 'repeticoes']);

function tokens(texto) {
  return sem(texto.replace(/\([^)]*\)/g, ' '))
    .replace(/[^a-z0-9 ]+/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 3 && !STOP.has(t));
}

function combina(titulo, nome, en) {
  const t = sem(titulo);
  const parte = (lista) => {
    if (!lista.length) return 0;
    const ok = lista.filter((x) => t.includes(x.slice(0, Math.max(4, x.length - 2)))).length;
    return ok / lista.length;
  };
  return Math.max(parte(tokens(nome)), parte(tokens(en)));
}

function pontuar(c, nome, en) {
  let n = 0;
  const m = combina(c.titulo, nome, en);
  n += m * 45;
  if (c.seg != null) {
    if (c.seg >= 6 && c.seg <= 40) n += 30;
    else if (c.seg <= 60) n += 24;
    else if (c.seg <= 90) n += 10;
    else n -= 40;
  }
  n += c.fala === 'nao' ? 30 : c.fala === 'legenda' ? 0 : -22;
  const ano = Number((c.publicado || '').slice(0, 4)) || 2018;
  n += Math.max(0, Math.min(20, (ano - 2019) * 4));
  n += Math.min(10, Math.log10(Math.max(1, c.views)) * 1.6);
  if (RUIM.test(c.titulo)) n -= 40;
  if (HYPE.test(c.titulo)) n -= 35;
  if ((c.titulo.match(/#/g) || []).length > 3) n -= 15;
  if (c.titulo.length <= 70) n += 5;
  return { nota: Math.round(n * 10) / 10, combina: Math.round(m * 100) };
}

// "há 3 meses" -> ano aproximado de publicação (a busca não traz a data exata).
function anoDoTexto(t) {
  const m = String(t || '').match(/(\d+)\s*(ano|anos|mês|meses|semana|semanas|dia|dias|hora|horas)/i);
  if (!m) return null;
  const n = Number(m[1]);
  const u = m[2].toLowerCase();
  const anos = u.startsWith('ano') ? n : u.startsWith('m') ? n / 12 : 0;
  return Math.round((2026.9 - anos) * 10) / 10;
}

// Modo leve (sem abrir a página de cada vídeo): usa só o que a busca informa e confere se o vídeo pode ser incorporado (oEmbed).
async function incorporavel(id) {
  try {
    const r = await fetch('https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent('https://www.youtube.com/watch?v=' + id), { headers: { 'User-Agent': UA } });
    await dormir(300);
    return r.ok;
  } catch {
    return false;
  }
}

const lerSaida = () => (fs.existsSync(SAIDA) ? JSON.parse(fs.readFileSync(SAIDA, 'utf8')) : {});
const resultado = lerSaida();
const salvar = () => fs.writeFileSync(SAIDA, JSON.stringify(Object.fromEntries(Object.entries(resultado).sort(([a], [b]) => a.localeCompare(b, 'pt-BR'))), null, 1));

// --nomes "a|b" ou --nomes-arquivo lista.json (vetor de nomes): só estes exercícios.
const NOMES = opc('--nomes-arquivo') ? JSON.parse(fs.readFileSync(opc('--nomes-arquivo'), 'utf8')) : opc('--nomes') ? opc('--nomes').split('|') : null;
const lista = [...Object.entries(EXISTENTES_EN).map(([nome, en]) => ({ nome, en })), ...NOVOS.map((l) => ({ nome: l[0], en: l[5] }))].filter((e) => !SO || sem(e.nome).includes(sem(SO))).filter((e) => !NOMES || NOMES.includes(e.nome));

async function curar({ nome, en }) {
  if (resultado[nome] && resultado[nome].id && !REFAZER) return;
  if (resultado[nome] && !resultado[nome].id && !REFAZER && !args.includes('--falhas')) return;
  const limpo = nome.replace(/\([^)]*\)/g, '').trim();
  const SEQ = MAX_SEG > 90 && !ERGO;
  const consultas = ERGO ? [`${en}`, `${en} gym machine in use`] : SEQ ? [`${en} routine`, `${en} full routine follow along`] : [`${en} exercise #shorts`, INGLES ? `${en} demonstration` : `${limpo} execução #shorts`];
  const brutos = new Map();
  for (const q of consultas) {
    // sp=EgIYAQ%3D%3D: só vídeos com menos de 4 minutos.
    const html = await baixar(`https://www.youtube.com/results?search_query=${encodeURIComponent(q)}&sp=EgIYAQ%253D%253D&hl=${IDIOMA}&gl=${PAIS}`);
    for (const c of candidatos(html)) if (!brutos.has(c.id)) brutos.set(c.id, c);
  }
  // Pré-seleção barata: curtos (ou Shorts) e com título compatível quando ele existe.
  const pre = [...brutos.values()]
    .filter((c) => c.seg == null || (c.seg >= 5 && c.seg <= MAX_SEG))
    .map((c) => ({ ...c, pre: (c.titulo ? combina(c.titulo, nome, en) : 0.5) * 40 + (c.short ? 12 : 0) + (c.seg != null && c.seg <= 45 ? 10 : 0) - (RUIM.test(c.titulo) ? 40 : 0) }))
    .sort((a, b) => b.pre - a.pre)
    .slice(0, 6);

  let melhor = null;
  const vistos = [];
  for (const c of pre) {
    if (!c.titulo || (c.seg != null && (c.seg < 5 || c.seg > MAX_SEG))) continue;
    const m = combina(c.titulo, nome, en);
    if (m < 0.5) continue;
    let semFalaOk = true;
    if (SEM_FALA) {
      const d = await detalhes(c.id);
      if (!d || !d.embed) continue;
      semFalaOk = d.fala === 'nao';
    }
    const ano = anoDoTexto(c.pub);
    let nota = m * 45 + (c.seg != null ? (SEQ ? (c.seg >= 45 ? 30 : c.seg >= 25 ? 18 : 6) : c.seg <= 40 ? 30 : c.seg <= 60 ? 24 : 10) : 22) + 10 + (ano ? Math.max(0, Math.min(20, (ano - 2019) * 4)) : 10);
    if (PAIS !== 'BR' && PT.test(c.titulo)) nota -= 30;
    // Equipamento funcionando: nada de aula, dica ou treino guiado, e vídeo sem fala vale mais.
    if (ERGO && ERGO_RUIM.test(c.titulo)) nota -= 50;
    if (!semFalaOk) nota -= 25;
    if (RUIM.test(c.titulo)) nota -= 40;
    if (HYPE.test(c.titulo)) nota -= 35;
    if (RUIM2.test(c.titulo)) nota -= 45;
    if ((c.titulo.match(/#/g) || []).length > 3) nota -= 15;
    if (c.titulo.length <= 70) nota += 5;
    vistos.push({ id: c.id, nota: Math.round(nota), t: c.titulo.slice(0, 50) });
    if (!melhor || nota > melhor.nota) melhor = { id: c.id, vertical: !!c.short, seg: c.seg, pub: c.pub, canal: c.canal, titulo: c.titulo, nota: Math.round(nota * 10) / 10, fala: 'desconhecido', combina: Math.round(m * 100) };
  }
  // Confere o melhor (e o segundo) por oEmbed: precisa permitir incorporar em outros sites.
  const ordem = vistos.sort((a, b) => b.nota - a.nota).slice(0, 3);
  if (melhor && !(await incorporavel(melhor.id))) {
    melhor = null;
    for (const v of ordem.slice(1)) if (await incorporavel(v.id)) { const c = pre.find((x) => x.id === v.id); melhor = { id: c.id, vertical: !!c.short, seg: c.seg, pub: c.pub, canal: c.canal, titulo: c.titulo, nota: v.nota, fala: 'desconhecido', combina: 0 }; break; }
  }
  resultado[nome] = melhor || { id: null, motivo: 'sem candidato bom', vistos: vistos.slice(0, 3) };
  salvar();
  console.log(melhor ? `OK  ${nome} -> ${melhor.id} (${melhor.seg}s, ${melhor.pub}, nota ${melhor.nota}, fala ${melhor.fala}) ${melhor.titulo.slice(0, 50)}` : `--  ${nome}: sem candidato bom`);
}

const fila = [...lista];
await Promise.all(
  Array.from({ length: CONC }, async () => {
    while (fila.length) {
      const e = fila.shift();
      try {
        await curar(e);
      } catch (err) {
        console.log(`ERRO ${e.nome}: ${err.message}`);
      }
    }
  })
);
salvar();
console.log(`\nPronto: ${Object.values(resultado).filter((v) => v.id).length} de ${lista.length} com vídeo.`);
