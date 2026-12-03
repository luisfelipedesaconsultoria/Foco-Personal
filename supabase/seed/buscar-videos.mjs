// Busca no YouTube um vídeo de execução para cada exercício do catálogo e confere
// que ele existe e pode ser incorporado (oEmbed). Resultado em videos.json.
// Retoma de onde parou: exercícios que já têm vídeo em videos.json são pulados.
//   node supabase/seed/buscar-videos.mjs            (todos os que faltam)
//   node supabase/seed/buscar-videos.mjs "Nome"     (refaz um exercício)
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { existentes, novos } from './catalogo.mjs';

const dir = dirname(fileURLToPath(import.meta.url));
const arquivo = join(dir, 'videos.json');
const salvos = existsSync(arquivo) ? JSON.parse(readFileSync(arquivo, 'utf8')) : {};
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
const semAcento = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

const alvo = process.argv[2];
const extras = existsSync(join(dir, 'consultas-extra.json')) ? JSON.parse(readFileSync(join(dir, 'consultas-extra.json'), 'utf8')) : {};
const lista = [...existentes.map(([nome, busca]) => ({ nome, busca })), ...novos.map((n) => ({ nome: n[0], busca: n[4] }))].map((e) => ({ ...e, busca: extras[e.nome] || e.busca }));

function segundos(txt) {
  if (!txt) return 0;
  return txt.split(':').reduce((a, p) => a * 60 + Number(p), 0);
}

function visualizacoes(txt) {
  const n = String(txt || '').replace(/\D/g, '');
  return n ? Number(n) : 0;
}

function achar(obj, saida = []) {
  if (!obj || typeof obj !== 'object') return saida;
  if (obj.videoRenderer) saida.push(obj.videoRenderer);
  for (const v of Object.values(obj)) achar(v, saida);
  return saida;
}

async function comTentativas(fn, vezes = 4) {
  let ultimo;
  for (let i = 0; i < vezes; i++) {
    try {
      return await fn();
    } catch (e) {
      ultimo = e;
      await dormir(1500 * (i + 1));
    }
  }
  throw ultimo;
}

const buscar = (consulta) => comTentativas(() => buscarUma(consulta));

async function buscarUma(consulta) {
  const r = await fetch(`https://www.youtube.com/results?search_query=${encodeURIComponent(consulta)}&hl=pt-BR&gl=BR`, {
    headers: { 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124 Safari/537.36', 'accept-language': 'pt-BR,pt;q=0.9' },
  });
  const html = await r.text();
  const m = html.match(/var ytInitialData = (\{.*?\});<\/script>/s);
  if (!m) return [];
  return achar(JSON.parse(m[1])).map((v) => ({
    id: v.videoId,
    titulo: (v.title?.runs || []).map((x) => x.text).join(''),
    canal: (v.ownerText?.runs || []).map((x) => x.text).join(''),
    duracao: v.lengthText?.simpleText || '',
    views: visualizacoes(v.viewCountText?.simpleText),
  }));
}

async function incorporavel(id) {
  try {
    const r = await fetch(`https://www.youtube.com/oembed?url=${encodeURIComponent('https://www.youtube.com/watch?v=' + id)}&format=json`);
    return r.ok;
  } catch {
    return false;
  }
}

function pontuar(nome, c) {
  const palavras = semAcento(nome.replace(/\(.*?\)/g, '')).split(/[^a-z0-9]+/).filter((p) => p.length > 3 && !['com', 'para', 'minutos', 'segundos'].includes(p));
  const titulo = semAcento(c.titulo);
  const acertos = palavras.filter((p) => titulo.includes(p.slice(0, Math.max(4, p.length - 2)))).length;
  const cobertura = palavras.length ? acertos / palavras.length : 0;
  const dur = segundos(c.duracao);
  let pts = cobertura * 5;
  if (dur >= 25 && dur <= 360) pts += 1.5;
  else if (dur > 360 && dur <= 720) pts += 0.3;
  else pts -= 3; // muito curto (teaser) ou muito longo (aula inteira)
  pts += Math.min(2, Math.log10(Math.max(c.views, 1)) / 3);
  if (/shorts|#shorts|ao vivo|live|reaction|react|\bvs\b|mitos|erros|errado|pior/i.test(c.titulo)) pts -= 2;
  return pts;
}

const resultado = { ...salvos };
let feitos = 0;
for (const { nome, busca } of lista) {
  if (alvo && nome !== alvo) continue;
  if (!alvo && resultado[nome]) continue;
  let escolhido = null;
  try {
    const candidatos = (await buscar(busca)).slice(0, 12).map((c) => ({ ...c, pts: pontuar(nome, c) })).sort((a, b) => b.pts - a.pts);
    for (const c of candidatos.slice(0, 4)) {
      if (await incorporavel(c.id)) {
        escolhido = c;
        break;
      }
    }
  } catch (e) {
    console.log('ERRO', nome, e.message);
  }
  if (escolhido) {
    resultado[nome] = { id: escolhido.id, titulo: escolhido.titulo, canal: escolhido.canal, duracao: escolhido.duracao, pts: Number(escolhido.pts.toFixed(1)) };
    console.log(`OK  ${nome}  =>  ${escolhido.titulo} · ${escolhido.canal} · ${escolhido.duracao} · pts ${escolhido.pts.toFixed(1)}`);
  } else {
    console.log(`--  ${nome}  =>  nada encontrado`);
  }
  writeFileSync(arquivo, JSON.stringify(resultado, null, 1));
  feitos++;
  await dormir(1500);
}
console.log(`Concluído: ${Object.keys(resultado).length}/${lista.length} com vídeo (${feitos} processados agora).`);
