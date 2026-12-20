// Zonas de corrida (Z1 a Z5 por ritmo e por FC) e VO2 máx. estimado (modo demonstração): ficha do aluno, treino, cardio e testes,
// referência manual do personal, visão do aluno e a chave em Combinados.
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-zonas-corrida.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);
const clicar = (id) => `document.querySelector('[data-testid="${id}"]').click()`;
const existe = (id) => `!!document.querySelector('[data-testid="${id}"]')`;
const texto = (id) => `document.querySelector('[data-testid="${id}"]')?.innerText || ''`;
const abrir = `document.querySelector('[data-testid="zonas-corrida"] button').click()`;
const preencher = (testid, v) => `(() => { const el = document.querySelector('[data-testid="${testid}"]'); const d = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value'); d.set.call(el, '${v}'); el.dispatchEvent(new Event('input', { bubbles: true })); })()`;
const medidas = `JSON.stringify({ lateral: document.documentElement.scrollWidth > innerWidth + 1, pequenos: [...document.querySelectorAll('[data-testid="zonas-corrida"] button, [data-testid="zonas-corrida"] input')].filter((b) => b.getBoundingClientRect().height > 0 && b.getBoundingClientRect().height < 44).map((b) => b.innerText || b.getAttribute('aria-label')) })`;

console.log("Personal: ficha do aluno com teste de Cooper (aba Cardio)");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/alunos/demo-1?aba=cardio")}&tema=escuro`, async ({ ev, esperarTexto, foto }) => {
    confere(await esperarTexto("Zonas de corrida", 12000), "a aba Cardio tem o cartão Zonas de corrida");
    confere((await ev(`document.querySelector('[data-testid="zonas-corrida"]').innerText`)).includes("VO2 máx. ~51,3"), "o resumo já mostra o VO2 máx. estimado (51,3, do Cooper)");
    await ev(abrir);
    await dormir(400);
    confere(await ev(`[1,2,3,4,5].every((n) => !!document.querySelector('[data-testid="zona-' + n + '"]'))`), "mostra as cinco zonas, Z1 a Z5");
    const z1 = await ev(texto("zona-1-ritmo"));
    const z4 = await ev(texto("zona-4-ritmo"));
    confere(/mais lento que \d:\d\d \/km/.test(z1), `Z1 não tem limite lento (${z1})`);
    confere(/\d:\d\d a \d:\d\d \/km/.test(z4), `Z4 tem faixa de ritmo (${z4})`);
    confere(/\d+ a \d+ bpm/.test(await ev(texto("zona-3-fc"))), "cada zona traz a faixa de batimentos");
    const txt = await ev(`document.querySelector('[data-testid="zonas-vo2"]').innerText`);
    confere(/Cooper 12 min/.test(txt), "o VO2 diz de onde veio (Cooper 12 min)");
    const m = JSON.parse(await ev(medidas));
    confere(!m.lateral && m.pequenos.length === 0, `sem rolagem lateral e alvos de 44 px (${JSON.stringify(m.pequenos)})`);
    await ev(`document.querySelector('[data-testid="zonas-corrida"]').scrollIntoView({ block: "start" })`);
    await dormir(300);
    await foto("zonas-personal");

    await ev(clicar("zonas-editar"));
    await dormir(500);
    await ev(preencher("ref-vam", "16"));
    await ev(preencher("ref-fcrepouso", "55"));
    await ev(clicar("ref-salvar"));
    await dormir(900);
    confere((await ev(`document.querySelector('[data-testid="zonas-corrida"]').innerText`)).includes("VAM 16,0 km/h"), "a VAM digitada passa a valer (16,0 km/h)");
    confere(/Informada pelo personal/.test(await ev(`document.querySelector('[data-testid="zonas-corrida"]').innerText`)), "e a tela diz que a referência é manual");
    confere((await ev(texto("zona-4-ritmo"))).startsWith("3:5"), `Z4 recalculada com a VAM 16 (${await ev(texto("zona-4-ritmo"))})`);
    await ev(clicar("zonas-editar"));
    await dormir(500);
    await ev(clicar("ref-limpar"));
    await dormir(900);
    confere((await ev(`document.querySelector('[data-testid="zonas-corrida"]').innerText`)).includes("VAM 14,0 km/h"), "Voltar ao cálculo automático devolve o resultado do teste");
  }, { altura: 844 });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Personal: aluno sem teste de corrida");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/alunos/demo-2?aba=cardio")}&tema=escuro`, async ({ ev, esperarTexto, foto }) => {
    confere(await esperarTexto("Zonas de corrida", 12000), "o cartão aparece mesmo sem teste");
    await ev(abrir);
    await dormir(400);
    confere(await ev(existe("zonas-sem-teste")), "explica que falta VAM ou VO2 e como resolver");
    confere(/falta a VAM/.test(await ev(texto("zona-2-ritmo"))), "o ritmo pede a VAM");
    confere(/\d+ a \d+ bpm/.test(await ev(texto("zona-2-fc"))), "os batimentos já aparecem (pela FC máxima)");
    confere(await ev(existe("zonas-fazer-teste")), "tem o botão do teste de Cooper");
    await foto("zonas-sem-teste");
    await ev(clicar("zonas-fazer-teste"));
    await dormir(1500);
    confere(await ev(`location.pathname.includes('/atendimento/demo-2/testes')`), "o botão abre a tela de testes");
    confere(await esperarTexto("Cooper", 8000), "com o Cooper já marcado");
  }, { altura: 844 });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Personal: aba Treino e testes mostram as zonas");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/alunos/demo-1?aba=treino")}&tema=escuro`, async ({ ev, esperarTexto }) => {
    confere(await esperarTexto("Zonas de corrida", 12000), "a aba Treino do aluno tem as zonas");
  }, { altura: 844 });
  confere(!erros.some(ruido), "sem erros de console");
  const r2 = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/alunos/demo-1?aba=evolucao")}&tema=escuro`, async ({ ev, esperarTexto }) => {
    confere(await esperarTexto("Zonas de corrida", 12000), "Evolução > Testes mostra as zonas quando há teste de corrida");
  }, { altura: 844 });
  confere(!r2.erros.some(ruido), "sem erros de console");
}

console.log("Aluno: Cardio, Treino e Testes");
for (const [caminho, nome] of [["/aluno/cardio", "Cardio"], ["/aluno/treino", "Treino"], ["/aluno/avaliacao?aba=testes", "Testes"]]) {
  const { erros } = await sessao(`${base}?demo=aluno&ir=${encodeURIComponent(caminho)}&tema=escuro`, async ({ ev, esperarTexto, foto }) => {
    confere(await esperarTexto("Zonas de corrida", 12000), `${nome}: o aluno vê as zonas`);
    await ev(abrir);
    await dormir(400);
    confere(await ev(`document.querySelectorAll('[data-testid^="zona-"][data-testid$="-ritmo"]').length === 5`), `${nome}: as cinco zonas com ritmo`);
    confere(!(await ev(existe("zonas-editar"))) && !(await ev(existe("zonas-fazer-teste"))), `${nome}: o aluno só lê (sem botões de edição)`);
    const m = JSON.parse(await ev(medidas));
    confere(!m.lateral && m.pequenos.length === 0, `${nome}: sem rolagem lateral e alvos de 44 px`);
    if (nome === "Cardio") {
      await ev(`document.querySelector('[data-testid="zonas-corrida"]').scrollIntoView({ block: "start" })`);
      await dormir(300);
      await foto("zonas-aluno-cardio");
    }
  }, { altura: 844 });
  confere(!erros.some(ruido), `${nome}: sem erros de console`);
}

console.log("Personal: a chave em Combinados");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/combinados")}&tema=escuro`, async ({ ev, esperarTexto, temTexto }) => {
    await esperarTexto("Combinados", 12000);
    await ev(`[...document.querySelectorAll('button')].find((b) => b.innerText.includes('Treino, aula e eventos'))?.click()`);
    await dormir(500);
    confere(await temTexto("Aluno vê as zonas de corrida"), "o padrão do personal tem a chave das zonas de corrida");
  }, { altura: 844 });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log(falhas ? `\nRESULTADO: ${falhas} falha(s)` : "\nRESULTADO: tudo ok");
process.exit(falhas ? 1 : 0);
