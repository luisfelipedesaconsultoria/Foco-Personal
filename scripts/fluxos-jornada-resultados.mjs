// Jornada visível e relatório de resultados (modo demonstração): o personal vê a jornada do aluno, confere o relatório de uma página
// e aprova em 1 toque; o aluno vê a própria jornada e abre o relatório que o personal aprovou.
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-jornada-resultados.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);
const caminho = (ev) => ev(`location.pathname`);
const existe = (ev, seletor) => ev(`!!document.querySelector(${JSON.stringify(seletor)})`);
const texto = (ev, seletor) => ev(`document.querySelector(${JSON.stringify(seletor)})?.innerText || ""`);
const semRolagemLateral = (ev) => ev(`document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1`);

console.log("Personal: Evolução da ficha tem a jornada e o atalho do relatório de resultados");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/alunos/demo-1?aba=evolucao")}&tema=escuro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    await esperarTexto("Jornada de Rebeca", 12000);
    confere(await existe(ev, '[data-testid="jornada-visivel"]'), "a Evolução mostra a jornada do aluno");
    confere((await texto(ev, '[data-testid="jornada-semana"]')).includes("Semana 3 de 8"), "diz em que semana está (3 de 8)");
    const barra = await ev(`document.querySelector('[data-testid="jornada-barra"]')?.getAttribute('aria-label') || ""`);
    confere(/Semana 3 de 8/.test(barra) && /a seguir/.test(barra), `a barra tem texto para quem não vê (${barra})`);
    const onde = await texto(ev, '[data-testid="jornada-onde"]');
    confere(onde.startsWith("Em:") && onde.includes("A seguir:"), `diz a fase atual e o que vem a seguir, em uma linha (${onde})`);
    confere(!(await existe(ev, '[data-testid="jornada-marcos"]')), "na ficha os marcos ficam de fora (são do aluno)");
    confere(await existe(ev, '[data-testid="abrir-resultados"]'), "tem o atalho Relatório de resultados (1 toque da Evolução)");
    confere(await semRolagemLateral(ev), "sem rolagem lateral");
    await foto("jornada-personal");
    await clicarTexto("Relatório de resultados", { seletor: '[data-testid="abrir-resultados"]' });
    await esperarTexto("Aprovar e enviar para Rebeca", 8000);
    confere((await caminho(ev)) === "/treinador/alunos/demo-1/resultados", "abre o relatório de resultados do aluno");
  });
  confere(!erros.filter(ruido).length, `sem erros no console (${erros.filter(ruido).slice(0, 2).join(" | ")})`);
}

console.log("Personal: relatório de uma página, conferido e aprovado em 1 toque");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/alunos/demo-1/resultados&tema=escuro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    await esperarTexto("Aprovar e enviar para Rebeca", 12000);
    confere(await existe(ev, '[data-testid="poster-resultados"]'), "o pôster do relatório aparece");
    const grande = await texto(ev, '[data-testid="poster-destaque"]');
    confere(/\d/.test(grande) && !/NaN|undefined/.test(grande), `o número grande é um valor real (${grande.replace(/\n/g, " / ")})`);
    for (const id of ["poster-numeros", "poster-corpo", "poster-cargas", "poster-frequencia", "poster-proximo-foco"]) confere(await existe(ev, `[data-testid="${id}"]`), `bloco ${id}`);
    confere(await existe(ev, '[data-testid="jornada-visivel"]'), "a jornada está no relatório");
    const todo = await ev(`document.body.innerText`);
    confere(!/NaN|undefined|Infinity/.test(todo), "nenhum NaN, undefined ou Infinity na página");
    confere(await semRolagemLateral(ev), "sem rolagem lateral");
    await foto("resultados-personal");
    // 1 toque aprova
    await clicarTexto("Aprovar e enviar para Rebeca", { seletor: '[data-testid="aprovar-resultados"]' });
    await esperarTexto("Enviado ao aluno", 4000);
    confere(await temTexto("Enviado ao aluno"), "um toque aprova e envia (o botão passa a 'Enviado ao aluno')");
    confere(await ev(`document.querySelector('[data-testid="aprovar-resultados"]')?.disabled === true`), "e não dá para enviar duas vezes sem querer");
  });
  confere(!erros.filter(ruido).length, `sem erros no console (${erros.filter(ruido).slice(0, 2).join(" | ")})`);
}

console.log("Personal: respeita o tipo (avulso mostra aulas, não meta da semana)");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/alunos/demo-5/resultados&tema=escuro`, async ({ ev, esperarTexto, temTexto, foto }) => {
    await esperarTexto("Aprovar e enviar para Sofia", 12000);
    const freq = await texto(ev, '[data-testid="poster-frequencia"]');
    confere(/Aulas/i.test(freq) && /Saldo de aulas/.test(freq), `avulso: frequência vira Aulas e saldo (${freq.replace(/\n/g, " / ")})`);
    confere(!/Esta semana|Semanas seguidas/.test(freq), "avulso: sem meta da semana nem semanas seguidas");
    await foto("resultados-avulso");
  });
  confere(!erros.filter(ruido).length, `sem erros no console (${erros.filter(ruido).slice(0, 2).join(" | ")})`);
}

console.log("Aluno: jornada na Evolução e o relatório que o personal aprovou");
{
  const { erros } = await sessao(`${base}?demo=aluno&ir=/aluno/avaliacao&tema=escuro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    await esperarTexto("Sua jornada", 12000);
    confere(await existe(ev, '[data-testid="jornada-visivel"]'), "a Evolução do aluno mostra a jornada");
    confere((await texto(ev, '[data-testid="jornada-onde"]')).startsWith("Você está em:"), "com a fase em nome humano");
    confere(await existe(ev, '[data-testid="abrir-meus-resultados"]'), "e o relatório aprovado pelo personal, a 1 toque");
    confere(await semRolagemLateral(ev), "sem rolagem lateral");
    await foto("jornada-aluno");
    await clicarTexto("Meu relatório de resultados", { seletor: '[data-testid="abrir-meus-resultados"]' });
    await esperarTexto("Relatório de resultados", 8000);
    confere((await caminho(ev)) === "/aluno/resultados", "abre a página do relatório");
    for (let i = 0; i < 20 && !(await existe(ev, '[data-testid="poster-resultados"]')); i++) await dormir(400);
    confere(await existe(ev, '[data-testid="poster-resultados"]'), "o aluno vê o pôster");
    confere(!(await existe(ev, '[data-testid="aprovar-resultados"]')), "o aluno não vê o botão de aprovar");
    await foto("resultados-aluno");
  });
  confere(!erros.filter(ruido).length, `sem erros no console (${erros.filter(ruido).slice(0, 2).join(" | ")})`);
}

console.log("Aluno em tela de celular pequena (360 px, texto ampliado): o relatório não quebra");
{
  const { erros } = await sessao(`${base}?demo=aluno&ir=/aluno/resultados&tema=claro`, async ({ ev, esperarTexto, foto }) => {
    await esperarTexto("Relatório de resultados", 12000);
    await ev(`document.documentElement.style.fontSize = '125%'`);
    await dormir(500);
    confere(await semRolagemLateral(ev), "sem rolagem lateral com texto a 125%");
    await foto("resultados-360-125");
  }, { largura: 360 });
  confere(!erros.filter(ruido).length, `sem erros no console (${erros.filter(ruido).slice(0, 2).join(" | ")})`);
}

console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo.");
process.exit(falhas ? 1 : 0);
