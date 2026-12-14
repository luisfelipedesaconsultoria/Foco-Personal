// Aula ao vivo e telão em vários formatos: celular em pé, celular deitado, notebook e TV.
// As etiquetas de zona ficam sempre em uma linha só e a energia da turma não vira um bloco desproporcional.
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-aula-formatos.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);

// Mede as etiquetas de zona (devem estar todas na mesma linha) e a altura do cartão de energia.
const medir = (escopo) => `(() => {
  const raiz = ${escopo ? "document.querySelector('[data-testid=\"telao\"]')" : 'document'};
  const zonas = raiz.querySelector('[aria-label="Alunos por zona"]');
  const chips = zonas ? [...zonas.querySelectorAll(':scope > div:last-child > span')] : [];
  const tops = chips.map((c) => Math.round(c.getBoundingClientRect().top));
  const card = raiz.querySelector('[data-testid="energia-turma"]');
  const cortado = chips.some((c) => c.scrollWidth > c.clientWidth + 1 && !c.className.includes('truncate'));
  return {
    chips: chips.length,
    mesmaLinha: tops.length > 0 && Math.max(...tops) - Math.min(...tops) <= 1,
    energiaAltura: card ? Math.round(card.getBoundingClientRect().height) : null,
    larguraTela: innerWidth,
    alturaTela: innerHeight,
    rolagemLateral: document.documentElement.scrollWidth > innerWidth + 1,
    cortado,
  };
})()`;

const formatos = [
  { nome: "celular em pé", largura: 390, altura: 844, esperado: "em-pe", energiaMax: 150 },
  { nome: "celular deitado", largura: 844, altura: 390, esperado: "deitado", energiaMax: 200 },
  { nome: "notebook", largura: 1280, altura: 720, esperado: "grande", energiaMax: 260 },
  { nome: "TV", largura: 1920, altura: 1080, esperado: "grande", energiaMax: 260 },
];

for (const f of formatos) {
  console.log(`Telão no ${f.nome} (${f.largura}x${f.altura})`);
  const { erros } = await sessao(
    `${base}?demo=treinador&ir=/treinador/cardio&tema=escuro`,
    async ({ ev, clicarTexto, esperarTexto, foto }) => {
      await esperarTexto("Abrir sala da aula", 12000);
      await clicarTexto("Abrir sala da aula");
      await esperarTexto("Iniciar aula agora", 8000);
      await clicarTexto("Iniciar aula agora");
      await dormir(2500);

      // tela normal da aula
      const normal = await ev(medir(false));
      confere(normal.chips === 6 && normal.mesmaLinha, `tela da aula: as 6 etiquetas de zona na mesma linha (${JSON.stringify(normal.chips)})`);
      confere(!normal.rolagemLateral, "tela da aula sem rolagem horizontal");
      await foto(`formato-${f.esperado}-${f.largura}-aula`);

      await clicarTexto("Telão");
      await dormir(1200);
      const t = await ev(`document.querySelector('[data-testid="telao"]')?.getAttribute('data-formato')`);
      confere(t === f.esperado, `o telão se monta como "${f.esperado}" (veio "${t}")`);
      const m = await ev(medir(true));
      confere(m.chips === 6 && m.mesmaLinha, "telão: as etiquetas de zona ficam em uma linha só");
      confere(!m.cortado, "telão: nenhuma etiqueta cortada");
      confere(m.energiaAltura != null && m.energiaAltura <= f.energiaMax, `telão: energia da turma proporcional (${m.energiaAltura}px, máximo ${f.energiaMax}px)`);
      confere(!m.rolagemLateral, "telão sem rolagem horizontal");
      if (f.esperado !== "grande") confere(await ev(`(() => { const e = document.querySelector('[data-testid="telao"]'); return e.scrollHeight <= e.clientHeight + 1; })()`), "celular: o telão cabe na tela, sem rolagem vertical");
      const cards = await ev(`[...document.querySelectorAll('[data-testid="telao"] [data-testid="card-aluno"]')].map((c) => { const r = c.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), t: Math.round(r.top) }; })`);
      confere(cards.length >= 2, `telão mostra os alunos (${cards.length} cards)`);
      if (f.esperado === "deitado") {
        const topo = await ev(`document.querySelector('[data-testid="telao"] [data-testid="grade-telao"]').getBoundingClientRect().left > innerWidth * 0.3`);
        confere(topo, "deitado: os alunos ficam à direita do placar");
        confere(await ev(`(() => { const c = document.querySelector('[data-testid="telao"] [data-testid="card-aluno"]').getBoundingClientRect(); return c.bottom <= innerHeight && c.top >= 0; })()`), "deitado: o primeiro aluno aparece inteiro na tela");
      }
      await foto(`formato-${f.esperado}-${f.largura}-telao`);
      // gira o celular com o telão aberto: o formato acompanha
      if (f.esperado === "em-pe") {
        await ev(`window.dispatchEvent(new Event('resize'))`);
        await dormir(300);
        confere((await ev(`document.querySelector('[data-testid="telao"]')?.getAttribute('data-formato')`)) === "em-pe", "continua em pé depois de um resize");
      }
    },
    { largura: f.largura, altura: f.altura, pastaFotos: process.argv[2] }
  );
  confere(erros.filter(ruido).length === 0, `sem erros de console${erros.filter(ruido).length ? ": " + erros.filter(ruido)[0] : ""}`);
}

console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo");
process.exit(falhas ? 1 : 0);
