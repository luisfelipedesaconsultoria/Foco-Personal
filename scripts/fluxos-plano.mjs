// Plano fixo do treinador (R$ 29,90): tela "Plano e assinatura", link no perfil e gestão pelo admin (modo demonstração).
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-plano.mjs
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ir = (ev, rota, espera = 2200) => ev(`history.pushState({}, "", ${JSON.stringify(rota)}); window.dispatchEvent(new PopStateEvent("popstate")); window.scrollTo(0, 0)`).then(() => dormir(espera));
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg/i.test(e);

console.log("Treinador");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/perfil&tema=claro`, async ({ clicarTexto, esperarTexto, temTexto, foto }) => {
    confere(await esperarTexto("Plano e assinatura", 12000), "perfil tem o atalho Plano e assinatura");
    await clicarTexto("Plano e assinatura");
    await dormir(1500);
    confere((await temTexto("R$")) && (await temTexto("29,90")), "mostra o valor fixo de R$ 29,90");
    confere(await temTexto("/mês"), "valor é mensal");
    confere(await temTexto("Pago até"), "mostra até quando o mês está pago");
    confere(await temTexto("O que está incluído") && (await temTexto("Alunos ilimitados")), "lista o que está incluído");
    confere((await temTexto("dez/2026")) && (await temTexto("nov/2026")), "histórico de pagamentos");
    await foto("plano-treinador");
  });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Admin");
{
  const { erros } = await sessao(`${base}?demo=admin&ir=/admin/treinadores&tema=claro`, async ({ clicarTexto, esperarTexto, temTexto, foto }) => {
    confere(await esperarTexto("Treinadores", 12000), "lista de treinadores abre");
    confere((await temTexto("Ativo")) && (await temTexto("Trial")), "mostra o estado de cada treinador");
    confere(await temTexto("Pago até"), "mostra até quando o plano está pago");
    await clicarTexto("Camila Rocha");
    await dormir(600);
    confere(await temTexto("Registrar pagamento: +1 mês"), "botão registrar pagamento");
    confere((await temTexto("+3 meses")) && (await temTexto("+12 meses")), "pagamento de vários meses");
    confere(await temTexto("Ativar sem vencimento (cortesia)"), "cortesia continua possível");
    confere(await temTexto("plano padrão R$ 29,90"), "mensalidade padrão do plano");
    await foto("plano-admin");
  });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Admin: configurações");
{
  const { erros } = await sessao(`${base}?demo=admin&ir=/admin/configuracoes&tema=claro`, async ({ esperarTexto, temTexto, ev, foto }) => {
    confere(await esperarTexto("Plano dos treinadores", 12000), "configurações mostram o plano");
    confere(await temTexto("R$ 29,90 por mês") && (await temTexto("7 dias")), "valor e teste de 7 dias");
    confere(await temTexto("Chave Pix para receber a assinatura"), "campo da chave Pix da plataforma");
    confere(await ev(`document.getElementById("pix-plataforma")?.value === "pagamentos@focopersonal.exemplo"`), "campo vem preenchido com a chave atual");
    confere(await temTexto("Salvar chave Pix"), "botão salvar");
    await foto("plano-admin-config");
  });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log(falhas ? `RESULTADO: ${falhas} falha(s)` : "RESULTADO: tudo ok");
process.exit(falhas ? 1 : 0);
