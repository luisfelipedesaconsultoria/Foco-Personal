// Menus reorganizados (modo demonstração): Mais do personal sem repetição, Conta e Treino do aluno enxutos.
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-menus.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);
const caminho = (ev) => ev(`location.pathname + location.search`);

console.log("Personal: Perfil, Comunicar, Automações e menu da conta sem repetição");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/perfil&tema=escuro`, async ({ ev, esperarTexto, temTexto, clicarTexto, foto }) => {
    await esperarTexto("Plano e assinatura", 12000);
    confere(!(await temTexto("Regras e combinados")) && !(await temTexto("Lembretes e avisos")), "Perfil não repete Regras e combinados nem os avisos");
    confere(await temTexto("Seus dados e marca"), "Perfil mantém dados, marca e painel");
    await ev(`history.pushState({}, "", "/treinador/comunicar"); window.dispatchEvent(new PopStateEvent("popstate"))`);
    await esperarTexto("Do aluno para você", 8000);
    confere(!(await temTexto("No automático")) && !(await temTexto("Avisos e automações")), "Comunicar não repete Avisos e automações");
    await ev(`history.pushState({}, "", "/treinador/automacoes"); window.dispatchEvent(new PopStateEvent("popstate"))`);
    await esperarTexto("Regras e avisos automáticos", 8000);
    await clicarTexto("Chegam para você");
    await dormir(500);
    confere((await ev(`!!document.querySelector('[data-testid="avisos-aparelho"]')`)) && (await temTexto("Receber neste aparelho")), "Automações tem o ativar os avisos neste aparelho");
    await foto("automacoes-aparelho");
    await ev(`document.querySelector('button[aria-label="Menu da conta"]').click()`);
    await dormir(600);
    confere((await temTexto("Sair da conta")) && !(await temTexto("Redefinir senha")), "menu da conta mantém tema, texto e Sair, sem a senha repetida");
  });
  if (erros.some(ruido)) console.log(erros.filter(ruido).slice(0, 4));
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Aluno: Conta em quatro blocos");
{
  const { erros } = await sessao(`${base}?demo=aluno&ir=/aluno/perfil&tema=escuro`, async ({ ev, esperarTexto, temTexto, clicarTexto, foto }) => {
    await esperarTexto("Com seu personal", 12000);
    for (const t of ["Com seu personal", "Mensagens", "Pagar mensalidade", "Buscar função", "Combinados com seu personal", "Neste aparelho", "Avisos no celular", "Como usar o app", "Senha, privacidade e seus dados", "Sair da conta"]) confere(await temTexto(t), `Conta: ${t}`);
    confere(await ev(`!!document.querySelector('[data-testid="abrir-mensagens"] span[class*="bg-erro-fill"]')`), "Mensagens mostra o selo de não lidas");
    confere(await ev(`!!document.querySelector('[data-testid="bloco-aceite"]')`), "combinados abrem sozinhos quando falta confirmar");
    const alt = await ev(`document.documentElement.scrollHeight`);
    confere(alt <= 844 * 1.7, `Conta cabe em até 1,7 tela (${alt}px)`);
    await foto("conta-aluno");
    await ev(`document.querySelector('[data-testid="abrir-mensagens"]').click()`);
    await dormir(1000);
    confere((await caminho(ev)) === "/aluno/mensagens", "Mensagens abre a conversa");
  });
  if (erros.some(ruido)) console.log(erros.filter(ruido).slice(0, 4));
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Aluno: Falar com meu personal abre a conversa; a aula ao vivo tem um nome só");
{
  const { erros } = await sessao(`${base}?demo=aluno&ir=/aluno&tema=escuro`, async ({ ev, esperarTexto, temTexto, clicarTexto, foto }) => {
    await esperarTexto("Início", 12000);
    await ev(`document.querySelector('button[aria-label="Ações rápidas"]').click()`);
    await dormir(600);
    confere(await temTexto("Cheguei") && !(await temTexto("Treino ao vivo")), "o + do aluno tem Cheguei e não tem Treino ao vivo");
    await clicarTexto("Falar com meu personal");
    await dormir(500);
    confere(await ev(`!!document.querySelector('[data-testid="abrir-conversa"]')`), "Falar com meu personal oferece abrir a conversa");
    await foto("falar-com-personal");
    await ev(`document.querySelector('[data-testid="abrir-conversa"]').click()`);
    await dormir(1000);
    confere((await caminho(ev)) === "/aluno/mensagens", "abre a conversa");
    await ev(`history.pushState({}, "", "/aluno/cardio"); window.dispatchEvent(new PopStateEvent("popstate"))`);
    await dormir(1000);
    confere(await temTexto("Cardio"), "a tela do aluno se chama Cardio");
  });
  if (erros.some(ruido)) console.log(erros.filter(ruido).slice(0, 4));
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Aluno: Treino enxuto");
{
  const { erros } = await sessao(`${base}?demo=aluno&ir=/aluno/treino&tema=escuro`, async ({ ev, esperarTexto, temTexto, clicarTexto, foto }) => {
    await esperarTexto("Exercícios de hoje", 12000);
    const alt = await ev(`document.documentElement.scrollHeight`);
    confere(alt <= 844 * 1.7, `Treino cabe em até 1,7 tela (${alt}px)`);
    confere((await temTexto("Seus treinos")) && (await temTexto("Exercícios de hoje")), "treinos e exercícios continuam no topo");
    confere(await temTexto("Histórico e cargas"), "uma linha leva ao histórico");
    confere(!(await temTexto("Recomeçar treino do zero")) && !(await temTexto("Estou com pouco tempo")), "as ações raras não ficam soltas na tela");
    await foto("treino-enxuto");
  });
  if (erros.some(ruido)) console.log(erros.filter(ruido).slice(0, 4));
  confere(!erros.some(ruido), "sem erros de console");
}

console.log(falhas ? `${falhas} falha(s)` : "Tudo certo");
process.exit(falhas ? 1 : 0);
