// Hoje do personal como fila de decisões (modo demonstração): inteira sem rolar, inclusive a 360 px com letra ampliada,
// um só botão principal, contraste AA e alvos de toque. Passa por todas as decisões da fila. Escuro e claro.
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
  const tela = document.createElement('canvas'); tela.width = tela.height = 1; const lapis = tela.getContext('2d', { willReadFrequently: true });
  const rgb = (s) => { lapis.clearRect(0, 0, 1, 1); lapis.fillStyle = s; lapis.fillRect(0, 0, 1, 1); const d = lapis.getImageData(0, 0, 1, 1).data; return { r: d[0], g: d[1], b: d[2], a: d[3] / 255 }; };
  const lum = ({ r, g, b }) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const mist = (de, sobre, a) => ({ r: de.r * a + sobre.r * (1 - a), g: de.g * a + sobre.g * (1 - a), b: de.b * a + sobre.b * (1 - a) });
  const fundoReal = (el) => { for (let e = el; e; e = e.parentElement) { const b = rgb(getComputedStyle(e).backgroundColor); if (b.a > 0.5) return b; } return rgb(getComputedStyle(document.body).backgroundColor); };
  const opac = (el) => { let o = 1; for (let e = el; e; e = e.parentElement) o *= Number(getComputedStyle(e).opacity); return o; };
  const razao = (el) => { const t = rgb(getComputedStyle(el).color); const f = fundoReal(el); const m = mist(t, f, t.a * opac(el)); const l1 = lum(m) + 0.05; const l2 = lum(f) + 0.05; return Math.max(l1, l2) / Math.min(l1, l2); };
  const textos = (raiz) => [...raiz.querySelectorAll('*')].filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 0) && e.getBoundingClientRect().width > 0);
  const hoje = document.querySelector('[data-testid="hoje"]');
  const topo = document.querySelector('header.topo-instrumento');
  const ruins = [];
  for (const raiz of [topo, hoje]) for (const e of textos(raiz)) { const cs = getComputedStyle(e); const g = parseFloat(cs.fontSize) >= 24 || (parseFloat(cs.fontSize) >= 18.66 && Number(cs.fontWeight) >= 700); const r = razao(e); if (r < (g ? 3 : 4.5)) ruins.push([e.innerText.trim().slice(0, 30), Math.round(r * 100) / 100]); }
  const rodape = hoje.lastElementChild.getBoundingClientRect();
  const nav = document.querySelector('nav[aria-label="Menu principal"]').getBoundingClientRect();
  return JSON.stringify({
    rola: document.documentElement.scrollHeight - innerHeight, lateral: document.documentElement.scrollWidth - innerWidth,
    primarios: hoje.querySelectorAll('[data-testid="decisao-primario"]').length, rodapeVisivel: rodape.bottom <= nav.top + 1,
    ruins, miudos: textos(hoje).filter((e) => parseFloat(getComputedStyle(e).fontSize) < 11).map((e) => e.innerText.slice(0, 20)),
    alvos: [...document.querySelectorAll('[data-testid="hoje"] button, [data-testid="hoje"] a, header.topo-instrumento button')].filter((b) => { const r = b.getBoundingClientRect(); return r.width > 0 && (r.height < 44 || r.width < 44); }).map((b) => (b.getAttribute('aria-label') || b.innerText).slice(0, 24)),
    nome: hoje.querySelector('[data-testid="decisao"] h1')?.innerText || '', classe: hoje.querySelector('[data-testid="decisao"]')?.dataset.classe || '',
  });
})()`;

for (const [rotulo, largura, altura, escala] of [["390×844", 390, 844, 1], ["360×740 com letra a 125%", 360, 740, 1.25], ["360×640 com letra a 125%", 360, 640, 1.25]]) {
  console.log(`Hoje do personal (${rotulo})`);
  for (const tema of ["escuro", "claro"]) {
    const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador&tema=${tema}`, async ({ ev, foto }) => {
      const pronta = async () => {
        for (let i = 0; i < 40 && !(await ev(`!!document.querySelector('[data-testid="decisao"]')`)); i++) await dormir(300);
      };
      await pronta();
      await ev(`localStorage.setItem('escalaTexto', '${escala}'); document.documentElement.style.setProperty('--escala-texto', '${escala}')`);
      await dormir(900);
      await foto(`hoje-${largura}x${altura}-${tema}`);
      const problemas = new Map();
      const anota = (chave, quem) => problemas.set(chave, [...(problemas.get(chave) || []), quem]);
      let vistas = 0;
      const nomes = new Set();
      // Uma volta inteira na fila: cada cartão é medido; "Depois" leva ao próximo.
      for (let i = 0; i < 40; i++) {
        const m = JSON.parse(await ev(medir));
        const quem = `${m.classe} ${m.nome}`;
        if (nomes.has(quem)) break;
        nomes.add(quem);
        vistas += 1;
        if (m.rola > 1) anota("rolagem vertical", `${quem} (${m.rola} px)`);
        if (m.lateral > 1) anota("rolagem lateral", quem);
        if (m.primarios !== 1) anota("botão principal", `${quem} (${m.primarios})`);
        if (!m.rodapeVisivel) anota("rodapé atrás do menu", quem);
        if (m.ruins.length) anota("contraste", `${quem} ${JSON.stringify(m.ruins)}`);
        if (m.miudos.length) anota("fonte menor que 11 px", quem);
        if (m.alvos.length) anota("alvo de toque menor que 44 px", `${quem} ${m.alvos.join(", ")}`);
        await ev(`document.querySelector('[data-testid="decisao-depois"]')?.click()`);
        await dormir(450);
      }
      confere(vistas > 5, `(${tema}) a fila foi percorrida (${vistas} decisões)`);
      for (const chave of ["rolagem vertical", "rolagem lateral", "botão principal", "rodapé atrás do menu", "contraste", "fonte menor que 11 px", "alvo de toque menor que 44 px"]) {
        confere(!problemas.has(chave), `(${tema}) sem problema de ${chave}${problemas.has(chave) ? `: ${problemas.get(chave).slice(0, 3).join(" | ")}` : ""}`);
      }
    }, { largura, altura });
    if (erros.some(ruido)) console.log(erros.filter(ruido).slice(0, 4));
    confere(!erros.some(ruido), `(${tema}) sem erros de console`);
  }
}

console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo");
process.exit(falhas ? 1 : 0);
