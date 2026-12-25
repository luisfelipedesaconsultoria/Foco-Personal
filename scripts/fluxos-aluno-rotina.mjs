// Início e Evolução do aluno (modo demonstração): topo sem botões repetidos e do mesmo tamanho, gráfico Rotina (check-in da semana)
// em "Sua semana" e abas da Evolução com espaço entre elas.
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-aluno-rotina.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);

for (const tema of ["escuro", "claro"]) {
  console.log(`Aluno: Início (${tema}, 390×844)`);
  const { erros } = await sessao(`${base}?demo=aluno&ir=/aluno&tema=${tema}`, async ({ ev, foto }) => {
    await dormir(2200);
    const topo = JSON.parse(await ev(`(() => {
      const h = document.querySelector('header');
      const r = (e) => { const b = e.getBoundingClientRect(); return [Math.round(b.width), Math.round(b.height)]; };
      const marca = h.querySelector('[data-testid="capa-marca"] span[aria-hidden="true"]');
      const conta = h.querySelector('[aria-label="Menu da conta"]');
      return JSON.stringify({ marca: r(marca), conta: r(conta.firstElementChild), botoes: [...h.querySelectorAll('button')].map((b) => [b.getAttribute('aria-label'), ...r(b)]), meta: !!document.querySelector('[data-testid="frase-do-dia"]')?.innerText.match(/Meta:/) });
    })()`));
    confere(topo.marca[0] >= 28 && topo.marca[0] <= 40 && topo.marca[0] === topo.marca[1] && topo.conta[0] === 30, `marca contida (${topo.marca.join("×")}) e avatar do topo de 30 px, com o nome Conta embaixo (${topo.conta.join("×")})`);
    confere(topo.botoes.every(([, w, h]) => w >= 44 && h >= 44), `todos os botões do topo têm 44 px ou mais (${topo.botoes.map((b) => b[0]).join(", ")})`);
    confere(!topo.meta, 'o chip "Meta: N treinos" não repete o que a frase e "Sua semana" já dizem');
    // A rotina da semana mora em Evolução → Progresso (A1: o Início do aluno tem só quatro blocos).
    await ev(`history.pushState({}, '', '/aluno/avaliacao'); window.dispatchEvent(new PopStateEvent('popstate'))`);
    for (let i = 0; i < 40 && !(await ev(`!!document.querySelector('[data-testid="rotina-semana"]')`)); i++) await dormir(300);
    const rot = JSON.parse(await ev(`(() => {
      const e = document.querySelector('[data-testid="rotina-semana"]');
      const img = e?.querySelector('[data-testid="grafico-barras"]');
      const barras = [...e.querySelectorAll('i.graf-barra')].map((b) => parseFloat(b.style.height));
      return JSON.stringify({ existe: !!e, aria: img?.getAttribute('aria-label') || '', colunas: barras.length / 3, barras: barras.length, nan: barras.some((h) => !Number.isFinite(h)), max: Math.max(...barras), lateral: document.documentElement.scrollWidth > innerWidth, textoMin: Math.min(...[...e.querySelectorAll('span')].map((s) => parseFloat(getComputedStyle(s).fontSize))) });
    })()`));
    confere(rot.existe && rot.colunas === 7, "o gráfico Rotina existe em Sua semana, com uma coluna por dia");
    confere(/Rotina da semana: \d+ check-ins?\. Médias de 1 a 5: energia \d,\d, sono \d,\d, humor \d,\d\./.test(rot.aria), `o gráfico descreve os valores (${rot.aria})`);
    confere(rot.barras === 21 && !rot.nan && rot.max <= 100, "21 barras (3 por dia), alturas válidas e dentro da escala");
    confere(!rot.lateral && rot.textoMin >= 11, `sem rolagem lateral e texto de ${rot.textoMin}px ou mais`);
    await ev(`document.querySelector('[data-testid="rotina-semana"]').scrollIntoView({ block: 'center' })`);
    await dormir(400);
    await foto(`aluno-rotina-${tema}`);
  }, { altura: 844 });
  confere(!erros.some(ruido), `(${tema}) sem erros de console`);
}

console.log("Aluno: Evolução (390×844)");
{
  const { erros } = await sessao(`${base}?demo=aluno&ir=${encodeURIComponent("/aluno/avaliacao?aba=conquistas")}&tema=escuro`, async ({ ev, foto }) => {
    await dormir(2200);
    const abas = JSON.parse(await ev(`(() => JSON.stringify([...document.querySelectorAll('.abas-campo button')].map((b) => { const r = b.getBoundingClientRect(); return { t: b.innerText, l: Math.round(r.left), r: Math.round(r.right), tw: Math.round(b.scrollWidth - b.clientWidth) }; })))()`));
    const folgas = abas.slice(1).map((a, i) => a.l - abas[i].r);
    confere(abas.length >= 4 && folgas.every((f) => f >= 12), `as abas têm espaço entre si (menor folga: ${Math.min(...folgas)} px)`);
    confere(abas.every((a) => a.tw <= 1), "nenhuma aba tem texto escapando da própria caixa");
    const botao = JSON.parse(await ev(`(() => {
      const b = [...document.querySelectorAll('button')].find((x) => /card de atleta/i.test(x.getAttribute('aria-label') || x.innerText));
      if (!b) return JSON.stringify(null);
      const r = b.getBoundingClientRect();
      const conteudo = document.createRange(); conteudo.selectNodeContents(b); // ícone + texto (o texto não é elemento filho)
      const c = conteudo.getBoundingClientRect(); const esq = c.left, dir = c.right;
      return JSON.stringify({ alt: Math.round(r.height), folgaEsq: Math.round(esq - r.left), folgaDir: Math.round(r.right - dir) });
    })()`));
    confere(!!botao, "o botão Gerar meu card de atleta aparece");
    if (botao) confere(Math.abs(botao.folgaEsq - botao.folgaDir) <= 12 && botao.alt >= 44, `ícone e texto ficam juntos e centralizados (folgas ${botao.folgaEsq} e ${botao.folgaDir} px, altura ${botao.alt})`);
    await foto("aluno-evolucao-conquistas");
    await ev(`document.querySelector('.abas-campo')?.scrollTo({ left: 9999 })`);
    await dormir(300);
    await foto("aluno-evolucao-abas-fim");
  }, { altura: 844 });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo");
process.exit(falhas ? 1 : 0);
