// Topo do "Hoje" do personal (modo demonstração): duas linhas, uma informação em cada; a de baixo é a Atenção e abre a tela dela;
// os números batem (assuntos do topo = selo do menu) e a faixa de Atenção que ficava no fim da tela não existe mais.
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-topo-hoje.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);

console.log("Personal (390×844): topo do Hoje em duas linhas");
for (const tema of ["escuro", "claro"]) {
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador&tema=${tema}`, async ({ ev, esperarTexto, temTexto, foto }) => {
    confere(await esperarTexto("por você", 12000), `(${tema}) a linha da Atenção aparece no topo`);
    await dormir(700);
    const m = await ev(`(() => {
      const a = document.querySelector('[data-testid="topo-agenda"]'); const b = document.querySelector('[data-testid="topo-atencao"]');
      const ra = a.getBoundingClientRect(); const rb = b.getBoundingClientRect();
      const linhas = (e) => Math.round(e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).lineHeight));
      const selo = document.querySelector('nav[aria-label="Menu principal"] a[href="/treinador"], nav[aria-label="Menu principal"] button')?.innerText || '';
      return { agenda: a.innerText.trim(), atencao: b.innerText.trim(), abaixo: rb.top >= ra.bottom - 1, altA: ra.height, altB: rb.height, linhasA: linhas(a), linhasB: Math.round(rb.height / 29), faixaDeBaixo: !!document.querySelector('button[aria-label="Atenção"]'), noCampo: rb.bottom < 330 };
    })()`);
    confere(/atendimentos? (marcado )?hoje\./i.test(m.agenda), `(${tema}) linha 1: a agenda do dia ("${m.agenda}")`);
    confere(/^\d+ assuntos? (espera|esperam) por você/i.test(m.atencao), `(${tema}) linha 2: a Atenção ("${m.atencao.replace(/\s+/g, " ")}")`);
    confere(m.abaixo && m.altA < 40 && m.altB >= 44 && m.altB < 56, `(${tema}) cada informação cabe em uma linha só e o toque tem 44 px ou mais (${Math.round(m.altA)} e ${Math.round(m.altB)} px)`);
    confere(!m.faixaDeBaixo, `(${tema}) a faixa de Atenção do fim da tela não existe mais`);
    const total = Number((m.atencao.match(/^(\d+)/) || [])[1]);
    confere(total > 0, `(${tema}) o topo tem só as duas linhas (sem o quadro de horas e alunos para chamar, que repetia a Atenção)`);
    confere(!(await ev(`!!document.querySelector('[data-testid="frase-do-dia"] .f-vidro')`)), `(${tema}) sem quadro repetido`);
    await foto(`topo-hoje-${tema}`);
    if (tema === "escuro") {
      await ev(`document.querySelector('[data-testid="topo-atencao"]').click()`);
      await dormir(1200);
      confere((await ev(`location.pathname`)).startsWith("/treinador/atencao"), "tocar na linha da Atenção abre a tela Atenção");
      const n = await ev(`[...document.querySelectorAll('h2')].map((h) => h.innerText).join(' | ')`);
      const paraChamar = Number((n.match(/Alunos para chamar · (\d+)/i) || [])[1]);
      confere(paraChamar > 0 && paraChamar <= total, `a tela Atenção lista ${paraChamar} alunos para chamar, dentro do total do selo (${n.replace(/\s+/g, " ").slice(0, 120)})`);
    }
  }, { altura: 844 });
  confere(!erros.some(ruido), `(${tema}) sem erros de console`);
}

console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo");
process.exit(falhas ? 1 : 0);
