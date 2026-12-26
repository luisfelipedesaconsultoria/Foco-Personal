// Teste de fumaça em modo demonstração: abre cada papel (aluno, treinador, admin), passa por
// todo o menu e por telas internas, nos dois temas, e acusa "Algo deu errado" ou erro de console.
//
// Como rodar (precisa do Edge ou Chrome instalado; no Windows o caminho padrão do Edge já está no arquivo):
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/regressao-demo.mjs        (use EDGE_PATH=... para outro navegador)
// Os fluxos de programas, vídeo e foto têm teste próprio: scripts/fluxos-programas.mjs
import { sessao, dormir } from "./edge.mjs";

const roteiroMenu = (rotas) => async ({ ev }) => {
  const out = [];
  const n = await ev(`document.querySelectorAll("nav a").length`);
  for (let i = 0; i < n; i++) {
    await ev(`document.querySelectorAll("nav a")[${i}].click()`);
    await dormir(2500);
    out.push(await ev(`location.pathname + " -> " + (document.body.innerText.includes("Algo deu errado") ? "ERRO" : "ok")`));
  }
  for (const r of rotas) {
    await ev(`history.pushState({}, "", ${JSON.stringify(r)}); window.dispatchEvent(new PopStateEvent("popstate"))`);
    await dormir(2500);
    out.push(await ev(`location.pathname + " -> " + (document.body.innerText.includes("Algo deu errado") ? "ERRO" : "ok")`));
  }
  return out;
};

let falhou = false;
const planos = [
  ["aluno", ["/aluno/treino", "/aluno/avaliacao", "/aluno/checkin", "/aluno/pagamentos", "/aluno/mensagens", "/aluno/perfil", "/sessao", "/privacidade"]],
  ["treinador", ["/treinador?fila=1", "/treinador/negocio", "/treinador/atencao", "/treinador/mais", "/treinador/combinados", "/treinador/ajustes", "/treinador/alunos", "/treinador/alunos?filtro=risco", "/treinador/alunos/novo", "/treinador/comunidade", "/treinador/notificacao", "/treinador/recados", "/treinador/treinos", "/treinador/videos", "/treinador/financeiro", "/treinador/cardio", "/treinador/perfil", "/treinador/alunos/demo-1", "/treinador/alunos/demo-1?aba=combinados", "/treinador/alunos/demo-1?aba=mensagens", "/treinador/alunos/demo-1/relatorio"]],
  ["admin", ["/admin/treinadores", "/admin/faturamento", "/admin/biblioteca", "/admin/configuracoes", "/admin/mais"]],
];
for (const [papel, rotas] of planos.filter(([p]) => !process.env.PAPEL || process.env.PAPEL === p)) {
  for (const tema of ["escuro", "claro"]) {
    const { saida, erros } = await sessao(`http://localhost:5199/?demo=${papel}&tema=${tema}`, roteiroMenu(rotas));
    const ruins = saida.filter((s) => s.includes("ERRO"));
    const errosReais = erros.filter((e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic/i.test(e));
    console.log(`${papel}/${tema}: ${saida.length} telas, ${ruins.length} com erro, ${errosReais.length} erros de console`);
    ruins.forEach((r) => console.log("   TELA COM ERRO:", r));
    errosReais.slice(0, 4).forEach((e) => console.log("   console:", e));
    if (ruins.length || errosReais.length) falhou = true;
  }
}
console.log(falhou ? "RESULTADO: FALHOU" : "RESULTADO: tudo ok");
process.exit(0);
