// Atendimento presencial: escolher entre iniciar um treino e registrar testes de carga (modo demonstração).
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-testes-carga.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);

console.log("Personal: treino ou testes no atendimento");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/atendimento/demo-1?aba=treino")}&tema=escuro`, async ({ ev, esperarTexto, temTexto, foto }) => {
    confere(await esperarTexto("Iniciar um treino", 12000), "oferece iniciar um treino");
    confere(await temTexto("Registrar testes"), "e registrar testes");
    confere(await temTexto("Treino de hoje") || (await temTexto("ainda não tem treino")), "o treino do dia continua como antes");
    await foto("atendimento-treino");
    await ev(`document.querySelector('[data-testid="modo-testes"]').click()`);
    await dormir(600);
    confere(await temTexto("Quais testes fazer hoje?"), "abre os testes");
    await ev(`document.querySelector('[data-testid="teste-escolher-Agachamento livre"]').click()`);
    await ev(`document.querySelector('[data-testid="teste-escolher-Supino reto com barra"]').click()`);
    await dormir(400);
    const cartoes = await ev(`document.querySelectorAll('[data-testid^="teste-Agachamento"], [data-testid^="teste-Supino"]').length`);
    confere(cartoes === 2, "cada exercício marcado ganha o seu cartão");
    await ev(`(() => {
      const set = (el, v) => { const d = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value'); d.set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); };
      set(document.querySelector('[aria-label="Carga da série 1"]'), '80');
      set(document.querySelector('[aria-label="Repetições da série 1"]'), '8');
    })()`);
    await dormir(300);
    await foto("atendimento-testes");
    confere((await ev(`document.querySelector('[data-testid="salvar-testes"]').disabled`)) === false, "salva com uma série preenchida");
    await ev(`document.querySelector('[data-testid="salvar-testes"]').click()`);
    await dormir(800);
    confere(await temTexto("teste registrado") || (await temTexto("testes registrados")), "confirma o registro");
    await foto("atendimento-testes-salvos");
  });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo");
process.exit(falhas ? 1 : 0);
