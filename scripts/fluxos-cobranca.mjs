// Cobrança como decisão (modo demonstração): as pendências vêm em Atrasadas, Vencendo e Mais adiante; cada uma abre uma folha
// com o que acontece com o treino do aluno e as saídas (pagar, cobrar no WhatsApp, dar mais prazo); a janela do vencendo é escolha do personal.
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-cobranca.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);
const texto = (ev, testid) => ev(`document.querySelector('[data-testid="${testid}"]')?.innerText || ''`);

console.log("Personal (390×844): pendências por grupo e a folha de decisão");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/financeiro")}&tema=escuro`, async ({ ev, esperarTexto, temTexto, foto }) => {
    await esperarTexto("Pendências", 12000);
    await dormir(600);
    const atrasadas = await texto(ev, "cobranca-atrasada");
    confere(/Atrasadas \(2\)/i.test(atrasadas) && /João Pedro/.test(atrasadas) && /Marina Costa/.test(atrasadas), "Atrasadas reúne João Pedro e Marina Costa");
    confere(/Venceu há 5 dias · treino pausado · cobrado há 2 dias/.test(atrasadas), "João: venceu há 5 dias, treino pausado, cobrado há 2 dias");
    confere(/Venceu há 1 dia · pausa em \d{2}\/\d{2}\/\d{4}/.test(atrasadas), "Marina: venceu há 1 dia e o app diz quando pausa o treino");
    const vencendo = await texto(ev, "cobranca-vencendo");
    confere(/Vencem em até 7 dias \(1\)/i.test(vencendo) && /Rebeca Vaz/.test(vencendo) && /Vence em 3 dias/.test(vencendo) && /avisou que pagou/.test(vencendo), "Vencendo mostra a Rebeca, que já avisou que pagou");
    confere(/Mais adiante/i.test(await texto(ev, "cobranca-adiante")), "o que vence depois fica recolhido em Mais adiante");
    confere(!/Vence nos próximos 7 dias/.test(await ev(`document.body.innerText`)), "a Saúde do caixa não repete mais o que o grupo Vencendo já mostra");
    await foto("cobranca-grupos");

    await ev(`document.querySelector('[data-testid="decidir-pd1"]').click()`);
    await dormir(500);
    const folha = await texto(ev, "decisao-cobranca");
    confere(/João Pedro|Mensalidade/.test(folha) && /O treino dele está pausado desde/.test(folha), "a folha explica que o treino do João está pausado");
    confere(await ev(`!!document.querySelector('[data-testid="decisao-pago"]')`) && /Dar mais prazo \(conta a partir de hoje\)/.test(folha) && /3 dias/.test(folha) && /15 dias/.test(folha), "oferece pagar e dar mais 3, 7 ou 15 dias");
    await foto("cobranca-decisao");
    await ev(`[...document.querySelectorAll('[role="group"][aria-label="Dar mais prazo"] button')].find((b) => b.innerText.trim() === '7 dias').click()`);
    await dormir(700);
    confere(await temTexto("Prazo de 7 dias dado") || !(await ev(`!!document.querySelector('[data-testid="decisao-cobranca"]')`)), "dar mais prazo avisa e fecha a folha");

    await ev(`document.querySelector('[data-testid="decidir-pd2"]').click()`);
    await dormir(500);
    confere(/o app pausa o treino dele em/.test(await texto(ev, "decisao-cobranca")), "para a Marina, a folha diz quando o app pausa o treino");
    await ev(`document.querySelector('[data-testid="decisao-pago"]').click()`);
    await dormir(700);
    confere(!(await ev(`!!document.querySelector('[data-testid="decisao-cobranca"]')`)), "marcar como pago fecha a folha");
  }, { altura: 844 });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Personal (390×844): a janela do vencendo é escolha do personal");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/combinados")}&tema=claro`, async ({ ev, esperarTexto, temTexto }) => {
    confere(await esperarTexto("No Financeiro, mostrar como vencendo quando faltar", 12000), "a regra aparece em Mensalidade em atraso");
    confere(await ev(`document.querySelector('[role="group"][aria-label="No Financeiro, mostrar como vencendo quando faltar"] button[aria-pressed="true"]')?.innerText.trim() === "7 dias"`), "o padrão é 7 dias");
    await ev(`[...document.querySelectorAll('[role="group"][aria-label="No Financeiro, mostrar como vencendo quando faltar"] button')].find((b) => b.innerText.trim() === '5 dias').click()`);
    await dormir(600);
    confere(await temTexto("aparece como vencendo"), "avisa o que mudou");
  }, { altura: 844 });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo");
process.exit(falhas ? 1 : 0);
