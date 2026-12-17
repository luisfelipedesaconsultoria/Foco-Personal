// Cardio extra do aluno (modo demonstração): o menu Cardio é alcançável pelo Início, pelo Treino e pelo botão +, a tela diz que
// o cardio é por conta e conta nos dias seguidos, e o personal liga/desliga a regra no Combinados.
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-cardio-extra.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);
const caminho = (ev) => ev(`location.pathname`);
const interruptor = (ev, rotulo) => ev(`document.querySelector('button[role="switch"][aria-label=${JSON.stringify(rotulo)}]')?.getAttribute('aria-checked')`);

console.log("Aluno (390×844): três portas para o cardio e a tela explica o cardio extra");
{
  const { erros } = await sessao(`${base}?demo=aluno&tema=escuro`, async ({ ev, esperarTexto, temTexto, foto }) => {
    await esperarTexto("Sua semana", 12000);
    await dormir(500);
    confere(await ev(`!!document.querySelector('[data-testid="semana-cardio"]')`), "o bloco de cardio da semana é um botão");
    await ev(`document.querySelector('[data-testid="semana-cardio"]').click()`);
    await dormir(900);
    confere((await caminho(ev)) === "/aluno/cardio", "Início → Cardio");
    confere(await temTexto("Cardio extra com bracelete") && await temTexto("Conectar bracelete"), "a tela oferece o cardio extra com o botão de conectar");
    await foto("cardio-extra-tela");

    await ev(`history.pushState({}, "", "/aluno/treino"); window.dispatchEvent(new PopStateEvent("popstate"))`);
    await dormir(1000);
    confere(await ev(`!!document.querySelector('[data-testid="treino-cardio"]')`), "a tela Treino tem a linha Cardio");
    await ev(`document.querySelector('[data-testid="treino-cardio"]').click()`);
    await dormir(900);
    confere((await caminho(ev)) === "/aluno/cardio", "Treino → Cardio");

    await ev(`history.pushState({}, "", "/aluno"); window.dispatchEvent(new PopStateEvent("popstate"))`);
    await dormir(900);
    await ev(`document.querySelector('button[aria-label="Ações rápidas"]').click()`);
    await dormir(600);
    confere(await temTexto("Cardio e aula"), "o botão + tem Cardio e aula");

    await ev(`history.pushState({}, "", "/aluno/cardio"); window.dispatchEvent(new PopStateEvent("popstate"))`);
    await dormir(900);
    await ev(`document.querySelector('[data-testid="cardio-historico"] > button')?.click()`);
    await dormir(500);
    confere(await temTexto("Cardio extra"), "o histórico marca a sessão feita por conta como Cardio extra");
  }, { altura: 844 });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Personal (390×844): liga ou desliga o cardio extra no Combinados");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/combinados")}&tema=claro`, async ({ ev, esperarTexto, temTexto, foto }) => {
    confere(await esperarTexto("Cardio extra do aluno", 12000), "a opção aparece em Cardio e aula ao vivo");
    confere((await interruptor(ev, "Cardio extra do aluno")) === "true", "vem ligada: o aluno pode treinar cardio por conta");
    await ev(`document.querySelector('button[role="switch"][aria-label="Cardio extra do aluno"]').click()`);
    await dormir(700);
    confere((await interruptor(ev, "Cardio extra do aluno")) === "false" && await temTexto("só treina cardio na aula ou dentro do treino"), "o personal desliga e a tela avisa o efeito");
    await foto("cardio-extra-combinados");
  }, { altura: 844 });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Personal: o aviso do cardio extra aparece em Avisos e automações");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/automacoes")}&tema=claro`, async ({ esperarTexto }) => {
    confere(await esperarTexto("Aluno fez cardio por conta", 12000), "o aviso pode ser ligado ou desligado");
  }, { altura: 844 });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo");
process.exit(falhas ? 1 : 0);
