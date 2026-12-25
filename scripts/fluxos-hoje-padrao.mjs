// Hoje do personal no Padrão Foco v3 (modo demonstração): campo contido, quatro blocos na ordem de uso, um só botão principal,
// contraste AA no texto sobre a cor e nenhuma linha de contorno passando sobre letra. Escuro e claro, a 390 px e a 360 px com letra a 125%.
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-hoje-padrao.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);

// Medições feitas dentro da página. O contraste mistura a cor do texto (com a opacidade de quem o envolve) sobre o fundo real.
const medir = `(() => {
  const rgb = (s) => { const m = /rgba?\\(([^)]+)\\)/.exec(s); if (!m) return null; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
  const lum = ({ r, g, b }) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const mist = (de, sobre, a) => ({ r: de.r * a + sobre.r * (1 - a), g: de.g * a + sobre.g * (1 - a), b: de.b * a + sobre.b * (1 - a) });
  const fundoReal = (el) => { let c = null; for (let e = el; e; e = e.parentElement) { const b = rgb(getComputedStyle(e).backgroundColor); if (b && b.a > 0.5) { c = b; break; } } return c || { r: 255, g: 255, b: 255 }; };
  const opac = (el) => { let o = 1; for (let e = el; e; e = e.parentElement) o *= Number(getComputedStyle(e).opacity); return o; };
  const razao = (el) => { const cs = getComputedStyle(el); const t = rgb(cs.color); const f = fundoReal(el); if (!t) return 99; const a = (t.a ?? 1) * opac(el); const m = mist(t, f, a); const l1 = lum(m) + 0.05; const l2 = lum(f) + 0.05; return Math.max(l1, l2) / Math.min(l1, l2); };
  const textos = (raiz) => [...raiz.querySelectorAll('*')].filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 0) && e.getBoundingClientRect().width > 0);
  const campo = document.querySelector('.campo');
  const decisao = document.querySelector('[aria-label="Decisão do dia"]');
  const busca = document.querySelector('[data-testid="topo-buscar-funcao"]');
  const agenda = document.querySelector('section[aria-label="Agenda de hoje"]');
  const capa = document.querySelector('[data-testid="capa-marca"]');
  const cc = capa ? getComputedStyle(capa) : null;
  const contornos = document.querySelector('.campo > svg.contornos');
  const ruins = [];
  for (const raiz of [campo, decisao, busca, agenda]) for (const e of textos(raiz)) { const r = razao(e); const g = parseFloat(getComputedStyle(e).fontSize) >= 24 || (parseFloat(getComputedStyle(e).fontSize) >= 18.66 && Number(getComputedStyle(e).fontWeight) >= 700); if (r < (g ? 3 : 4.5)) ruins.push([e.innerText.trim().slice(0, 30), Math.round(r * 100) / 100]); }
  const pagina = decisao.parentElement;
  return JSON.stringify({
    campoAltura: Math.round(campo.getBoundingClientRect().height), campoBottom: Math.round(campo.getBoundingClientRect().bottom),
    decisaoTop: Math.round(decisao.getBoundingClientRect().top), buscaTop: Math.round(busca.getBoundingClientRect().top), agendaTop: Math.round(agenda.getBoundingClientRect().top),
    botoesPrimarios: decisao.querySelectorAll('button.bg-marca').length, outrosPrimarios: [...document.querySelectorAll('.folha button.bg-marca')].length,
    blocos: [...pagina.children].filter((c) => !c.hasAttribute('aria-busy')).length,
    faixasAntigas: document.querySelectorAll('.f-agora, .f-alerta, .f-vidro').length,
    capaTile: capa ? Math.round(capa.querySelector('span[aria-hidden="true"]').getBoundingClientRect().width) : 0,
    capaSemCaixa: !!cc && cc.boxShadow === 'none' && cc.backgroundColor === 'rgba(0, 0, 0, 0)' && cc.borderTopWidth === '0px',
    contornoMascara: !!contornos && /gradient/.test(getComputedStyle(contornos).maskImage || getComputedStyle(contornos).webkitMaskImage || ''),
    ruins, lateral: document.documentElement.scrollWidth > innerWidth + 1,
    decisaoDireita: Math.round(decisao.getBoundingClientRect().right), vw: innerWidth,
    alturaTotal: document.documentElement.scrollHeight, alvoMenor: [...document.querySelectorAll('.folha button, header button')].filter((b) => b.getBoundingClientRect().width > 0 && b.getBoundingClientRect().height < 44 && !b.closest('nav')).map((b) => (b.getAttribute('aria-label') || b.innerText).slice(0, 24)),
  });
})()`;

for (const [rotulo, largura, altura, zoom] of [["390 px", 390, 844, false], ["360 px com letra a 125%", 360, 740, true]]) {
  console.log(`Hoje do personal (${rotulo})`);
  for (const tema of ["escuro", "claro"]) {
    const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador&tema=${tema}`, async ({ ev, esperarTexto, foto }) => {
      confere(await esperarTexto("Agenda de hoje", 15000), `(${tema}) a tela carregou`);
      if (zoom) await ev(`document.documentElement.style.fontSize = '125%'`);
      await dormir(1200);
      const m = JSON.parse(await ev(medir));
      if (!zoom) confere(m.campoAltura <= 160, `(${tema}) o campo é um cabeçalho contido (${m.campoAltura} px, não metade da tela)`);
      confere(m.capaTile >= 28 && m.capaTile <= 40 && m.capaSemCaixa, `(${tema}) a marca é uma linha contida, sem caixa nem contorno (logo ${m.capaTile} px)`);
      confere(m.contornoMascara, `(${tema}) as curvas de nível do campo não passam por trás do texto`);
      confere(m.decisaoTop >= m.campoBottom - 30 && m.decisaoTop < m.buscaTop && m.buscaTop < m.agendaTop, `(${tema}) a ordem é decisão do dia, busca de função, agenda de hoje`);
      confere(m.blocos === 3, `(${tema}) a folha tem 3 blocos (decisão, busca, agenda), além da saudação e da marca do campo (${m.blocos})`);
      confere(m.botoesPrimarios === 1 && m.outrosPrimarios === 1, `(${tema}) um único botão principal na tela`);
      confere(m.faixasAntigas === 0, `(${tema}) sem as faixas e caixas translúcidas antigas`);
      confere(m.ruins.length === 0, `(${tema}) todo texto tem contraste AA (${JSON.stringify(m.ruins)})`);
      confere(!m.lateral && m.decisaoDireita <= m.vw, `(${tema}) sem rolagem lateral`);
      confere(m.alvoMenor.length === 0, `(${tema}) alvos de toque com 44 px ou mais (${m.alvoMenor.join(", ")})`);
      if (!zoom) confere(m.alturaTotal <= 844 * 1.7, `(${tema}) cabe em até 1,7 tela (${(m.alturaTotal / 844).toFixed(2)})`);
      await foto(`hoje-padrao-${tema}-${zoom ? "360-125" : "390"}`);
    }, { largura, altura });
    confere(!erros.some(ruido), `(${tema}) sem erros de console`);
  }
}

console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo");
process.exit(falhas ? 1 : 0);
