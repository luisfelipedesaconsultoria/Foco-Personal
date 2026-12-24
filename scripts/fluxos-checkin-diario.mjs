// Check-in diário (modo demonstração): o aluno faz o check-in rápido no Início e o gráfico e os avisos atualizam; o personal vê a rotina do
// aluno no topo da ficha e, no atendimento, os últimos dias e o aviso de "abaixo da média".
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-checkin-diario.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);
const clicar = (testid) => `document.querySelector('[data-testid="${testid}"]').click()`;
const nota = (grupo, n) => `[...document.querySelectorAll('[role="radiogroup"][aria-label="${grupo}"] button')][${n - 1}].click()`;
const num = (v) => Number(String(v).replace(",", "."));

for (const tema of ["escuro", "claro"]) {
  console.log(`Aluno: check-in rápido no Início (${tema}, 390×844)`);
  const { erros } = await sessao(`${base}?demo=aluno&ir=/aluno/avaliacao&tema=${tema}`, async ({ ev, foto }) => {
    for (let i = 0; i < 40 && !(await ev(`!!document.querySelector('[data-testid="rotina-semana"]')`)); i++) await dormir(300);
    await ev(`document.querySelector('[data-testid="rotina-semana"]').scrollIntoView({ block: 'center' })`);
    const antes = JSON.parse(await ev(`JSON.stringify({ botao: document.querySelector('[data-testid="checkin-rapido-abrir"]')?.innerText, alt: Math.round(document.querySelector('[data-testid="checkin-rapido-abrir"]')?.getBoundingClientRect().height), leituras: document.querySelector('[data-testid="rotina-leituras"]')?.innerText || '', aria: document.querySelector('[data-testid="rotina-semana"] [role=group]').getAttribute('aria-label') })`));
    confere(/Atualizar hoje/.test(antes.botao) && antes.alt >= 44, `o botão do check-in aparece (${antes.botao}, ${antes.alt}px)`);
    confere(/dor em 2 dias/i.test(antes.leituras) && /humor subiu/i.test(antes.leituras), `o gráfico traz avisos para o aluno ("${antes.leituras.replace(/\s+/g, " ").slice(0, 110)}")`);
    await foto(`checkin-diario-inicio-${tema}`);
    await ev(clicar("checkin-rapido-abrir"));
    await dormir(600);
    const aberto = JSON.parse(await ev(`(() => { const s = document.querySelector('[data-testid="checkin-rapido"]'); const b = [...s.querySelectorAll('button')].filter((x) => x.getAttribute('aria-label') !== 'Fechar' && x.getBoundingClientRect().height < 44 && x.getBoundingClientRect().height > 0).map((x) => x.getAttribute('aria-label') || x.innerText); return JSON.stringify({ existe: !!s, pequenos: b, marcados: [...s.querySelectorAll('[role=radio][aria-checked=true]')].length, lateral: document.documentElement.scrollWidth > innerWidth }); })()`));
    confere(aberto.existe && aberto.pequenos.length === 0 && !aberto.lateral, `a folha abre com alvos de 44px ou mais e sem rolagem lateral (pequenos: ${JSON.stringify(aberto.pequenos)}, lateral: ${aberto.lateral}, ${aberto.marcados} notas já marcadas hoje)`);
    await foto(`checkin-diario-folha-${tema}`);
    // Desmarca tudo: salvar fica desligado; marca de novo: liga.
    for (const [g, n] of [["Energia", 5], ["Sono da noite", 4], ["Humor", 5]]) await ev(nota(g, n));
    await dormir(200);
    confere(await ev(`[...document.querySelectorAll('[data-testid="checkin-rapido"] button')].find((b) => /Salvar check-in/.test(b.innerText)).disabled`), "sem nada marcado não dá para salvar");
    await ev(nota("Energia", 2));
    await ev(nota("Sono da noite", 2));
    await ev(nota("Humor", 3));
    await ev(`document.querySelector('[data-testid="checkin-rapido"] [role="switch"]').click()`);
    await dormir(200);
    await ev(`(() => { const el = document.querySelector('[aria-label="Local da dor"]'); const d = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value'); d.set.call(el, 'joelho direito'); el.dispatchEvent(new Event('input', { bubbles: true })); })()`);
    await ev(`[...document.querySelectorAll('[data-testid="checkin-rapido"] button')].find((b) => /Salvar check-in/.test(b.innerText)).click()`);
    await dormir(900);
    confere(!(await ev(`!!document.querySelector('[data-testid="checkin-rapido"]')`)), "salvou e a folha fechou");
    const depois = JSON.parse(await ev(`(() => { const hoje = document.querySelector('[data-testid="rotina-semana"] [data-dia]:last-child'); return JSON.stringify({ aria: document.querySelector('[data-testid="rotina-semana"] [role=group]').getAttribute('aria-label'), lateral: document.documentElement.scrollWidth > innerWidth }); })()`));
    confere(/check-ins?\./.test(depois.aria) && !depois.lateral, `o gráfico foi atualizado (${depois.aria})`);
    const barras = JSON.parse(await ev(`JSON.stringify([...document.querySelectorAll('[data-testid="rotina-semana"] [data-dia] i[data-serie]')].map((b) => parseFloat(b.style.height)).filter((h) => !Number.isFinite(h) || h > 100))`));
    confere(barras.length === 0, "nenhuma barra inválida ou acima da escala");
    await ev(`document.querySelector('[data-testid="rotina-semana"]').scrollIntoView({ block: 'center' })`);
    await dormir(300);
    await foto(`checkin-diario-depois-${tema}`);
  }, { altura: 844 });
  confere(!erros.some(ruido), `(${tema}) sem erros de console`);
}

console.log("Personal: rotina do aluno na ficha (390×844)");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/alunos/demo-1")}&tema=escuro`, async ({ ev, foto, esperarTexto }) => {
    await esperarTexto("Como ele está · últimos 7 dias", 12000);
    await dormir(600);
    const r = JSON.parse(await ev(`(() => { const s = document.querySelector('[data-testid="checkin-do-aluno"]'); if (!s) return JSON.stringify(null); const b = s.getBoundingClientRect(); return JSON.stringify({ topo: Math.round(b.top), alt: Math.round(b.height), aria: s.querySelector('[role=group]')?.getAttribute('aria-label') || '', leituras: s.querySelector('[data-testid="rotina-leituras"]')?.innerText || '', ultimo: s.querySelector('[data-testid="rotina-ultimo"]')?.innerText || '', botaoDoAluno: !!s.querySelector('[data-testid="checkin-rapido-abrir"]'), lateral: document.documentElement.scrollWidth > innerWidth }); })()`));
    confere(!!r, "a ficha mostra o cartão do check-in diário no Resumo");
    if (r) {
      confere(r.topo < 700, `ele aparece já na primeira tela, logo abaixo do resumo do aluno (${r.topo}px do topo, ${r.alt}px de altura)`);
      confere(/últimos 7 dias/.test(r.aria) && /Médias de 1 a 5/.test(r.aria), `o gráfico descreve os valores (${r.aria})`);
      confere(/Dor marcada em 2 dias/.test(r.leituras) && /Humor subiu/.test(r.leituras), `os avisos falam do aluno, não com ele ("${r.leituras.replace(/\s+/g, " ").slice(0, 100)}")`);
      confere(/Último check-in/.test(r.ultimo), `mostra o último check-in ("${r.ultimo.replace(/\s+/g, " ").slice(0, 90)}")`);
      confere(!r.botaoDoAluno && !r.lateral, "o personal não vê o botão do check-in rápido e não há rolagem lateral");
    }
    await foto("checkin-diario-ficha");
  }, { altura: 844 });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Personal: atendimento, aba Check-in (390×844)");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/atendimento/demo-1?aba=checkin")}&tema=escuro`, async ({ ev, foto }) => {
    await dormir(2500);
    const f = await ev(`document.querySelector('[data-testid="checkin-diario-no-atendimento"]')?.innerText || ''`);
    confere(/Últimos 7 dias dele/.test(f) && /Dor marcada/.test(f), `mostra os últimos dias dele antes de perguntar ("${f.replace(/\s+/g, " ").slice(0, 100)}")`);
    confere(!(await ev(`!!document.querySelector('[data-testid="checkin-abaixo-da-media"]')`)), "sem nota marcada não há aviso de média");
    await ev(nota("Energia", 1));
    await dormir(300);
    const aviso = await ev(`document.querySelector('[data-testid="checkin-abaixo-da-media"]')?.innerText || ''`);
    confere(/Energia 1, abaixo da média dele/.test(aviso), `energia 1 avisa que está abaixo da média ("${aviso}")`);
    await foto("checkin-diario-atendimento");
  }, { altura: 844 });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo");
process.exit(falhas ? 1 : 0);
