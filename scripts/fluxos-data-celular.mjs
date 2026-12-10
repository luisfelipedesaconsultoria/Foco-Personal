// Campo de data do cartão "Nova cobrança" tem a mesma largura dos outros campos (não vaza para fora no celular).
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-data-celular.mjs
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};

await sessao(`${base}?demo=treinador&ir=/treinador/financeiro&tema=claro`, async ({ ev, esperarTexto }) => {
  confere(await esperarTexto("Financeiro", 12000), "abre o Financeiro");
  await ev(`document.querySelector('button[aria-label="Nova cobrança"]').click()`);
  await dormir(1200);
  const larg = await ev(`(() => {
    const d = document.getElementById("venc");
    if (!d) return null;
    const r = d.getBoundingClientRect();
    const campos = [...d.closest("[role=dialog], .sheet-enter, form, div").parentElement.querySelectorAll("input,select")].filter((x) => x !== d && x.type !== "hidden").map((x) => Math.round(x.getBoundingClientRect().width));
    return { data: Math.round(r.width), direita: Math.round(r.right), tela: window.innerWidth, outros: campos };
  })()`);
  confere(!!larg, "campo de vencimento existe");
  if (larg) {
    console.log("   ", JSON.stringify(larg));
    confere(larg.direita <= larg.tela, "o campo de data não passa da borda da tela");
    confere(larg.outros.length === 0 || Math.abs(larg.data - Math.max(...larg.outros)) <= 2, "mesma largura dos outros campos");
  }
});
console.log(falhas ? `${falhas} falha(s)` : "RESULTADO: tudo ok");
process.exit(falhas ? 1 : 0);
