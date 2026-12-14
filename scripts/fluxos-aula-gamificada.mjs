// Aula ao vivo gamificada (modo demonstração): meta em destaque no card, comemoração de meta batida, energia da turma que
// acompanha o número de alunos e pode ser ajustada pelo personal, e o resumo completo no fim.
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-aula-gamificada.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);
const contar = (ev, seletor) => ev(`document.querySelectorAll(${JSON.stringify(seletor)}).length`);

console.log("Aula com meta: cards, energia ajustável, telão e resumo final");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/cardio&tema=escuro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    await esperarTexto("Vamos montar a sala?", 12000);
    await clicarTexto("Calorias", { seletor: "button" });
    await dormir(300);
    await clicarTexto("150 kcal", { seletor: "button" });
    await clicarTexto("Abrir sala da aula", { seletor: "button" });
    await esperarTexto("Iniciar aula agora", 6000);
    await clicarTexto("Iniciar aula agora");
    confere(await esperarTexto("AO VIVO", 6000), "aula iniciada");
    await dormir(3000);

    // energia da turma: a régua vem do número de alunos (4 alunos x 250 = 1000)
    confere(await ev(`document.querySelector('[data-testid="regua-da-turma"]')?.innerText.includes('1000 pts para 4 alunos')`), "a régua da energia acompanha os alunos (4 alunos: 1000 pts)");
    confere(await ev(`document.querySelector('[data-testid="proximo-marco"]')?.innerText.includes('Aquecida')`), "o próximo marco aparece");

    // ajustar: nível Desafio e depois total manual
    await ev(`document.querySelector('[data-testid="ajustar-energia"]')?.click()`);
    await dormir(500);
    confere(await temTexto("Marcos desta aula"), "o painel de ajuste mostra os marcos");
    await ev(`document.querySelector('[data-testid="energia-nivel-leve"]')?.click()`);
    await dormir(200);
    confere(await ev(`document.querySelector('[data-testid="energia-previa"]')?.innerText.includes('600 pts')`), "nível Leve: topo em 600 pts para 4 alunos");
    await ev(`document.querySelector('[data-testid="energia-manual"]')?.click()`);
    await dormir(200);
    await ev(`(() => { const i = document.querySelector('[data-testid="energia-total"]'); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(i, '200'); i.dispatchEvent(new Event('input', { bubbles: true })); })()`);
    await dormir(200);
    confere(await ev(`document.querySelector('[data-testid="energia-previa"]')?.innerText.includes('20 pts')`), "total manual de 200: primeiro marco em 20 pts");
    await foto("gamificada-ajustar-energia");
    await ev(`document.querySelector('[data-testid="salvar-energia"]')?.click()`);
    await dormir(600);
    confere(await ev(`document.querySelector('[data-testid="regua-da-turma"]')?.innerText.includes('200 pts para 4 alunos (ajustada)')`), "a régua ajustada aparece na tela");
    confere(await ev(`document.querySelector('[data-testid="energia-turma"]')?.innerText.includes('de 200 pontos')`), "a energia mostra o novo total");

    // meta em destaque nos cards
    confere((await contar(ev, '[data-testid="meta-destaque"]')) >= 3, "cada aluno mostra a meta em destaque no card");
    confere(await ev(`[...document.querySelectorAll('[data-testid="meta-destaque"]')].every((e) => /\\/ 150 kcal/.test(e.innerText))`), "o alvo (150 kcal) aparece ao lado do número medido");
    confere(await ev(`!!document.querySelector('[data-testid="placar-metas"]')`), "placar de metas da turma na tela");
    await foto("gamificada-ao-vivo");

    // telão com a meta
    await clicarTexto("Telão");
    await dormir(1500);
    confere(await ev(`!!document.querySelector('[data-testid="telao"] [data-testid="placar-metas"]')`), "telão mostra o placar de metas");
    confere((await contar(ev, '[data-testid="telao"] [data-testid="meta-destaque"]')) >= 3, "telão mostra a meta em cada aluno");
    const vazio = await ev(`(() => { const g = document.querySelector('[data-testid="grade-telao"]'); const c = g.firstElementChild.getBoundingClientRect(); return { alt: Math.round(c.height), tela: innerHeight }; })()`);
    confere(vazio.alt > vazio.tela * 0.35, `telão: cartão ocupa boa parte da altura (${vazio.alt}px de ${vazio.tela}px)`);
    confere(await ev(`Number(document.querySelector('[data-testid="telao"] [data-testid="calorias-total-valor"]')?.innerText) > 0`), "telão mostra as calorias da turma somadas");
    await foto("gamificada-telao");
    await ev(`document.querySelector('[data-testid="telao"] button[aria-label]')?.click()`);
    await dormir(400);
    if (await ev(`!!document.querySelector('[data-testid="telao"]')`)) await ev(`[...document.querySelectorAll('[data-testid="telao"] button')].pop()?.click()`);
    await dormir(500);

    // fim da aula: resumo completo
    await clicarTexto("Finalizar e salvar a aula completa", { ultimo: true });
    await dormir(600);
    await clicarTexto("Sim, finalizar e salvar tudo");
    await dormir(1500);
    confere(await temTexto("Aula finalizada"), "resultado da aula");
    await esperarTexto("foi o destaque da aula", 15000);
    await dormir(1500);
    for (const [id, nome] of [["resumo-aula", "resumo da aula"], ["resumo-zonas-turma", "tempo da turma em cada zona"], ["resumo-energia", "energia da turma"], ["resumo-metas-turma", "metas batidas da turma"], ["destaques-da-aula", "destaques da aula"]]) {
      confere(await ev(`!!document.querySelector('[data-testid="${id}"]')`), `resultado traz: ${nome}`);
    }
    confere(await ev(`document.querySelector('[data-testid="resumo-energia"]')?.innerText.includes('de 200 pontos')`), "o resultado usa a régua ajustada pelo personal");
    confere(await temTexto("pontos de esforço") && (await temTexto("bpm médio da turma")) && (await temTexto("maior pico de bpm")), "novas métricas: esforço, bpm médio e pico");
    confere(await temTexto("em zona intensa"), "novas métricas: tempo em zona intensa");
    await ev(`document.querySelector('[data-testid="resumo-aula"]')?.scrollIntoView()`);
    await dormir(300);
    await foto("gamificada-resultado");
  }, { largura: 1280, altura: 800 });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log(falhas ? `\n${falhas} verificação(ões) falharam` : "\nTudo certo");
process.exit(falhas ? 1 : 0);
