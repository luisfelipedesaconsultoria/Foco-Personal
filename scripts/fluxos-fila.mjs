// Treinos livres e fila sugerida (modo demonstração).
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-fila.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);
const caminho = (ev) => ev(`location.pathname + location.search`);
// A linha do treino na lista "Seus treinos": o primeiro texto é a letra (A, B, C).
const linha = (l) => `[...document.querySelectorAll('button')].find((b) => b.innerText.split('\\n')[0].trim() === '${l}' && b.innerText.includes('exercícios'))`;

console.log("Aluno: lista de treinos livres");
{
  const { erros } = await sessao(`${base}?demo=aluno&ir=/aluno/treino&tema=escuro`, async ({ ev, esperarTexto, temTexto, clicarTexto, foto }) => {
    await esperarTexto("Seus treinos", 12000);
    confere((await ev(`${linha("A")} ? 1 : 0`)) === 1 && (await ev(`${linha("B")} ? 1 : 0`)) === 1 && (await ev(`${linha("C")} ? 1 : 0`)) === 1, "os três treinos aparecem como linhas com play");
    confere(await temTexto("Sugerido"), "marca o sugerido da fila");
    confere(await ev(`/sugerido/i.test(${linha("B")}.innerText)`), "depois do A feito ontem, o sugerido é o B");
    confere(await ev(`${linha("B")}.innerText.includes('Feito há 3 dias')`), "mostra quando cada treino foi feito");
    confere(await ev(`${linha("A")}.innerText.includes('em andamento')`), "o treino pela metade aparece como em andamento");
    confere(await ev(`${linha("C")}.innerText.includes('Ainda não feito')`), "treino nunca feito aparece como tal");
    await foto("fila-lista");
    await ev(`${linha("C")}.click()`);
    await dormir(600);
    await clicarTexto("Trocar e começar");
    await dormir(2800);
    confere((await caminho(ev)).startsWith("/sessao"), "tocar em qualquer treino já abre a sessão (sem dia fixo)");
    confere(await temTexto("Agachamento livre"), "abre o treino escolhido (C), não o sugerido");
  });
  if (erros.some(ruido)) console.log(erros.filter(ruido).slice(0, 4));
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Aluno: trocar com treino pela metade pede confirmação");
{
  const { erros } = await sessao(`${base}?demo=aluno&ir=/aluno/treino&tema=escuro`, async ({ ev, esperarTexto, temTexto, clicarTexto }) => {
    await esperarTexto("Seus treinos", 12000);
    // A demonstração começa com o A com 1 exercício feito.
    await ev(`${linha("B")}.click()`);
    await dormir(800);
    confere(await temTexto("Trocar de treino?"), "pergunta antes de trocar");
    confere(await temTexto("fica salvo no histórico"), "explica que o que foi feito fica salvo");
    await clicarTexto("Continuar o de hoje");
    await dormir(500);
    confere(!(await temTexto("Trocar de treino?")) && (await caminho(ev)).startsWith("/aluno"), "continuar o de hoje fecha e fica na tela");
    await ev(`${linha("B")}.click()`);
    await dormir(600);
    await clicarTexto("Trocar e começar");
    await dormir(2800);
    confere((await caminho(ev)).startsWith("/sessao"), "confirmando, abre o outro treino");
  });
  if (erros.some(ruido)) console.log(erros.filter(ruido).slice(0, 4));
  confere(!erros.some(ruido), "sem erros de console");
}

console.log(falhas ? `${falhas} falha(s)` : "Tudo certo");
process.exit(falhas ? 1 : 0);
