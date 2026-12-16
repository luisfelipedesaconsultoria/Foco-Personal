// Testes físicos: exercício que não está na biblioteca precisa ser criado lá; a tela leva até o formulário e volta com o
// exercício já marcado (modo demonstração).
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-testes-biblioteca.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);
const preencher = (sel, v) => `(() => { const el = document.querySelector('${sel}'); const d = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value'); d.set.call(el, ${JSON.stringify(v)}); el.dispatchEvent(new Event('input', { bubbles: true })); })()`;

console.log("Personal: criar o exercício na biblioteca e voltar marcado");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/atendimento/demo-1?aba=treino&modo=testes")}&tema=escuro`, async ({ ev, esperarTexto, temTexto, foto }) => {
    await esperarTexto("Quais testes fazer com", 12000);
    await ev(preencher('[data-testid="busca-teste"]', "Teste de remo 500 m"));
    await dormir(400);
    confere(await temTexto("Criar “Teste de remo 500 m” na biblioteca"), "oferece criar o exercício que não existe");
    await ev(`document.querySelector('[data-testid="criar-na-biblioteca"]').click()`);
    await dormir(1500);
    confere(await ev(`location.pathname.startsWith('/treinador/treinos')`), "leva para a biblioteca de exercícios");
    confere(await ev(`document.querySelector('[aria-label="Nome do exercício"]')?.value === 'Teste de remo 500 m'`), "o formulário abre com o nome preenchido");
    await foto("biblioteca-criar-teste");
    const botao = await ev(`(() => { const b = [...document.querySelectorAll('button')].find((x) => /^Salvar exercício/i.test(x.innerText.trim())); if (!b) return null; b.click(); return b.innerText.trim(); })()`);
    console.log("  (botão:", botao, ")");
    await dormir(2000);
    confere(await ev(`location.pathname.startsWith('/treinador/atendimento/') && /modo=testes/.test(location.search)`), "volta para os testes do aluno");
    confere(await ev(`!/criado=/.test(location.search)`), "o parâmetro de retorno é limpo da URL");
    const marcado = await ev(`document.querySelector('[data-testid="comecar-testes"]').innerText`);
    confere(/\(1\)/.test(marcado), "o exercício criado já vem marcado");
    await foto("testes-voltou-marcado");
  }, { altura: 844 });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo");
process.exit(falhas ? 1 : 0);
