// Atendimento presencial, blocos (bi-set e circuito), última carga e card de atleta (modo demonstração).
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-atendimento.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);
const caminho = (ev) => ev(`location.pathname + location.search`);

console.log("Aluno: bi-set numa tela só, com a última carga");
{
  const { erros } = await sessao(`${base}?demo=aluno&ir=/aluno/treino&tema=escuro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    await esperarTexto("Exercícios de hoje", 12000);
    // escolhe o treino na lista (já abre a sessão) e volta para conferir a lista do dia
    await ev(`[...document.querySelectorAll('button')].find((b) => b.innerText.split('\\n')[0].trim() === 'B' && b.innerText.includes('exercícios')).click()`);
    await dormir(700);
    if (await ev(`document.body.innerText.toLowerCase().includes('trocar de treino?')`)) await clicarTexto("Trocar e começar");
    await dormir(2400);
    await ev(`history.pushState({}, "", "/aluno/treino"); window.dispatchEvent(new PopStateEvent("popstate"))`);
    await dormir(1500);
    confere(await temTexto("Bi-set") && (await temTexto("em sequência")), "lista do dia marca o bloco");
    await clicarTexto("Começar sessão");
    await dormir(1800);
    confere((await temTexto("Rodada 1 de 3")) && (await temTexto("Puxada frontal")) && (await temTexto("Remada baixa")), "bloco mostra os dois exercícios e a rodada");
    confere(await temTexto("Última vez"), "mostra a última carga do exercício da vez");
    await foto("bloco-biset");
    await clicarTexto("Detalhes");
    await dormir(500);
    confere(await temTexto("melhor 52,5 kg"), "o histórico completo (com a melhor carga) está em Detalhes");
    await ev(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))`);
    await dormir(400);
    await clicarTexto("Feito: Puxada frontal");
    await dormir(900);
    confere(await temTexto("Feito: Remada baixa"), "avança sozinho para o próximo exercício do bloco");
    await clicarTexto("Feito: Remada baixa");
    await dormir(1200);
    confere(await temTexto("Rodada 2 de 3"), "fecha a rodada e começa a seguinte");
  });
  if (erros.some(ruido)) console.log(erros.filter(ruido).slice(0, 4));
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Aluno: circuito com quatro exercícios");
{
  const { erros } = await sessao(`${base}?demo=aluno&ir=/aluno/treino&tema=escuro`, async ({ ev, clicarTexto, esperarTexto, temTexto }) => {
    await esperarTexto("Exercícios de hoje", 12000);
    await ev(`[...document.querySelectorAll('button')].find((b) => b.innerText.split('\\n')[0].trim() === 'C' && b.innerText.includes('exercícios')).click()`);
    await dormir(700);
    if (await ev(`document.body.innerText.toLowerCase().includes('trocar de treino?')`)) await clicarTexto("Trocar e começar");
    await dormir(2400);
    await ev(`history.pushState({}, "", "/aluno/treino"); window.dispatchEvent(new PopStateEvent("popstate"))`);
    await dormir(1500);
    await clicarTexto("Começar sessão");
    await dormir(1800);
    await clicarTexto("Exercícios");
    await dormir(600);
    confere((await temTexto("Circuito")) && (await temTexto("Agachamento livre")) && (await temTexto("Leg press")) && (await temTexto("Elevação lateral")) && (await temTexto("Prancha")), "circuito: os quatro exercícios estão na lista do treino");
    await ev(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))`);
    await dormir(400);
    confere(await temTexto("Rodada 1 de 2"), "rodadas = séries");
  });
  if (erros.some(ruido)) console.log(erros.filter(ruido).slice(0, 4));
}

console.log("Personal: atendimento presencial");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/atendimento/demo-1&tema=escuro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    confere(await esperarTexto("Atendimento presencial", 12000), "central do atendimento abre");
    confere((await temTexto("Como Rebeca chegou hoje")) && (await temTexto("Energia")) && (await temTexto("Sono da noite")), "check-in de chegada");
    await foto("atendimento-checkin");
    await ev(`document.querySelector('[role=radiogroup][aria-label="Energia"] [role=radio]:nth-child(4)').click()`);
    await ev(`document.querySelector('[role=switch]').click()`);
    await dormir(200);
    await clicarTexto("Registrar check-in");
    await dormir(1200);
    confere((await temTexto("Treino de hoje")) && (await temTexto("Continuar o treino do aluno") || (await temTexto("Começar o treino do aluno"))), "depois do check-in vai para o treino");
    confere(await temTexto("Última vez"), "treino mostra a última carga de cada exercício");
    await foto("atendimento-treino");
    await clicarTexto("o treino do aluno");
    await dormir(1800);
    confere((await caminho(ev)).startsWith("/atendimento/demo-1/treino") && (await temTexto("Atendimento · Rebeca Vaz")), "treino do aluno abre em tela cheia, lançado pelo personal");
    confere(!(await temTexto("Gravar técnica")) && !(await temTexto("vídeo de técnica")), "sem gravação de vídeo do aluno no modo atendimento");
    await ev(`history.pushState({}, "", "/treinador/atendimento/demo-1?aba=cardio"); window.dispatchEvent(new PopStateEvent("popstate"))`);
    await dormir(1500);
    confere((await temTexto("Conectar")) && (await temTexto("Adicionar outro aluno com bracelete")), "cardio individual com o bracelete do aluno pronto");
    await clicarTexto("Adicionar outro aluno com bracelete");
    await dormir(500);
    confere(await temTexto("Aluno cadastrado"), "dá para ligar mais braceletes (outros alunos)");
    await foto("atendimento-cardio");
  });
  if (erros.some(ruido)) console.log(erros.filter(ruido).slice(0, 4));
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Aluno: card de atleta");
{
  const { erros } = await sessao(`${base}?demo=aluno&ir=/aluno/avaliacao%3Faba%3Dconquistas&tema=escuro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    await esperarTexto("Evolução", 12000);
    const achou = await clicarTexto("Gerar meu card de atleta");
    await dormir(5000);
    confere(achou && (await ev(`!!document.querySelector('img[alt^="Prévia da imagem"]')`)), "prévia do card de atleta");
    await foto("card-atleta");
  });
  if (erros.some(ruido)) console.log(erros.filter(ruido).slice(0, 4));
}

console.log(falhas ? `${falhas} falha(s)` : "Tudo certo");
process.exit(falhas ? 1 : 0);
