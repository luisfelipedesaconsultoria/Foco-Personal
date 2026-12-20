// Menu de testes por público: crianças e jovens, idosos, performance e concursos (TAF), com baterias prontas, fonte do protocolo,
// versão adaptada de um toque e índices de concursos no resultado (modo demonstração).
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-testes-publicos.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);
const preencher = (testid, v) => `(() => { const el = document.querySelector('[data-testid="${testid}"]'); const d = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value'); d.set.call(el, '${v}'); el.dispatchEvent(new Event('input', { bubbles: true })); })()`;
const clicar = (id) => `document.querySelector('[data-testid="${id}"]').click()`;
const botao = () => `document.querySelector('[data-testid="comecar-testes"]').innerText`;

console.log("Personal (390×844): públicos, baterias e versão adaptada");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/atendimento/demo-2?aba=treino&modo=testes")}&tema=escuro`, async ({ ev, esperarTexto, temTexto, foto }) => {
    confere(await esperarTexto("Quais testes fazer com", 12000), "abre a escolha dos testes");
    for (const p of ["criancas", "idosos", "performance", "taf", "todos"]) confere(await ev(`!!document.querySelector('[data-testid="publico-teste-${p}"]')`), `há o filtro de público ${p}`);
    // alvos de toque
    const pequenos = await ev(`[...document.querySelectorAll('[data-testid^="publico-teste-"],[data-testid^="aba-teste-"]')].filter((b) => b.getBoundingClientRect().height < 40).length`);
    confere(pequenos === 0, "os filtros têm ao menos 40 px de altura");

    await ev(clicar("publico-teste-criancas"));
    await dormir(300);
    confere(await temTexto("PROESP-Br"), "crianças e jovens: mostra a fonte (PROESP-Br)");
    await ev(clicar("bateria-proesp"));
    await dormir(300);
    confere((await ev(botao())).includes("(7)"), "a bateria PROESP-Br marca os 7 testes de uma vez");
    await foto("publicos-criancas");
    await ev(clicar("bateria-proesp"));
    await dormir(300);
    confere((await ev(botao())).includes("Escolha"), "tocar de novo na bateria desmarca");

    await ev(clicar("publico-teste-idosos"));
    await dormir(300);
    confere(await ev(`document.querySelectorAll('[data-testid^="bateria-"]').length >= 3`), "idosos: há baterias prontas (Senior Fitness Test, risco de queda, sarcopenia)");
    await ev(clicar("bateria-queda"));
    await dormir(300);
    confere((await ev(botao())).includes("(3)"), "a bateria de risco de queda marca 3 testes");
    await foto("publicos-idosos");
    await ev(clicar("bateria-queda"));

    await ev(clicar("publico-teste-performance"));
    await dormir(300);
    confere(await ev(`!!document.querySelector('[data-testid="teste-escolher-Yo-Yo IR1: distância total (metros)"]')`), "performance: traz o Yo-Yo IR1");
    confere(await ev(`!!document.querySelector('[data-testid="teste-escolher-Salto unilateral em distância (single hop)"]')`), "performance: traz o salto unilateral (retorno ao esporte)");
    await foto("publicos-performance");

    await ev(clicar("publico-teste-taf"));
    await dormir(300);
    confere(await ev(`['pf2021','prf2021','espcex','bombeiros'].every((b) => !!document.querySelector('[data-testid="bateria-' + b + '"]'))`), "concursos: PF, PRF, EsPCEx e bombeiros");
    await ev(clicar("bateria-espcex"));
    await dormir(300);
    confere((await ev(botao())).includes("(4)"), "a bateria EsPCEx marca as 4 provas");
    await foto("publicos-taf");

    // versão adaptada: Flexão de braço -> flexão de joelhos
    await ev(clicar("bateria-espcex"));
    await ev(clicar("aba-teste-resistencia"));
    await dormir(300);
    await ev(clicar("teste-escolher-Flexão de braço"));
    await dormir(200);
    confere(await ev(`!!document.querySelector('[data-testid="adaptado-Flexão de joelhos"]')`), "a flexão oferece a versão adaptada (joelhos apoiados)");
    await ev(clicar("adaptado-Flexão de joelhos"));
    await dormir(300);
    confere((await ev(botao())).includes("(1)"), "a versão adaptada troca a flexão padrão (continua 1 teste)");
    confere(await ev(`document.querySelector('[data-testid="adaptado-Flexão de joelhos"]').getAttribute('aria-pressed') === 'true'`), "a flexão de joelhos ficou marcada (o botão mostra Marcado)");
    confere(await ev(`document.querySelector('[data-testid="teste-escolher-Flexão de braço"]').getAttribute('aria-checked') === 'false'`), "a flexão padrão saiu da escolha");
    await foto("publicos-adaptado");
    confere(await ev(`document.documentElement.scrollWidth <= window.innerWidth + 1`), "sem rolagem lateral");
  }, { altura: 844 });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Personal (390×844): resultado com índices de concursos");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/atendimento/demo-2?aba=treino&modo=testes")}&tema=claro`, async ({ ev, esperarTexto, temTexto, foto }) => {
    await esperarTexto("Quais testes fazer com", 12000);
    await ev(clicar("publico-teste-taf"));
    await dormir(300);
    await ev(clicar("bateria-espcex"));
    await dormir(300);
    await ev(clicar("comecar-testes"));
    await dormir(1500);
    for (let i = 0; i < 4; i++) {
      const titulo = await ev(`document.querySelector('[data-testid="titulo-teste"]')?.innerText || ''`);
      if (/Cooper/i.test(titulo)) await ev(preencher("entrada-valor", "2500"));
      else if (/Barra/i.test(titulo)) await ev(preencher("entrada-reps", "2"));
      else if (/Flex/i.test(titulo)) await ev(preencher("entrada-reps", "22"));
      else await ev(preencher("entrada-reps", "28"));
      await dormir(300);
      await ev(clicar("proximo-teste"));
      await dormir(700);
    }
    await ev(clicar("salvar-testes"));
    await dormir(1500);
    confere(await ev(`!!document.querySelector('[data-testid="testes-salvos"]')`), "confirma o registro");
    const barra = "Barra fixa";
    confere(await ev(`!!document.querySelector('[data-testid="final-${barra}"] [data-testid="editais-teste"]')`), "a barra fixa mostra os índices de concursos");
    await ev(`document.querySelector('[data-testid="final-${barra}"] [data-testid="abrir-editais"]').click()`);
    await dormir(300);
    const txt = await ev(`document.querySelector('[data-testid="final-${barra}"] [data-testid="editais-teste"]').innerText`);
    confere(/PF 2021/.test(txt) && /PRF 2021/.test(txt) && /EsPCEx 2026\/27/.test(txt), "lista PF, PRF e EsPCEx");
    confere(/Abaixo do mínimo/.test(txt) && /Atinge o mínimo/.test(txt), "2 barras: abaixo do mínimo da PRF (3) e do Exército (3), acima do da PF (2)");
    confere(/confira sempre o edital/i.test(txt), "manda conferir o edital vigente");
    await foto("publicos-editais");
    const cooper = await ev(`document.querySelector('[data-testid="final-Teste de Cooper: corrida de 12 minutos (metros)"]')?.innerText || ''`);
    confere(/Índices de concursos \(3\)/.test(cooper), "o Cooper aparece nos três editais");
  }, { altura: 844 });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log(falhas ? `\nRESULTADO: ${falhas} falha(s)` : "\nRESULTADO: tudo ok");
process.exit(falhas ? 1 : 0);
