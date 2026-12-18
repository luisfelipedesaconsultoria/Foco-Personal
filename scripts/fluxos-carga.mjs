// Carga em camadas (modo demonstração): ao trocar de aba o topo e a barra de baixo não podem sumir (só o miolo mostra o carregando),
// e o Início do aluno nunca fica preso no esqueleto.
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-carga.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);

// Vigia, a cada 15 ms, se a barra de baixo e o topo continuam na tela durante a troca de rota.
const vigiar = `window.__sumiu = 0; window.__vig = setInterval(() => { if (!document.querySelector('nav') || !document.querySelector('header')) window.__sumiu += 1; }, 15); true`;
const rota = (r) => `history.pushState({}, '', ${JSON.stringify(r)}); dispatchEvent(new PopStateEvent('popstate')); true`;

for (const papel of ["aluno", "treinador"]) {
  console.log(`${papel}: trocar de aba mantém topo e barra (390×844)`);
  const rotas = papel === "aluno" ? ["/aluno/treino", "/aluno/avaliacao", "/aluno/perfil", "/aluno"] : ["/treinador/alunos", "/treinador/agenda", "/treinador/mais", "/treinador"];
  const { erros } = await sessao(`${base}?demo=${papel}&ir=${rotas.at(-1)}&tema=escuro`, async ({ ev, temTexto }) => {
    await dormir(1500);
    await ev(vigiar);
    for (const r of rotas) {
      await ev(rota(r));
      await dormir(700);
    }
    const sumiu = await ev(`window.__sumiu`);
    confere(sumiu === 0, `o topo e a barra de baixo ficaram na tela em ${rotas.length} trocas (quadros sem eles: ${sumiu})`);
    confere(!(await ev(`!!document.querySelector('[data-testid="esqueleto-inicio"]')`)), "o esqueleto do Início não fica preso");
  }, { altura: 844 });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log(falhas ? `\n${falhas} verificação(ões) falharam.` : "\nTudo certo.");
process.exit(falhas ? 1 : 0);
