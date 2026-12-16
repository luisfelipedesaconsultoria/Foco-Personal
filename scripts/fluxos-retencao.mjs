// Retenção (Mais > Seus alunos > Retenção) e os dois avisos de cuidado novos (resumo do mês e hora de reaplicar os testes),
// no modo demonstração. Uso: com `VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort` rodando:
//   node scripts/fluxos-retencao.mjs <pasta-de-fotos>
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => { console.log(`  ${ok ? "ok " : "FALHOU"} ${msg}`); if (!ok) falhas += 1; };
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);

console.log("Personal: retenção e avisos de cuidado novos");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/retencao&tema=escuro`, async ({ ev, esperarTexto, temTexto, clicarTexto, foto }) => {
    confere(await esperarTexto("treinaram nos últimos 6 dias", 12000), "a tela de Retenção abre com o percentual");
    const pct = await ev(`document.querySelector('[data-testid="retencao-pct"]')?.innerText`);
    confere(/^\d+%$/.test(String(pct).trim()), `percentual válido (${pct})`);
    confere((await temTexto("Em dia")) && (await temTexto("Esfriando")) && (await temTexto("Em risco")) && (await temTexto("Ainda não treinou")), "mostra as quatro situações");
    confere(await ev(`!!document.querySelector('[role="img"][aria-label^="Alunos por situação"]')`), "a barra tem descrição para leitor de tela");
    confere(!(await ev(`/\\bNaN\\b/.test(document.body.innerText)`)), "sem NaN na tela");
    await foto("retencao");
    await clicarTexto("Ver quem chamar e a mensagem pronta");
    await dormir(900);
    confere((await ev(`location.pathname`)) === "/treinador/atencao", "leva para Atenção, onde está a mensagem pronta");
    await esperarTexto("Cuidar dos alunos", 8000);
    confere((await temTexto("Resumo do mês")) && (await temTexto("9 treinos em novembro")), "Atenção mostra o resumo do mês para aprovar");
    confere((await temTexto("Hora de reaplicar os testes")) && (await temTexto("Último teste há 9 semanas")), "Atenção mostra a hora de reaplicar os testes");
    await foto("retencao-atencao");
  });
  if (erros.some(ruido)) console.log(erros.filter(ruido).slice(0, 4));
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Personal: Retenção aparece em Mais e as regras novas aparecem em Regras e combinados");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/mais&tema=escuro`, async ({ ev, esperarTexto, temTexto, clicarTexto }) => {
    await esperarTexto("Seus alunos", 12000);
    await clicarTexto("Seus alunos");
    await dormir(500);
    confere(await temTexto("Retenção"), "Mais > Seus alunos tem Retenção");
    await ev(`history.pushState({}, "", "/treinador/combinados"); window.dispatchEvent(new PopStateEvent("popstate"))`);
    await dormir(1200);
    await clicarTexto("Avisos de cuidado");
    await dormir(500);
    confere((await temTexto("Resumo do mês")) && (await temTexto("Hora de reaplicar os testes")), "o personal pode ligar ou desligar os dois avisos novos");
  });
  if (erros.some(ruido)) console.log(erros.filter(ruido).slice(0, 4));
  confere(!erros.some(ruido), "sem erros de console");
}

console.log(falhas ? `${falhas} falha(s)` : "Tudo certo");
process.exit(falhas ? 1 : 0);
