// Auditoria visual e estrutural de todas as telas (modo demonstração): mede, em cada tela, o que costuma sair do padrão do sistema
// (rolagem lateral, alvos de toque pequenos, botões sem nome, texto de contraste baixo, fonte minúscula, imagem sem descrição,
// ausência do campo colorido do topo) e guarda uma foto da tela inteira.
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) PAPEL=aluno|treinador|admin TEMA=escuro|claro node scripts/auditoria-telas.mjs <pasta-de-saida>
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { sessao, dormir } from "./edge.mjs";

const papel = process.env.PAPEL || "treinador";
const tema = process.env.TEMA || "escuro";
const pasta = process.argv[2] || "auditoria";
mkdirSync(pasta, { recursive: true });

const ROTAS = {
  aluno: ["/aluno", "/aluno/dicas", "/aluno/videos", "/aluno/diagnostico", "/aluno/avisos", "/aluno/treino", "/aluno/cardio", "/aluno/corrida", "/aluno/avaliacao", "/aluno/avaliacao?aba=corpo", "/aluno/avaliacao?aba=treinos", "/aluno/avaliacao?aba=avaliacoes", "/aluno/avaliacao?aba=testes", "/aluno/avaliacao?aba=relatorios", "/aluno/avaliacao?aba=conquistas", "/aluno/resultados", "/aluno/checkin", "/aluno/agenda", "/aluno/pagamentos", "/aluno/mensagens", "/aluno/perfil", "/aluno/tutorial", "/sessao"],
  treinador: ["/treinador", "/treinador/dicas", "/treinador/tutorial?aba=marketing", "/treinador?fila=1", "/treinador/negocio", "/treinador/negocio?sumindo=1", "/treinador/preparado", "/treinador/agenda", "/treinador/alunos", "/treinador/alunos/novo", "/treinador/alunos/demo-1?aba=cardio", "/treinador/alunos/demo-1/gerar-corrida", "/treinador/alunos/demo-1?aba=evolucao", "/treinador/alunos/demo-1/resultados", "/treinador/alunos/demo-5/resultados", "/treinador/treinos", "/treinador/treinos?aba=exercicios", "/treinador/modelos", "/treinador/alunos/demo-1", "/treinador/alunos/demo-1?aba=treino", "/treinador/alunos/demo-1?aba=evolucao", "/treinador/alunos/demo-1?aba=avaliacoes", "/treinador/alunos/demo-1?aba=cardio", "/treinador/alunos/demo-1?aba=cobranca", "/treinador/alunos/demo-1?aba=combinados", "/treinador/alunos/demo-1/mensagens", "/treinador/alunos/demo-1/relatorio", "/treinador/alunos/demo-1/gerar-plano", "/treinador/atendimento/demo-1?aba=checkin", "/treinador/atendimento/demo-1?aba=treino", "/treinador/atendimento/demo-1?aba=cardio", "/treinador/atendimento/demo-1?aba=mais", "/treinador/ajustes", "/treinador/caixa", "/treinador/videos", "/treinador/recados", "/treinador/financeiro", "/treinador/financeiro#vendas", "/treinador/notificacao", "/treinador/comunicar", "/treinador/automacoes", "/treinador/combinados", "/treinador/convidar", "/treinador/pagina", "/treinador/plano", "/treinador/contabilidade", "/treinador/vender", "/treinador/avaliacao-avulsa", "/treinador/publicar-relatorio", "/treinador/cardio", "/treinador/perfil", "/treinador/tutorial"],
  admin: ["/admin", "/admin/treinadores", "/admin/faturamento", "/admin/biblioteca", "/admin/configuracoes", "/admin/registro", "/admin/tutorial", "/admin/mais"],
};

// Medições feitas dentro da página.
const MEDIR = `(() => {
  const vw = innerWidth;
  const visivel = (e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && Number(s.opacity) > 0.05; };
  const rotuloDe = (e) => ((e.innerText || e.getAttribute('aria-label') || e.getAttribute('placeholder') || e.tagName).trim().replace(/\\s+/g, ' ')).slice(0, 40);
  const alvos = [...document.querySelectorAll('button, a[href], [role=button], [role=tab], [role=radio], [role=switch], select, textarea, input:not([type=hidden])')].filter(visivel);
  const rolavelLateral = (e) => { for (let p = e.parentElement; p; p = p.parentElement) { const s = getComputedStyle(p); if (/(auto|scroll)/.test(s.overflowX) && p.scrollWidth > p.clientWidth) return true; } return false; };
  const pequenos = alvos.filter((e) => { const r = e.getBoundingClientRect(); return Math.min(r.width, r.height) < 36 && !(e.tagName === 'INPUT' && /checkbox|radio/.test(e.type)) && e.getAttribute('role') !== 'switch'; /* Interruptor amplia a área de toque com ::before (44 px) */ }).map((e) => rotuloDe(e) + ' (' + Math.round(e.getBoundingClientRect().width) + 'x' + Math.round(e.getBoundingClientRect().height) + ')');
  const semNome = alvos.filter((e) => !(e.innerText || '').trim() && !e.getAttribute('aria-label') && !e.getAttribute('title') && !e.getAttribute('aria-labelledby') && !(e.labels && e.labels.length) && !e.getAttribute('placeholder') && !e.querySelector('img[alt]:not([alt=""])') && !e.querySelector('[aria-label]')).map((e) => e.tagName + '.' + String(e.className).slice(0, 40));
  const foraDaTela = alvos.filter((e) => { const r = e.getBoundingClientRect(); return (r.right > vw + 1 || r.left < -1) && !rolavelLateral(e); }).map(rotuloDe);
  // contraste do texto contra o fundo sólido mais próximo
  const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  // Cores em sintaxe moderna (color(srgb ...), oklab, color-mix) o navegador converte para rgb(a) por um canvas; sem isso a leitura dava fundo preto e falsos alertas de contraste.
  const cv = document.createElement('canvas'); cv.width = cv.height = 1; const cx = cv.getContext('2d', { willReadFrequently: true });
  const rgba = (s) => { if (!/^rgba?\\(/.test(s)) { cx.clearRect(0, 0, 1, 1); cx.fillStyle = '#000'; cx.fillStyle = s; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; } const m = s.match(/[\\d.]+/g); return m ? m.map(Number) : [0, 0, 0, 0]; };
  const fundoDe = (e) => { let acc = [0, 0, 0]; let camadas = []; for (let p = e; p; p = p.parentElement) { const c = rgba(getComputedStyle(p).backgroundColor); if (c[3] === undefined) c[3] = 1; if (c[3] > 0) camadas.push(c); if (c[3] >= 0.99) break; } camadas.reverse(); let base = [255, 255, 255]; for (const c of camadas) base = base.map((v, i) => v * (1 - c[3]) + c[i] * c[3]); return base; };
  const baixos = [];
  const texto = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const vistos = new Set();
  let minFonte = 99; const fontesPequenas = [];
  while (texto.nextNode()) {
    const n = texto.currentNode; const e = n.parentElement; if (!e || vistos.has(e) || !n.textContent.trim() || !visivel(e)) continue; vistos.add(e);
    if (e.closest('svg, [aria-hidden=true], script, style')) continue;
    const s = getComputedStyle(e); const fs = parseFloat(s.fontSize);
    if (fs < 11) fontesPequenas.push(n.textContent.trim().slice(0, 30) + ' ' + fs + 'px');
    const cor = rgba(s.color); const alfa = (cor[3] === undefined ? 1 : cor[3]) * Number(s.opacity);
    const fundo = fundoDe(e); const texto3 = cor.slice(0, 3).map((v, i) => v * alfa + fundo[i] * (1 - alfa));
    const l1 = lum(texto3), l2 = lum(fundo); const razao = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    const grande = fs >= 18 || (fs >= 14 && Number(s.fontWeight) >= 700);
    if (razao < (grande ? 3 : 4.5) && !e.closest('[disabled], [aria-disabled=true]')) baixos.push(n.textContent.trim().slice(0, 28) + ' ' + razao.toFixed(1));
  }
  // Gráficos: valores inválidos nos desenhos (NaN/Infinity em atributos de SVG ou em larguras/alturas em %), texto "NaN"/"undefined"
  // na tela e gráficos desenhados sem nada dentro.
  const ruimNum = /NaN|Infinity|undefined/;
  const graficos = [...document.querySelectorAll('svg[role=img], [role=img]')].filter(visivel);
  const graficosRuins = [];
  for (const g of graficos) {
    const rot = (g.getAttribute('aria-label') || '').slice(0, 50);
    const attrs = [...g.querySelectorAll('*')].flatMap((el) => [...el.attributes].map((a) => a.value)).concat([...g.querySelectorAll('[style]')].map((el) => el.getAttribute('style')));
    if (ruimNum.test(rot) || attrs.some((v) => ruimNum.test(v))) graficosRuins.push('inválido: ' + rot);
    else if (g.tagName.toLowerCase() === 'svg' && !g.querySelector('path, polyline, line, rect, circle')) graficosRuins.push('vazio: ' + rot);
  }
  const textoRuim = (document.body.innerText.match(/.{0,20}(NaN|undefined|Infinity|\\[object).{0,20}/g) || []).slice(0, 4);
  return {
    caminho: location.pathname + location.search,
    nGraficos: graficos.length, graficosRuins, textoRuim,
    erro: document.body.innerText.includes('Algo deu errado'),
    overflowX: document.documentElement.scrollWidth > vw + 1,
    altura: document.documentElement.scrollHeight,
    campo: !!document.querySelector('.campo'),
    titulo: (document.querySelector('h1')?.innerText || '').slice(0, 40),
    alvos: alvos.length,
    pequenos: pequenos.slice(0, 8), nPequenos: pequenos.length,
    semNome: semNome.slice(0, 5), nSemNome: semNome.length,
    foraDaTela: foraDaTela.slice(0, 5),
    contrasteBaixo: baixos.slice(0, 8), nContraste: baixos.length,
    fontesPequenas: fontesPequenas.slice(0, 5), nFontesPequenas: fontesPequenas.length,
    imgSemAlt: [...document.querySelectorAll('img')].filter((i) => visivel(i) && !i.hasAttribute('alt')).length,
    barraInferior: !!document.querySelector('nav[aria-label]') || !!document.querySelector('nav'),
  };
})()`;

const { saida, erros } = await sessao(`http://localhost:5199/?demo=${papel}&tema=${tema}`, async ({ ev, cmd }) => {
  const out = [];
  for (const r of ROTAS[papel]) {
    await ev(`history.pushState({}, "", ${JSON.stringify(r)}); window.dispatchEvent(new PopStateEvent("popstate"))`);
    await dormir(2300);
    const m = await ev(MEDIR);
    if (m) {
      out.push(m);
      const h = Math.min(m.altura, 2600);
      const f = await cmd("Page.captureScreenshot", { format: "jpeg", quality: 55, captureBeyondViewport: true, clip: { x: 0, y: 0, width: 390, height: h, scale: 1 } });
      const nome = r.replace(/^\//, "").replace(/[/?=&]/g, "_") || "raiz";
      if (f.result?.data) writeFileSync(join(pasta, `${papel}-${tema}-${nome}.jpg`), Buffer.from(f.result.data, "base64"));
    } else out.push({ caminho: r, erro: true, semMedida: true });
  }
  return out;
}, { altura: 844 });
writeFileSync(join(pasta, `medidas-${papel}-${tema}.json`), JSON.stringify({ saida, erros: erros.filter((e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic/i.test(e)) }, null, 1));
console.log(`${papel}/${tema}: ${saida.length} telas medidas`);
process.exit(0);
