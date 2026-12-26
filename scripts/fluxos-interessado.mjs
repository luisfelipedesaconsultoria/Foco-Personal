// Interessado em ciclo fechado (modo demonstração): quem pediu para treinar e foi chamado, mas não virou aluno nem foi descartado,
// volta para a Atenção depois do prazo que o personal escolheu; chamar de novo zera a espera; o prazo é regra do personal.
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-interessado.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);
const cartao = (nome) => `[...document.querySelectorAll('[data-testid="interessado"]')].find((c) => c.innerText.includes('${nome}'))`;

console.log("Personal (390×844): o interessado chamado e sem resposta volta para a fila");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/negocio?pedidos=1")}&tema=escuro`, async ({ ev, esperarTexto, temTexto, foto }) => {
    confere(await esperarTexto("Pedidos de novos alunos", 12000), "Negócio abre a folha de quem pediu para treinar");
    await dormir(900);
    const quantos = () => ev(`document.querySelectorAll('[data-testid="interessado"]').length`);
    confere((await quantos()) === 2, "aparecem o novo (Paula) e o chamado sem resposta (Carlos)");
    const carlos = await ev(`${cartao("Carlos Dias")}?.innerText || ''`);
    confere(/Sem resposta/i.test(carlos) && /chamou há 6 dias/.test(carlos) && /Retome ou encerre/.test(carlos), "Carlos aparece como Sem resposta, com há quantos dias foi chamado");
    confere(!/Sem resposta|chamou há/.test(await ev(`${cartao("Paula Mendes")}?.innerText || ''`)), "Paula, que é nova, não leva o aviso de retomada");
    await foto("interessado-retomar");

    await ev(`document.addEventListener('click', (e) => { const a = e.target.closest('a[href*="wa.me"], a[href*="whatsapp"]'); if (a) e.preventDefault(); }, true)`);
    await ev(`document.querySelector('[aria-label="Chamar Carlos Dias no WhatsApp"]').click()`);
    await dormir(700);
    confere((await quantos()) === 1, "chamar de novo zera a espera: Carlos sai da fila");
    confere(!!(await ev(`!!${cartao("Paula Mendes")}`)) && !(await ev(`!!${cartao("Carlos Dias")}`)), "Paula continua esperando e Carlos não aparece mais");
  }, { altura: 844 });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Personal: descartar encerra o contato que não respondeu");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/negocio?pedidos=1")}&tema=claro`, async ({ ev, esperarTexto, temTexto }) => {
    await esperarTexto("Carlos Dias", 12000);
    await dormir(600);
    await ev(`document.querySelector('[aria-label="Descartar contato de Carlos Dias"]').click()`);
    await dormir(700);
    confere(!(await ev(`!!${cartao("Carlos Dias")}`)), "Carlos descartado sai dos pedidos");
  }, { altura: 844 });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Personal: o prazo para lembrar é escolha dele");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/combinados")}&tema=claro`, async ({ ev, esperarTexto, temTexto, foto }) => {
    const grupo = `[role="group"][aria-label="Interessado que você chamou e não respondeu: lembrar depois de"]`;
    confere(await esperarTexto("Interessado que você chamou e não respondeu", 12000), "a regra aparece em Regras e combinados");
    confere(await ev(`document.querySelector('${grupo} button[aria-pressed="true"]')?.innerText.trim() === "5 dias"`), "o padrão é lembrar em 5 dias");
    await ev(`[...document.querySelectorAll('${grupo} button')].find((b) => b.innerText.trim() === 'Não lembrar').click()`);
    await dormir(600);
    confere(await temTexto("não volta para a fila"), "desligar avisa o que mudou");
    await foto("interessado-regra");
  }, { altura: 844 });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo");
process.exit(falhas ? 1 : 0);
