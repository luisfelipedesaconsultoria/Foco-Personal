// Fim de ciclo (modo demonstração): o ciclo terminou, a fila da Hoje mostra a aderência e a decisão sugerida, o personal
// renova com o motivo escrito e escolhe se recomeça mais leve; o mínimo de aderência é regra do personal.
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-ciclo.mjs [pasta-de-fotos]
import { sessao, dormir, trazerDecisao, textoDoCartao } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);
const texto = (ev, testid) => ev(`document.querySelector('[data-testid="${testid}"]')?.innerText || ''`);

console.log("Personal (390×844): o ciclo terminou e aparece na fila da Hoje com o motivo");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador?fila=1")}&tema=escuro`, async ({ ev, esperarTexto, foto }) => {
    await esperarTexto("Fila de decisões", 12000);
    await dormir(800);
    confere((await trazerDecisao(ev, "Rebeca Vaz", "Ciclo terminou")) || (await trazerDecisao(ev, "Rebeca Vaz")), "a Rebeca está na fila");
    const pagina = await textoDoCartao(ev);
    confere(/Ciclo terminou/.test(pagina), "o aluno aparece com o rótulo \"Ciclo terminou\"");
    confere(/58%/.test(pagina) && /14 de 24 sessões/.test(pagina), "o motivo mostra a aderência e as sessões feitas");
    confere(/recomeçar mais leve/i.test(pagina), "e a decisão sugerida");
    await foto("ciclo-atencao");
    const renovar = `[...document.querySelectorAll('[data-testid="decisao"] button')].find((b) => b.innerText.trim() === 'Renovar ciclo')`;
    confere(await ev(`!!${renovar}`), "tem o botão Renovar ciclo");
    await ev(`${renovar}.click()`);
    await dormir(1200);
    confere(/gerar-plano/.test(await ev(`location.pathname`)), "o botão leva à montagem do plano do aluno");
    await esperarTexto("Como foi o ciclo", 8000);
    const cartao = await texto(ev, "ciclo-do-aluno");
    confere(/abaixo do mínimo de 70%/.test(cartao), "a montagem repete o resultado do ciclo e o mínimo do personal");
    await foto("ciclo-renovar");
    const antes = await ev(`document.querySelector('[data-testid="ciclo-recomecar-leve"]').getAttribute('aria-pressed')`);
    await ev(`document.querySelector('[data-testid="ciclo-recomecar-leve"]').click()`);
    await dormir(500);
    const depois = await ev(`document.querySelector('[data-testid="ciclo-recomecar-leve"]').getAttribute('aria-pressed')`);
    // Renovar ciclo já abre a montagem com o próximo ciclo mais leve (aderência abaixo do mínimo); desligar continua sendo decisão do personal.
    confere(antes === "true" && depois === "false", "Renovar ciclo já vem recomeçando mais leve, e o personal pode desligar");
  }, { altura: 844 });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Personal (390×844): aluno sem ciclo para decidir não recebe cartão");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/alunos/demo-2/gerar-plano")}&tema=claro`, async ({ ev, esperarTexto }) => {
    await esperarTexto("Automática", 12000);
    await dormir(500);
    confere(await ev(`!document.querySelector('[data-testid="ciclo-do-aluno"]')`), "sem ciclo terminado, a montagem fica como antes");
  }, { altura: 844 });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Personal (390×844): aderência mínima em Combinados");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/combinados")}&tema=escuro`, async ({ ev, esperarTexto, temTexto }) => {
    await esperarTexto("Treino, aula e eventos", 12000);
    await ev(`document.querySelector('[data-testid="combinados-atencao"] button')?.click()`);
    await dormir(500);
    confere(await temTexto("Ciclo terminou"), "o sinal \"Ciclo terminou\" está entre os de Atenção");
    confere(await temTexto("Aderência mínima para o próximo ciclo progredir"), "o personal escolhe a aderência mínima");
    confere(await ev(`[...document.querySelectorAll('button[aria-pressed="true"]')].some((b) => b.innerText.trim() === '70%')`), "o padrão é 70%");
  }, { altura: 844 });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo");
process.exit(falhas ? 1 : 0);
