// Periodização: modalidade, mobilidade/alongamento/cardio e nomes do programa e dos treinos (modo demonstração).
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-periodizacao-personalizar.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);
const escrever = (ev, rotulo, valor) =>
  ev(`(() => { const t = [...document.querySelectorAll('input')].find((i) => i.closest('label') && i.closest('label').innerText.toLowerCase().includes(${JSON.stringify(rotulo.toLowerCase())})); if (!t) return false; Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(t, ${JSON.stringify(valor)}); t.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);

console.log("Personal: personalizar a periodização");
const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/alunos/demo-1/gerar-plano&tema=escuro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
  await esperarTexto("Automática", 12000);
  await clicarTexto("Automática");
  await dormir(600);
  await ev(`document.querySelector('[data-testid="ajustes-avancados"] button')?.click()`);
  await dormir(500);

  await clicarTexto("Calistenia");
  await dormir(300);
  confere(await ev(`document.querySelector('[data-secao="modalidade"]').innerText.includes('Calistenia')`), "escolher a modalidade atualiza o resumo da seção");
  confere(await ev(`document.querySelector('[data-secao="perfil"] > button[aria-expanded="true"]') !== null`), "depois da modalidade abre o perfil, em sequência");

  await clicarTexto("Mobilidade, alongamento e cardio");
  await dormir(500);
  await clicarTexto("Usar a sugestão");
  await dormir(300);
  confere(await ev(`document.querySelector('[data-secao="complementos"]').innerText.includes('Mobilidade antes')`), "usar a sugestão preenche mobilidade, alongamento e cardio");
  await clicarTexto("Depois");
  await dormir(300);
  // Escolher um valor leva à próxima seção; para mexer em outro complemento a seção é aberta de novo.
  await clicarTexto("Mobilidade, alongamento e cardio");
  await dormir(400);
  confere(await ev(`!!document.querySelector('[aria-label="Minutos de cardio"], [aria-label="Cardio"]')`), "o personal muda onde entra cada complemento");
  await foto("personalizar-complementos");

  await clicarTexto("Ver a sugestão");
  await dormir(1000);
  confere(await temTexto("Personalizar"), "a sugestão tem a área de personalização");
  await clicarTexto("Nome do programa e dos treinos");
  await dormir(400);
  confere((await temTexto("Nome do programa")) && (await temTexto("Treino 1 de")), "campos para renomear o programa e cada treino");
  confere(await escrever(ev, "Nome do programa", "Projeto verão da Rebeca"), "digita o nome do programa");
  await dormir(200);
  confere(await ev(`document.querySelector('[data-secao="nomes"]').innerText.includes('Projeto verão da Rebeca')`) || (await temTexto("Projeto verão da Rebeca")), "o nome novo aparece no resumo");
  await foto("personalizar-nomes");
});
if (erros.some(ruido)) console.log(erros.filter(ruido).slice(0, 4));
confere(!erros.some(ruido), "sem erros de console");
console.log(falhas ? `${falhas} falha(s)` : "Tudo certo");
process.exit(falhas ? 1 : 0);
