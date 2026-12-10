// Escolha do treino (aluno e sessão), incluir alunos na aula ao vivo e bracelete antes de começar (modo demonstração).
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-revisao.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);
const caminho = (ev) => ev(`location.pathname + location.search`);
const tocarDia = (ev, letra) => ev(`[...document.querySelectorAll('button')].find((b) => b.innerText.split(String.fromCharCode(10))[0].trim() === ${JSON.stringify(letra)} && b.innerText.includes('exercícios')).click()`);

console.log("Aluno: escolher o treino, sair e escolher outro");
{
  const { erros } = await sessao(`${base}?demo=aluno&ir=/aluno/treino&tema=escuro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    await esperarTexto("Exercícios de hoje", 12000);
    confere(await temTexto("Seus treinos"), "o menu de treinos aparece na tela Treino");
    await tocarDia(ev, "C");
    await dormir(700);
    if (await temTexto("Trocar de treino?")) await clicarTexto("Trocar e começar");
    await dormir(2400);
    confere((await caminho(ev)).startsWith("/sessao") && (await temTexto("Agachamento")), "tocar em C abre o treino C");
    // sair → escolher outro treino, sem voltar para a tela inicial
    await ev(`document.querySelector('button[aria-label="Sair ou encerrar o treino"]').click()`);
    await dormir(500);
    confere(await temTexto("Escolher outro treino"), "o menu de saída oferece escolher outro treino");
    await clicarTexto("Escolher outro treino");
    await dormir(500);
    confere((await ev(`document.querySelectorAll('[data-testid="escolher-treino"] button').length`)) >= 3, "lista os treinos do programa");
    await foto("revisao-escolher-treino");
    await ev(`[...document.querySelectorAll('[data-testid="escolher-treino"] button')].find((b) => b.innerText.trim().startsWith('B')).click()`);
    await dormir(1800);
    confere((await temTexto("Puxada frontal")) && (await caminho(ev)).startsWith("/sessao"), "escolher B troca o treino na própria sessão");
    // continuar depois leva ao MENU de treinos
    await ev(`document.querySelector('button[aria-label="Sair ou encerrar o treino"]').click()`);
    await dormir(400);
    await clicarTexto("Continuar depois");
    await dormir(1200);
    confere((await caminho(ev)) === "/aluno/treino", "continuar depois volta ao menu de treinos (não à tela inicial)");
    confere(await temTexto("Seus treinos"), "e o menu está lá para escolher");
  });
  if (erros.some(ruido)) console.log(erros.filter(ruido).slice(0, 4));
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Treinador: incluir alunos na aula, antes e durante");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/cardio&tema=escuro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    await esperarTexto("Vamos montar a sala?", 12000);
    await clicarTexto("Abrir sala da aula");
    confere(await esperarTexto("SALA DE PREPARAÇÃO", 6000), "a sala abre em preparação");
    confere(await ev(`!!document.querySelector('[data-testid="incluir-alunos-preparacao"]')`), "na preparação há o botão Incluir alunos na aula");
    await ev(`document.querySelector('[data-testid="incluir-alunos-preparacao"]').click()`);
    await dormir(700);
    confere(await temTexto("Incluir alunos na aula") && (await temTexto("Marina Costa")), "o menu lista os alunos para incluir");
    await ev(`document.querySelector('[data-testid="modo-app"]').click()`);
    await dormir(200);
    await ev(`[...document.querySelectorAll('[data-testid="lista-incluir"] button')].filter((b) => /Marina|João/.test(b.innerText)).forEach((b) => b.click())`);
    await dormir(300);
    await foto("revisao-incluir-alunos");
    confere(await temTexto("Incluir 2 alunos"), "marca mais de um aluno de uma vez");
    await ev(`document.querySelector('[data-testid="confirmar-incluir"]').click()`);
    await dormir(1200);
    confere(await temTexto("foram chamados"), "avisa que os alunos foram chamados");
    confere(await ev(`document.querySelector('[data-testid="alunos-chamados"]')?.innerText.includes('Marina')`), "os chamados aparecem como esperados");
    await clicarTexto("Iniciar aula agora");
    await esperarTexto("AO VIVO", 6000);
    await dormir(800);
    confere(await ev(`!!document.querySelector('[data-testid="incluir-alunos"]')`), "com a aula rolando o botão Incluir alunos continua disponível");
    await ev(`document.querySelector('[data-testid="incluir-alunos"]').click()`);
    await dormir(700);
    confere(await temTexto("A aula já está rolando"), "durante a aula o menu avisa como o aluno novo conta");
    await foto("revisao-incluir-durante");
  });
  if (erros.some(ruido)) console.log(erros.filter(ruido).slice(0, 4));
  confere(!erros.some(ruido), "sem erros de console");
}

console.log(falhas ? `\n${falhas} verificações falharam` : "\ntudo certo");
process.exit(falhas ? 1 : 0);
