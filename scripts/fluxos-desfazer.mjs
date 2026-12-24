// Ações destrutivas do editor de treino (modo demonstração): remover exercício oferece Desfazer, e cancelar com alterações pergunta.
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-desfazer.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);

for (const tema of ["escuro", "claro"]) {
  console.log(`Treinador: editor de treino (${tema})`);
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/alunos/demo-1?aba=treino")}&tema=${tema}`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    const remover = (n) => ev(`[...document.querySelectorAll('button')].find((b) => b.getAttribute('aria-label') === ${JSON.stringify("Remover " + n)}).click()`);
    await esperarTexto("Atribuir um modelo de treino", 12000);
    await clicarTexto("Atribuir um modelo de treino");
    await dormir(1500);
    await clicarTexto("Personalizar e atribuir");
    await dormir(1200);

    // Cancelar sem mexer em nada fecha direto.
    await clicarTexto("Cancelar");
    await dormir(700);
    confere(!(await temTexto("Descartar as alterações?")) && !(await temTexto("Atribuir ao aluno")), "cancelar sem alteração fecha sem perguntar");

    await clicarTexto("Personalizar e atribuir");
    await dormir(1200);
    const antes = await ev(`document.querySelectorAll('button[aria-label^="Remover "]').length`);
    const nome = await ev(`[...document.querySelectorAll('button[aria-label^="Remover "]')].map((b) => b.getAttribute('aria-label')).find((l) => l !== 'Remover este treino do programa').replace('Remover ', '')`);
    await remover(nome);
    await dormir(400);
    const depois = await ev(`document.querySelectorAll('button[aria-label^="Remover "]').length`);
    confere(depois === antes - 1, "remover tira o exercício");
    confere(await temTexto("Desfazer"), "o aviso oferece Desfazer");
    await foto(`desfazer-${tema}`);
    await clicarTexto("Desfazer");
    await dormir(400);
    confere((await ev(`document.querySelectorAll('button[aria-label^="Remover "]').length`)) === antes, "Desfazer devolve o exercício");
    confere(await ev(`[...document.querySelectorAll('button')].some((b) => b.getAttribute('aria-label') === ${JSON.stringify("Remover " + nome)})`), "e na mesma lista");

    // Alterado de novo e cancelado: pergunta antes de descartar.
    await remover(nome);
    await dormir(300);
    await clicarTexto("Cancelar");
    await dormir(600);
    confere((await temTexto("Descartar as alterações?")) && (await temTexto("Voltar e continuar editando")), "cancelar com alteração pede confirmação");
    await foto(`descartar-${tema}`);
    await clicarTexto("Voltar e continuar editando");
    await dormir(500);
    confere(await temTexto("Atribuir ao aluno"), "voltar mantém o editor aberto");
    await clicarTexto("Cancelar");
    await dormir(500);
    await clicarTexto("Descartar alterações");
    await dormir(800);
    confere(!(await temTexto("Atribuir ao aluno")), "descartar fecha o editor");
  });
  if (erros.some(ruido)) console.log(erros.filter(ruido).slice(0, 4));
  confere(!erros.some(ruido), "sem erros de console");
}

if (falhas) {
  console.log(`\n${falhas} verificação(ões) falharam`);
  process.exit(1);
}
console.log("\nRESULTADO: tudo ok");
