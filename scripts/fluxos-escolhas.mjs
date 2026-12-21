// Escolhas do personal com o sistema sugerindo (modo demonstração): na corrida, cada filtro mostra o sugerido e aceita qualquer opção (como o aluno começa,
// maior longão, volume de pico); na periodização, o treino é montado do zero e muda com um toque (divisão, volume, tempo).
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-escolhas.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);
const clicar = (id) => `document.querySelector('[data-testid="${id}"]').click()`;
const existe = (id) => `!!document.querySelector('[data-testid="${id}"]')`;
const texto = (id) => `document.querySelector('[data-testid="${id}"]')?.innerText || ''`;

console.log("Corrida: o sistema sugere em cada filtro e o personal escolhe qualquer opção");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/alunos/demo-1/gerar-corrida")}&tema=claro`, async ({ ev, esperarTexto, foto }) => {
    confere(await esperarTexto("Montar plano", 12000), "abre o assistente");
    await dormir(700);
    const sugeridos = await ev(`document.querySelectorAll('[data-testid="sugerido"]').length`);
    confere(sugeridos >= 4, `há linhas de sugerido nos filtros (${sugeridos})`);
    confere((await ev(texto("sugestao-motivos"))).length > 0, "o painel O que o sistema vê neste aluno existe");
    confere(await ev(existe("entrada-zero")) && (await ev(existe("entrada-retorno"))), "como o aluno começa: já corre, do zero e volta de lesão");
    await ev(clicar("entrada-zero"));
    await dormir(300);
    confere(await ev(existe("etapa-caminhada")), "do zero: aparece a etapa da corrida e caminhada");
    await ev(clicar("entrada-retorno"));
    await dormir(300);
    confere(await ev(existe("etapa-caminhada")), "volta de lesão: também escolhe a etapa");
    await ev(clicar("entrada-auto"));
    await ev(clicar("prova-10k"));
    await ev(clicar("nivel-iniciante"));
    await ev(`document.querySelector('[data-testid="corrida-opcoes"] button').click()`);
    await dormir(400);
    confere(await ev(existe("longao-km")) && (await ev(existe("pico-km"))), "Mais opções tem o maior longão e o volume de pico");
    await ev(clicar("ambicao-ousado"));
    await ev(clicar("montar-corrida"));
    await dormir(900);
    confere(await ev(existe("previa-corrida")), "monta a prévia com as escolhas");
    await ev(`document.querySelector('[data-testid="previa-treinos"] button').click()`);
    await dormir(400);
    confere((await ev(`document.querySelectorAll('[data-testid="previa-treinos"] [data-testid="bloco-corrida"]').length`)) >= 3, "a prévia mostra os blocos dos treinos (aquecimento, principal e volta)");
    confere(await ev(`[...document.querySelectorAll('[data-testid="previa-treinos"] [data-testid="bloco-corrida"] span')].some((s) => /^Z[1-5]$/.test(s.innerText))`), "cada bloco traz a zona colorida Z1 a Z5");
    await ev(`document.querySelector('[data-testid="previa-corrida"]').scrollIntoView({ block: "start" })`);
    await dormir(300);
    await foto("escolhas-corrida");
    const lateral = await ev(`document.documentElement.scrollWidth > innerWidth + 1`);
    confere(!lateral, "sem rolagem lateral");
  }, { altura: 844 });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Periodização: o treino é montado do zero e muda com um toque");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/alunos/demo-1/gerar-plano")}&tema=claro`, async ({ ev, esperarTexto, foto }) => {
    confere(await esperarTexto("Automática", 12000), "abre a periodização");
    await ev(`[...document.querySelectorAll('button[role=radio]')].find((b) => /Montar de forma autom/.test(b.getAttribute('aria-label') || ''))?.click()`);
    await dormir(500);
    await ev(`[...document.querySelectorAll('button')].find((b) => b.innerText.trim() === 'Ver a sugestão')?.click()`);
    await dormir(1500);
    confere(await ev(existe("montado-zero")), "a sugestão traz o treino montado do zero");
    confere(await ev(`document.querySelector('[data-testid="treino-montado"]').getAttribute('aria-checked') === 'true'`), "ele já vem escolhido");
    const antes = await ev(texto("treino-montado"));
    await ev(`document.querySelector('[data-testid="montado-ajustes"] button').click()`);
    await dormir(400);
    await ev(clicar("montado-volume-mais"));
    await dormir(900);
    const depois = await ev(texto("treino-montado"));
    confere(antes !== depois, "volume mais refaz o treino (as séries mudam)");
    await ev(clicar("montado-minutos-45"));
    await dormir(900);
    confere(/45 min/.test(await ev(texto("montado-ajustes"))), "o tempo por treino aparece no resumo");
    await ev(clicar("montado-variar"));
    await dormir(900);
    await ev(`document.querySelector('[data-testid="montado-estrutura"] button').click()`);
    await dormir(300);
    confere((await ev(`document.querySelectorAll('[data-testid="montado-exercicios"] li').length`)) >= 4, "a lista mostra os exercícios do treino montado");
    confere(!(await ev(existe("bloco-aquecimento"))) && !(await ev(existe("montado-copiar"))), "o menu Treinos não ganha blocos nem zonas (isso é só da corrida)");
    await ev(`document.querySelector('[data-testid="montado-porque"] button').click()`);
    await dormir(300);
    confere((await ev(texto("montado-porque"))).includes("Schoenfeld"), "Por que montei assim traz a base científica");
    await ev(`document.querySelector('[data-testid="montado-zero"]').scrollIntoView({ block: "start" })`);
    await dormir(300);
    await foto("escolhas-treino");
    const lateral = await ev(`document.documentElement.scrollWidth > innerWidth + 1`);
    confere(!lateral, "sem rolagem lateral");
  }, { altura: 844 });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log(falhas ? `\n${falhas} verificação(ões) falharam.` : "\nTudo certo.");
process.exit(falhas ? 1 : 0);
