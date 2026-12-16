// Menu curto do personal: Hoje, Atenção, Alunos e Mais (modo demonstração).
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-atencao.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);
const caminho = (ev) => ev(`location.pathname`);
const rotulosNav = (ev) => ev(`[...document.querySelectorAll('nav[aria-label="Menu principal"] a')].map((a) => a.innerText.trim().split('\\n').pop()).join('|')`);

console.log("Personal: Hoje, Atenção e Mais");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador&tema=escuro`, async ({ abrirRecolhidos, ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    await esperarTexto("de você", 12000);
    confere((await rotulosNav(ev)) === "Hoje|Agenda|Alunos|Mais", `menu: ${await rotulosNav(ev)}`);
    confere(await ev(`!!document.querySelector('nav[aria-label="Menu principal"] button[aria-label="Ações rápidas"]')`), "botão central (+) continua no meio");
    confere((await temTexto("Agenda de hoje")) && (await temTexto("Presença de hoje")), "Hoje mostra agenda e presença");
    confere(!(await temTexto("Ajustes da semana")) && !(await temTexto("Precisa de você")), "Hoje não repete a lista nem o card de ajustes");
    confere(await ev(`!!document.querySelector('nav[aria-label="Menu principal"] a span span')`), "o selo de Atenção aparece no menu");
    await foto("hoje-novo");

    await ev(`document.querySelector('button[aria-label="Atenção"]').click()`);
    await dormir(1200);
    confere((await caminho(ev)) === "/treinador/atencao", "a faixa leva para Atenção");
    confere((await temTexto("Mensalidade atrasada há")) && (await temTexto("Sem atividade há 9 dias")), "um aluno junta o atraso e o sumiço, cada motivo em uma frase");
    confere(await ev(`[...document.querySelectorAll('a')].some((a) => /wa\\.me|whatsapp/.test(a.href) && a.getAttribute('aria-label') === 'Enviar aviso para João Pedro')`), "o aviso pronto abre o WhatsApp do aluno");
    confere((await temTexto("Treinos")) && (await temTexto("Voltando de pausa")), "os ajustes de treino e os avisos de pausa entram na mesma lista");
    await foto("atencao-nova");
    await clicarTexto("Ver aluno", { seletor: "button" });
    await dormir(1200);
    confere((await caminho(ev)).startsWith("/treinador/alunos/"), "Ver aluno abre a ficha");

    await ev(`document.querySelector('nav[aria-label="Menu principal"] a[href="/treinador/mais"]').click()`);
    await dormir(1000);
    confere((await caminho(ev)) === "/treinador/mais", "Mais abre");
    // Os grupos abrem um de cada vez (um aberto fecha o outro).
    for (const t of ["Avisos e automações", "Perfil e plano"]) confere(await temTexto(t), `Mais: ${t}`);
    await abrirRecolhidos("Seus alunos");
    for (const t of ["Agenda", "Financeiro", "Caixa de entrada"]) confere(await temTexto(t), `Mais: ${t}`);
    await abrirRecolhidos("Seu material");
    for (const t of ["Biblioteca de treinos", "Modelos de avaliação", "Recados em vídeo", "Aula ao vivo"]) confere(await temTexto(t), `Mais: ${t}`);
    await foto("mais-nova");
    await clicarTexto("Biblioteca de treinos", { seletor: "button" });
    await dormir(1200);
    confere((await caminho(ev)) === "/treinador/treinos", "a biblioteca abre a partir de Mais");
    confere(/Mais/.test(await ev(`document.querySelector('nav[aria-label="Menu principal"] [data-ativo="1"]')?.innerText || ''`)), "Mais fica marcado enquanto está na biblioteca");
  });
  if (erros.some(ruido)) console.log(erros.filter(ruido).slice(0, 4));
  confere(!erros.some(ruido), "sem erros de console");
}

console.log(falhas ? `${falhas} falha(s)` : "Tudo certo");
process.exit(falhas ? 1 : 0);
