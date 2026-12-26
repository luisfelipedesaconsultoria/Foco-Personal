// Gráficos que explicam o que mostram (rótulos dentro, toque mostra o dado), desempenho da corrida na Evolução (aluno e personal),
// popup do Periodizar (treinos ou corrida), histórico do cardio recolhido e a escolha do formato no cadastro feito pelo personal.
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-graficos-corrida.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);
const existe = (id) => `!!document.querySelector('[data-testid="${id}"]')`;
const leitura = (raiz) => `document.querySelector('${raiz} [data-testid="grafico-leitura"]')?.innerText || ""`;
// Toca no meio de uma faixa do gráfico (fração 0..1 da largura) e devolve a leitura que apareceu.
const tocar = (raiz, fracao) => `(() => {
  const el = document.querySelector('${raiz}');
  const r = el.getBoundingClientRect();
  el.dispatchEvent(new PointerEvent('pointerdown', { clientX: r.left + r.width * ${fracao}, clientY: r.top + r.height / 2, pointerType: 'touch', bubbles: true }));
})()`;

console.log("Aluno: desempenho da corrida na Evolução, com gráficos interativos");
{
  const { erros } = await sessao(`${base}?demo=aluno&ir=${encodeURIComponent("/aluno/avaliacao?aba=corrida")}&tema=escuro`, async ({ ev, esperarTexto, foto }) => {
    await esperarTexto("Km por semana", 12000);
    await dormir(800);
    confere(await ev(existe("desempenho-corrida")), "a aba Corrida mostra o desempenho");
    confere((await ev(`document.querySelectorAll('[data-testid="desempenho-resumo"] > div').length`)) === 3, "resumo em três números (km, corridas, ritmo médio)");
    confere(await ev(existe("grafico-legenda")), "o gráfico de km traz a legenda dentro dele (corrido e previsto)");
    const antes = await ev(leitura('[data-testid="grafico-barras"]'));
    confere(/Semana de/.test(antes), `a leitura nomeia a semana (${antes.replace(/\n/g, " | ")})`);
    await ev(tocar('[data-testid="grafico-barras"]', 0.3));
    await dormir(200);
    const depois = await ev(leitura('[data-testid="grafico-barras"]'));
    confere(depois && depois !== antes && /Corrido/.test(depois), `tocar numa coluna troca a leitura (${depois.replace(/\n/g, " | ")})`);
    confere(await ev(existe("grafico-linha")), "ritmo ao longo das corridas em linha");
    const l0 = await ev(leitura('[data-testid="grafico-linha"]'));
    await ev(tocar('[data-testid="grafico-linha"] svg', 0.2));
    await dormir(200);
    const l1 = await ev(leitura('[data-testid="grafico-linha"]'));
    confere(l1 && l1 !== l0 && /Ritmo/.test(l1) && /\/km/.test(l1), `tocar na linha mostra data, ritmo e variação (${l1.replace(/\n/g, " | ")})`);
    confere(await ev(existe("desempenho-plano")) && (await ev(existe("desempenho-marcas"))), "plano cumprido e melhores marcas aparecem");
    confere(await ev(existe("zonas-corrida")), "as zonas de corrida fecham a tela");
    confere(await ev(`document.documentElement.scrollWidth <= window.innerWidth + 1`), "sem rolagem horizontal");
    await foto("desempenho-aluno");
  });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Aluno: Evolução, rotina do check-in com leitura por toque");
{
  const { erros } = await sessao(`${base}?demo=aluno&ir=/aluno/avaliacao&tema=escuro`, async ({ ev, esperarTexto, foto }) => {
    await esperarTexto("Rotina", 12000);
    await dormir(800);
    const antes = await ev(leitura('[data-testid="grafico-barras"]'));
    confere(/Energia/.test(antes) && /Sono/.test(antes) && /Humor/.test(antes), `a leitura traz energia, sono e humor (${antes.replace(/\n/g, " | ")})`);
    await ev(tocar('[data-testid="grafico-barras"]', 0.07));
    await dormir(200);
    const depois = await ev(leitura('[data-testid="grafico-barras"]'));
    confere(depois !== antes, "tocar noutro dia troca a leitura");
    await foto("inicio-rotina");
  });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Personal: Montar treino abre a folha com a periodização de treinos e de corrida");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/alunos/demo-1?aba=treino")}&tema=escuro`, async ({ ev, esperarTexto, foto }) => {
    await esperarTexto("Montar outro treino", 12000);
    await ev(`document.querySelector('[data-testid="montar-treino"]').click()`);
    await dormir(500);
    confere(await ev(existe("montar-opcoes")), "Montar treino abre a folha de opções");
    confere((await ev(existe("periodizar-treinos"))) && (await ev(existe("periodizar-corrida"))), "com as duas periodizações: por filtros de treino e plano de corrida");
    await foto("periodizar-popup");
    await ev(`document.querySelector('[data-testid="periodizar-corrida"]').click()`);
    await dormir(800);
    confere(/\/treinador\/alunos\/demo-1\/gerar-corrida$/.test(await ev(`location.pathname`)), "corrida leva ao gerador de plano de corrida");
  });
  confere(!erros.some(ruido), "sem erros de console");
}
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/alunos/demo-1?aba=treino")}&tema=escuro`, async ({ ev, esperarTexto }) => {
    await esperarTexto("Montar outro treino", 12000);
    await ev(`document.querySelector('[data-testid="montar-treino"]').click()`);
    await dormir(400);
    await ev(`document.querySelector('[data-testid="periodizar-treinos"]').click()`);
    await dormir(800);
    confere(/\/treinador\/alunos\/demo-1\/gerar-plano$/.test(await ev(`location.pathname`)), "treinos leva ao assistente de periodização");
  });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Personal: Montar treino pela Ação abre a mesma folha na ficha do aluno");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador&tema=escuro`, async ({ ev, esperarTexto }) => {
    await esperarTexto("Ver fila", 12000);
    await dormir(600);
    await ev(`document.querySelector('button.btn-mais').click()`);
    await dormir(900);
    // Com "Todos", o verbo pergunta para quem.
    await ev(`[...document.querySelectorAll('[data-testid="acao-para-quem"] button')].find((b) => b.innerText.trim() === 'Todos').click()`);
    await dormir(300);
    await ev(`document.querySelector('[data-testid="acao-treino"]').click()`);
    await dormir(500);
    await ev(`document.querySelector('[data-testid="escolher-aluno"] button').click()`);
    await dormir(700);
    confere(await ev(existe("montar-opcoes")), "escolher o aluno abre a ficha já com a folha Montar treino");
  });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Personal: desempenho da corrida na ficha e histórico do cardio recolhido");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/alunos/demo-1?aba=evolucao")}&tema=escuro`, async ({ ev, esperarTexto, foto }) => {
    await esperarTexto("Desempenho da corrida", 12000);
    await dormir(500);
    confere(!(await ev(existe("desempenho-corrida"))), "fechado por padrão (menos rolagem)");
    await ev(`document.querySelector('[data-testid="desempenho-recolhe"] button').click()`);
    await dormir(900);
    confere(await ev(existe("desempenho-corrida")), "um toque abre o desempenho");
    confere(await ev(existe("grafico-barras")), "com o gráfico de km por semana");
    await foto("desempenho-personal");
  });
  confere(!erros.some(ruido), "sem erros de console");
}
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/alunos/demo-1?aba=cardio")}&tema=escuro`, async ({ ev, esperarTexto, foto }) => {
    await esperarTexto("Últimas sessões", 12000);
    await dormir(500);
    confere(!(await ev(existe("historico-sessoes"))), "o histórico do cardio vem recolhido");
    confere(/sess(ão|ões)/.test(await ev(`document.querySelector('[data-testid="historico-recolhe"]')?.innerText || ""`)), "a linha mostra quantas sessões há");
    await ev(`document.querySelector('[data-testid="historico-recolhe"] button').click()`);
    await dormir(500);
    confere(await ev(existe("historico-sessoes")), "um toque abre a lista");
    await foto("cardio-historico");
  });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Personal: cadastro do aluno escolhe presencial, consultoria de musculação, de corrida ou avulso");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/alunos/novo&tema=escuro`, async ({ ev, esperarTexto, foto }) => {
    await esperarTexto("Como o aluno treina", 12000);
    confere((await ev(`document.querySelectorAll('[data-testid="seletor-formato"] [role=radio]').length`)) === 4, "quatro opções: presencial, consultoria de musculação, de corrida e avulso");
    confere((await ev(`document.querySelector('[data-formato="consultoria_musculacao"]').getAttribute('aria-checked')`)) === "true", "consultoria de musculação vem marcada (o padrão de antes)");
    await ev(`document.querySelector('[data-formato="consultoria_corrida"]').click()`);
    await dormir(200);
    confere((await ev(`document.querySelector('[data-formato="consultoria_corrida"]').getAttribute('aria-checked')`)) === "true", "escolher corrida marca só ela");
    confere((await ev(`document.querySelector('[data-formato="consultoria_musculacao"]').getAttribute('aria-checked')`)) === "false", "e desmarca a outra");
    await foto("novo-aluno-formato");
  });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log(falhas ? `\n${falhas} FALHA(S)` : "\nTudo certo.");
process.exit(falhas ? 1 : 0);
