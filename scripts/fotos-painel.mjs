// Tira fotos das telas da avaliação executiva em modo demonstração (celular e computador), para conferência a olho.
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fotos-painel.mjs <pasta-das-fotos>
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
const tirar = (rota, nome, opcoes) => sessao(`${base}?demo=${rota.papel}&ir=${rota.ir}&tema=claro`, async ({ ev, foto }) => {
  await dormir(2500);
  await foto(nome);
  return [await ev(`document.body.innerText.includes("Algo deu errado") ? "ERRO" : "ok"`)];
}, opcoes);

const tudo = [
  [{ papel: "aluno", ir: "/aluno" }, "aluno-inicio", {}],
  [{ papel: "aluno", ir: "/aluno/avaliacao" }, "aluno-evolucao", {}],
  [{ papel: "aluno", ir: "/aluno/perfil" }, "aluno-perfil", { altura: 1500 }],
  [{ papel: "treinador", ir: "/treinador" }, "treinador-inicio-celular", { altura: 1500 }],
  [{ papel: "treinador", ir: "/treinador/alunos" }, "treinador-alunos-celular", {}],
  [{ papel: "treinador", ir: "/treinador/financeiro" }, "treinador-financeiro", {}],
  [{ papel: "treinador", ir: "/treinador/perfil" }, "treinador-perfil", { altura: 1700 }],
  [{ papel: "treinador", ir: "/treinador" }, "treinador-inicio-computador", { largura: 1280, altura: 900 }],
  [{ papel: "treinador", ir: "/treinador/alunos" }, "treinador-alunos-computador", { largura: 1280, altura: 900 }],
  [{ papel: "admin", ir: "/admin" }, "admin-inicio", {}],
  [{ papel: "aluno", ir: "/privacidade" }, "privacidade", { altura: 1400 }],
];
for (const [rota, nome, opcoes] of tudo) {
  const { saida } = await tirar(rota, nome, opcoes);
  console.log(nome, saida.join(","));
}
process.exit(0);
