// Guia de aplicação dos testes (padrão Preparar · Aplicar · Registrar) e relógio do teste (modo demonstração).
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-testes-guia.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);
const clicar = (id) => `document.querySelector('[data-testid="${id}"]').click()`;

console.log("Personal: guia e relógio do teste");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/atendimento/demo-1?aba=treino&modo=testes")}&tema=escuro`, async ({ ev, esperarTexto, temTexto, foto }) => {
    await esperarTexto("Quais testes fazer com", 12000);
    await ev(clicar("aba-teste-resistencia"));
    await dormir(300);
    await ev(clicar("teste-escolher-Prancha abdominal (segundos)"));
    await ev(clicar("teste-escolher-Burpee"));
    await dormir(300);
    await ev(clicar("comecar-testes"));
    await dormir(1500);

    confere(await temTexto("PRANCHA ABDOMINAL") || await temTexto("Prancha abdominal"), "começa pela prancha");
    confere(await ev(`!!document.querySelector('[data-testid="abrir-relogio"]')`), "teste com tempo mostra o botão do relógio");
    await ev(`(document.querySelector('[data-testid="como-aplicar"]') || document.querySelector('[data-testid="abrir-guia"]')).click()`);
    await dormir(400);
    confere(await ev(`!!document.querySelector('[data-testid="guia-preparar"]')`), "o guia abre em Preparar");
    confere((await temTexto("Para que serve")) && (await temTexto("Material")), "Preparar traz para que serve e material");
    await foto("guia-preparar");
    await ev(clicar("guia-aba-aplicar"));
    await dormir(300);
    confere(await ev(`!!document.querySelector('[data-testid="relogio-teste"]')`), "Aplicar traz o cronômetro");
    await ev(clicar("guia-passo-0"));
    await dormir(200);
    confere(await ev(`document.querySelector('[data-testid="guia-passo-0"]').getAttribute('aria-pressed') === 'true'`), "o passo é marcado ao toque");
    await ev(clicar("relogio-iniciar"));
    await dormir(1700);
    await ev(clicar("relogio-parar"));
    await dormir(300);
    await foto("guia-aplicar-cronometro");
    confere(await ev(`!!document.querySelector('[data-testid="relogio-usar"]')`), "depois de parar, oferece usar o tempo como resultado");
    await ev(clicar("relogio-usar"));
    await dormir(500);
    const valor = await ev(`document.querySelector('[data-testid="entrada-valor"]').value`);
    confere(/^1,[5-9]/.test(valor) || /^2/.test(valor), `o tempo do cronômetro preenche o resultado (${valor} s)`);
    confere(await ev(`!document.querySelector('[data-testid="guia-teste"]')`), "o guia fecha depois de usar o tempo");

    await ev(clicar("proximo-teste"));
    await dormir(700);
    await ev(clicar("abrir-relogio"));
    await dormir(400);
    confere(await ev(`document.querySelector('[data-testid="relogio-valor"]').innerText.trim().startsWith('01:00')`), "o burpee mostra a contagem regressiva de 1 minuto");
    await ev(clicar("relogio-iniciar"));
    await dormir(1200);
    await ev(`document.querySelector('[data-testid="guia-aba-registrar"]').click()`);
    await dormir(300);
    confere(await temTexto("O que lançar") && await temTexto("Pare se"), "Registrar traz o que lançar e quando parar");
    await ev(`[...document.querySelectorAll('[data-testid="guia-registrar"] button')].find((b) => /Voltar ao teste/.test(b.innerText)).click()`);
    await dormir(400);
    confere(await ev(`!!document.querySelector('[data-testid="relogio-mini"]')`), "com o guia fechado, o relógio segue rodando no topo");
    await foto("relogio-no-topo");
    confere(await ev(`(() => { const r = document.querySelector('[data-tela-teste]'); return r.scrollHeight <= r.clientHeight + 1; })()`), "a tela de testes continua sem rolar");
  }, { altura: 844 });
  confere(!erros.some(ruido), "sem erros de console");
}
console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo");
process.exit(falhas ? 1 : 0);
