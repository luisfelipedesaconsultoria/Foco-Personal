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

console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo");
process.exit(falhas ? 1 : 0);
