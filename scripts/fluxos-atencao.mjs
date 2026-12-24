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
    confere((await rotulosNav(ev)) === "Hoje|Atenção|Agenda|Alunos|Mais", `menu: ${await rotulosNav(ev)}`);
    confere(await ev(`!!document.querySelector('nav[aria-label="Menu principal"] button[aria-label="Ações rápidas"]')`), "botão central (+) continua no meio");
    confere((await temTexto("Agenda de hoje")) && (await temTexto("Presença de hoje")), "Hoje mostra agenda e presença");
    confere(!(await temTexto("Ajustes da semana")) && !(await temTexto("Precisa de você")), "Hoje não repete a lista nem o card de ajustes");
    confere(await ev(`!!document.querySelector('nav[aria-label="Menu principal"] a span span')`), "o selo de Atenção aparece no menu");
    await foto("hoje-novo");

    await ev(`document.querySelector('[data-testid="topo-atencao"]').click()`);
    await dormir(1200);
    confere((await caminho(ev)) === "/treinador/atencao", "a linha de Atenção, no topo do Hoje, leva para a tela Atenção");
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
    // Quatro blocos sempre à vista, sem recolher; o que já tem casa própria não se repete.
    for (const t of ["Crescer", "Entregar e reter", "Receber", "Sua conta", "Financeiro", "Sua página pública", "Convidar alunos", "Mensagens, vídeos e avisos", "Regras e avisos automáticos", "Contabilidade", "Perfil, marca e plano", "Suporte", "Ajuda"]) confere(await temTexto(t), `Mais: ${t}`);
    const linhas = await ev(`document.querySelectorAll('[data-testid^="mais-"] button').length`);
    confere(linhas === 9, `Mais tem 9 entradas (tem ${linhas})`);
    confere(await temTexto("Convidar alunos"), "Convidar alunos mora em Mais (Crescer), não no +");
    confere(!(await temTexto("Biblioteca de treinos")) && !(await temTexto("Modelos de avaliação")) && !(await temTexto("Aula ao vivo")), "Mais não repete Treinos, Avaliações nem Aula ao vivo");
    await foto("mais-nova");
    // Treinos é aba de Alunos: a barra de baixo marca Alunos, não Mais.
    await ev(`history.pushState({}, "", "/treinador/treinos"); window.dispatchEvent(new PopStateEvent("popstate"))`);
    await dormir(1200);
    confere(/Alunos/.test(await ev(`document.querySelector('nav[aria-label="Menu principal"] [data-ativo="1"]')?.innerText || ''`)), "Alunos fica marcado enquanto está em Treinos");
  });
  if (erros.some(ruido)) console.log(erros.filter(ruido).slice(0, 4));
  confere(!erros.some(ruido), "sem erros de console");
}

console.log(falhas ? `${falhas} falha(s)` : "Tudo certo");
process.exit(falhas ? 1 : 0);
