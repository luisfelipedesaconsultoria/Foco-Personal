// Métodos avançados na periodização: o personal escolhe se entram, o app sugere pelo perfil e explica cada um (modo demonstração).
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-metodos.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);

console.log("Personal: métodos avançados ao montar a periodização");
const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/alunos/demo-1/gerar-plano&tema=escuro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
  await esperarTexto("Automática", 12000);
  await clicarTexto("Automática");
  await dormir(600);
  await ev(`document.querySelector('[data-testid="ajustes-avancados"] button')?.click()`);
  await dormir(500);
  confere(await ev(`!!document.querySelector('[data-secao="metodos"]')`), "a seção Métodos avançados está no assistente");
  await clicarTexto("Métodos avançados");
  await dormir(600);
  confere(await ev(`!!document.querySelector('[data-testid="metodos-sugestao"]')`), "o app sugere pelo perfil do aluno");
  confere(await temTexto("Incluir métodos avançados"), "o personal pode ligar ou desligar");
  const ligado = await ev(`document.querySelector('button[role="switch"][aria-label="Incluir métodos avançados"]').getAttribute('aria-checked')`);
  console.log(`  (sugestão para o aluno de demonstração: ${ligado === "true" ? "incluir" : "não incluir"})`);
  if (ligado !== "true") {
    await ev(`document.querySelector('button[role="switch"][aria-label="Incluir métodos avançados"]').click()`);
    await dormir(300);
  }
  confere(await ev(`!!document.querySelector('[data-testid="metodo-dropset"]')`), "aparecem os métodos para escolher");
  await ev(`[...document.querySelectorAll('[data-testid="metodos-avancados"] button[aria-expanded]')][0].click()`);
  await dormir(300);
  confere(await temTexto("Base científica") && (await temTexto("Quando usar")), "cada método traz a explicação e a base científica");
  await foto("metodos-avancados");
  await ev(`document.querySelector('button[role="switch"][aria-label="Incluir métodos avançados"]').click()`);
  await dormir(300);
  confere(await ev(`document.querySelector('[data-secao="metodos"]').innerText.includes('Sem métodos avançados')`), "desligado, o resumo diz que não há métodos");
});
if (erros.some(ruido)) console.log(erros.filter(ruido).slice(0, 4));
confere(!erros.some(ruido), "sem erros de console");
console.log(falhas ? `${falhas} falha(s)` : "Tudo certo");
process.exit(falhas ? 1 : 0);
