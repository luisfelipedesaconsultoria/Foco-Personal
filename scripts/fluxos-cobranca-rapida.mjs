// Cobrar em um toque, com Desfazer (modo demonstração, personal): o Financeiro lista quem falta cobrar neste mês; um toque cobra
// com o valor e o vencimento combinados e o aviso oferece Desfazer.
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-cobranca-rapida.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);

for (const tema of ["escuro", "claro"]) {
  console.log(`Personal: cobrar em um toque (tema ${tema})`);
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/financeiro&tema=${tema}`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    confere(await esperarTexto("Pendências", 12000), "Financeiro abre");
    confere(await temTexto("Falta cobrar este mês"), "a lista de quem falta cobrar aparece");
    confere(!(await ev(`!!document.querySelector('[data-testid="cobrar-ja-demo-4"]')`)), "a lista começa recolhida (o Financeiro continua curto)");
    await clicarTexto("Falta cobrar este mês");
    await dormir(400);
    const botao = await ev(`(() => { const b = document.querySelector('[data-testid="cobrar-ja-demo-4"]'); if (!b) return null; const r = b.getBoundingClientRect(); return { texto: b.innerText.replace(/\\s/g, ' '), alt: Math.round(r.height), nome: b.getAttribute('aria-label') }; })()`);
    confere(!!botao, "o aluno aparece com o botão de cobrar");
    if (botao) {
      confere(/Cobrar R\$ 160,00/.test(botao.texto), `o botão mostra o valor combinado (${botao.texto})`);
      confere(botao.alt >= 44, `alvo de toque de ${botao.alt}px`);
      confere(/Paulo Rocha/.test(botao.nome || ""), "o botão tem nome para leitor de tela");
    }
    await foto(`cobranca-lista-${tema}`);
    await ev(`document.querySelector('[data-testid="cobrar-ja-demo-4"]').click()`);
    await dormir(700);
    confere(await temTexto("cobrados de Paulo"), "o aviso confirma quem foi cobrado e quanto");
    confere(await temTexto("Desfazer"), "o aviso oferece Desfazer");
    confere(!(await ev(`!!document.querySelector('[data-testid="cobrar-ja-demo-4"]')`)), "quem foi cobrado sai da lista na hora");
    await foto(`cobranca-desfazer-${tema}`);
    await clicarTexto("Desfazer");
    await dormir(700);
    confere(await temTexto("Cobrança desfeita"), "desfazer avisa que a cobrança foi desfeita");
    await ev(`[...document.querySelectorAll('button')].find((b) => b.innerText.includes('Falta cobrar este mês'))?.getAttribute('aria-expanded') === 'true' || [...document.querySelectorAll('button')].find((b) => b.innerText.includes('Falta cobrar este mês'))?.click()`);
    await dormir(300);
    confere(await ev(`!!document.querySelector('[data-testid="cobrar-ja-demo-4"]')`), "depois de desfazer, o aluno volta para a lista");
    const lateral = await ev(`document.documentElement.scrollWidth > document.documentElement.clientWidth + 1`);
    confere(!lateral, "sem rolagem lateral");
  });
  confere(!erros.some(ruido), "sem erros de console");
  if (erros.some(ruido)) console.log(erros.filter(ruido).slice(0, 4));
}

console.log(falhas ? `\n${falhas} verificação(ões) falharam.` : "\nTudo certo.");
process.exit(falhas ? 1 : 0);
