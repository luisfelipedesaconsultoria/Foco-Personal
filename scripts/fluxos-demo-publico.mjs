// Demonstração pública e erros (A4/A6): a tela de login oferece a demonstração com o aviso de dados fictícios, a escolha sobrevive a
// recarregar a página, sair volta ao login, e o admin vê a lista de erros.
//   1) npx vite --port 5199 --strictPort   (não precisa de variável: a demonstração é pública)
//   2) node scripts/fluxos-demo-publico.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);

for (const tema of ["escuro", "claro"]) {
  console.log(`Login com demonstração (${tema})`);
  const { erros } = await sessao(`${base}?tema=${tema}`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    await esperarTexto("Ver como aluno", 12000);
    confere(await temTexto("dados fictícios"), "aviso de dados fictícios na tela de login");
    confere(await temTexto("Nada que você fizer aqui é salvo"), "aviso de que nada é salvo");
    await foto(`demo-login-${tema}`);
    await clicarTexto("Ver como personal");
    await dormir(1500);
    confere((await ev("location.pathname")).startsWith("/treinador"), "entra na área do treinador");
    await ev("location.reload()");
    await dormir(2500);
    confere((await ev("location.pathname")).startsWith("/treinador"), "recarregar mantém a demonstração");
    confere(!!(await ev("sessionStorage.getItem('foco:demo-papel')")), "o papel fica só na aba (sessionStorage)");
    await ev("localStorage.clear()");
  });
  if (erros.some(ruido)) console.log(erros.filter(ruido).slice(0, 4));
}

console.log("Rota /demo e Reiniciar demonstração");
{
  const { erros: e2 } = await sessao(`${base}demo?tema=escuro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    confere(await esperarTexto("Veja o Foco Personal por dentro", 12000), "/demo abre uma página própria (não volta ao login em silêncio)");
    confere((await temTexto("dados fictícios")) && (await temTexto("Ver como aluno")), "com o aviso e os dois botões");
    await foto("demo-rota");
    await clicarTexto("Ver como aluno");
    await dormir(1500);
    confere((await ev("location.pathname")).startsWith("/aluno"), "o botão entra na demonstração do aluno");
    await ev(`document.querySelector('button[aria-label="Menu da conta"]').click()`);
    await dormir(500);
    confere(await ev(`!!document.querySelector('[data-testid="reiniciar-demo"]')`), "o menu da conta tem Reiniciar demonstração");
    await ev(`document.querySelector('[data-testid="reiniciar-demo"]').click()`);
    await dormir(2500);
    confere((await ev("location.pathname")).startsWith("/aluno"), "reiniciar mantém a pessoa na demonstração");
  });
  if (e2.some(ruido)) console.log(e2.filter(ruido).slice(0, 4));
}

console.log("Admin: erros");
const { erros } = await sessao(`${base}?demo=admin&ir=${encodeURIComponent("/admin/registro")}&tema=escuro`, async ({ clicarTexto, esperarTexto, temTexto, foto }) => {
  await esperarTexto("Registro de ações", 12000);
  await clicarTexto("Erros");
  await dormir(600);
  confere(await temTexto("Cannot read properties of undefined"), "lista o erro do app");
  confere(await temTexto("4 vezes"), "conta as repetições");
  confere(await temTexto("Tarefa automática"), "lista a falha de tarefa automática");
  await foto("admin-erros");
});
if (erros.some(ruido)) console.log(erros.filter(ruido).slice(0, 4));

console.log(falhas ? `\n${falhas} falha(s)` : "\nRESULTADO: tudo ok");
process.exit(falhas ? 1 : 0);
