// Tira uma foto de cada tela principal (modo demonstração) para conferir o visual do sistema todo.
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/galeria-telas.mjs <pasta-de-fotos> [tema=escuro] [papel=todos]
import { sessao, dormir } from "./edge.mjs";

const pasta = process.argv[2];
const tema = process.argv[3] || "escuro";
const so = process.argv[4];
const planos = {
  aluno: ["/aluno", "/aluno/treino", "/aluno/avaliacao", "/aluno/perfil", "/aluno/pagamentos", "/aluno/checkin", "/aluno/avisos", "/aluno/cardio"],
  treinador: ["/treinador", "/treinador?fila=1", "/treinador/alunos", "/treinador/negocio", "/treinador/treinos", "/treinador/financeiro", "/treinador/agenda", "/treinador/comunicar", "/treinador/perfil", "/treinador/automacoes", "/treinador/combinados"],
  admin: ["/admin", "/admin/treinadores"],
};
for (const [papel, rotas] of Object.entries(planos)) {
  if (so && so !== papel) continue;
  await sessao(`http://localhost:5199/?demo=${papel}&tema=${tema}`, async ({ ev, foto }) => {
    await dormir(2500);
    for (const r of rotas) {
      await ev(`history.pushState({}, "", ${JSON.stringify(r)}); window.dispatchEvent(new PopStateEvent("popstate"))`);
      await dormir(2200);
      await foto(`${papel}-${tema}-${r.replace(/\W+/g, "_").replace(/^_|_$/g, "") || "inicio"}`);
    }
  }, { largura: 390, altura: 844, pastaFotos: pasta });
}
console.log("ok");
