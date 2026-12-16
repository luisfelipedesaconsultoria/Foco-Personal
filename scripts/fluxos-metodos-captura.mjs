// A tela da série se adapta ao método prescrito: drop set pede a carga e as repetições de cada drop; o aluno não vê a "base científica" (modo demonstração).
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-metodos-captura.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);

console.log("Aluno: registro do drop set na tela da série");
const { erros } = await sessao(`${base}?demo=aluno&ir=/aluno/treino&tema=escuro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
  await esperarTexto("Começar sessão", 12000);
  await clicarTexto((await temTexto("Continuar sessão")) ? "Continuar sessão" : "Começar sessão");
  await dormir(1500);
  confere(await temTexto("Drop set"), "o exercício de drop set abre");
  confere(!(await ev(`!!document.querySelector('[data-testid="captura-metodo"]')`)), "na 1ª série não pede registro de drop (o drop vale na última)");

  // Explicação: só o que fazer e o que anotar; nada de base científica para o aluno.
  await ev(`document.querySelector('[aria-label^="Método Drop set"]').click()`);
  await dormir(500);
  confere((await temTexto("Como fazer")) && (await temTexto("O que anotar na tela")), "a explicação diz o que anotar na tela");
  confere(!(await temTexto("O que a pesquisa diz")), "o aluno não vê a base científica");
  await clicarTexto("Entendi, voltar ao treino");
  await dormir(300);

  for (let i = 0; i < 2; i += 1) {
    await clicarTexto("Série feita");
    await dormir(700);
    await clicarTexto("Pular descanso");
    await dormir(500);
  }
  confere(await ev(`document.querySelector('[data-testid="captura-metodo"]')?.dataset.metodo === 'dropset'`), "na última série a tela pede o registro do drop");
  confere((await temTexto("Drop 1")) && (await ev(`document.querySelectorAll('[data-testid="captura-linha"]').length === 1`)), "o drop 1 vem pronto e o drop 2 fica fechado");
  const antes = await ev(`document.querySelector('[data-testid="captura-linha"]').innerText.replace(/\\s+/g, ' ')`);
  console.log(`  (drop 1 sugerido: ${antes})`);
  confere(/18/.test(antes) && /8/.test(antes), "carga do drop sugerida: 75% da carga da série principal (24 kg dá 18 kg)");

  await ev(`document.querySelector('[aria-label="Aumentar Drop 1 repetições"]').click()`);
  await dormir(200);
  confere(await ev(`document.querySelector('[data-testid="captura-linha"]').innerText.includes('9')`), "as repetições do drop mudam com o +");
  await ev(`document.querySelector('[data-testid="captura-adicionar"]').click()`);
  await dormir(300);
  confere(await ev(`document.querySelectorAll('[data-testid="captura-linha"]').length === 2`), "o segundo drop abre quando o aluno quer");
  await foto("captura-dropset");

  await clicarTexto("Série feita");
  await dormir(800);
  confere((await temTexto("Como foi")) || (await temTexto("Sensação")) || (await temTexto("Feedback")) || (await temTexto("Pesado")), "ao fechar a última série vem o feedback do exercício");
});
if (erros.some(ruido)) console.log(erros.filter(ruido).slice(0, 4));
confere(!erros.some(ruido), "sem erros de console");
console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo");
process.exit(falhas ? 1 : 0);
