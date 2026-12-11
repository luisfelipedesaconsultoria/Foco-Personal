// Atendimento presencial: o personal liga o bracelete do aluno atendido no próprio celular, na tela do treino.
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-atendimento-bracelete.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);

console.log("Atendimento: bracelete do aluno na tela do treino");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/atendimento/demo-1/treino&tema=escuro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    confere(await esperarTexto("Atendimento · Rebeca Vaz", 12000), "treino do aluno abre em tela cheia, lançado pelo personal");
    confere(await ev(`!!document.querySelector('[data-testid="faixa-bracelete"]')`), "a faixa do bracelete aparece na tela do exercício");
    confere(await ev(`!!document.querySelector('[data-testid="conectar-bracelete-faixa"]')`), "com o botão Conectar");
    await foto("atendimento-bracelete-antes");
    await ev(`document.querySelector('[data-testid="conectar-bracelete-faixa"]').click()`);
    await dormir(3500);
    const faixa = await ev(`document.querySelector('[data-testid="faixa-bracelete"]')?.innerText || ''`);
    confere(/[0-9]{2,3}/.test(faixa), `depois de conectar, o batimento aparece na faixa (${faixa.replace(/\n/g, " ")})`);
    confere(!(await ev(`!!document.querySelector('[data-testid="conectar-bracelete-faixa"]')`)), "e o botão Conectar sai de cena");
    await foto("atendimento-bracelete-ligado");
    await clicarTexto("Detalhes");
    await dormir(600);
    confere(await ev(`!!document.querySelector('[data-testid="cardio-no-treino"]')`), "o cartão do bracelete aparece também em Detalhes");
    confere(!(await temTexto("Gravar técnica")), "continua sem gravação de vídeo no modo atendimento");
  });
  confere(erros.filter(ruido).length === 0, `sem erros de console${erros.filter(ruido).length ? ": " + erros.filter(ruido)[0] : ""}`);
}

console.log("Atendimento: conectar o bracelete antes de começar o treino");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/atendimento/demo-1%3Faba%3Dtreino&tema=escuro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    confere(await esperarTexto("o treino do aluno", 12000), "a central mostra o treino de hoje com o botão de começar");
    confere(await ev(`!!document.querySelector('[data-testid="conectar-bracelete-treino"]')`), "e a opção de conectar o bracelete do aluno, antes de começar");
    await foto("atendimento-central-antes");
    await ev(`document.querySelector('[data-testid="conectar-bracelete-treino"]').click()`);
    await dormir(2500);
    confere(await temTexto("Bracelete pronto"), "conecta em preparação e mostra o batimento");
    confere(await temTexto("A medição começa quando você tocar em Começar sessão"), "avisa que só mede depois de começar (a frase vale também aqui)");
    await foto("atendimento-central-pronto");
    await clicarTexto("o treino do aluno");
    await dormir(3500);
    confere((await ev(`location.pathname`)).startsWith("/atendimento/demo-1/treino"), "abre o treino em tela cheia");
    const faixa = await ev(`document.querySelector('[data-testid="faixa-bracelete"]')?.innerText || ''`);
    confere(/[0-9]{2,3}/.test(faixa) && !(await ev(`!!document.querySelector('[data-testid="conectar-bracelete-faixa"]')`)), `o bracelete continua ligado na tela do treino (${faixa.replace(/\s+/g, " ")})`);
    await dormir(3000);
    const depois = (await ev(`document.querySelector('[data-testid="faixa-bracelete"]')?.innerText || ''`)).replace(/\s+/g, " ");
    confere(/[1-9][0-9]* ?kcal|[0-9] kcal/.test(depois) && depois !== faixa, "e a medição começou a contar sozinha ao entrar no treino");
    // sair do atendimento solta o bracelete
    await ev(`history.pushState({}, "", "/treinador/mais"); dispatchEvent(new PopStateEvent("popstate"))`);
    await dormir(1200);
    await ev(`history.pushState({}, "", "/treinador/atendimento/demo-1?aba=treino"); dispatchEvent(new PopStateEvent("popstate"))`);
    await dormir(1800);
    confere(await ev(`!!document.querySelector('[data-testid="conectar-bracelete-treino"]')`), "ao sair do atendimento e voltar, o bracelete está desligado de novo");
  });
  confere(erros.filter(ruido).length === 0, `sem erros de console${erros.filter(ruido).length ? ": " + erros.filter(ruido)[0] : ""}`);
}

console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo");
process.exit(falhas ? 1 : 0);
