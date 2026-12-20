// Treino sem sinal (modo demonstração): a rede cai no meio da sessão, o treino segue com o que o aluno marca guardado no
// aparelho, o aviso "Sem sinal" aparece, o treino só é registrado com conexão, e tudo sai sozinho quando a rede volta.
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-treino-offline.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);
const FILA = "foco:fila-treino:v1:demo-aluno";

for (const tema of ["escuro", "claro"]) {
  console.log(`Aluno: treino sem sinal (${tema})`);
  const { erros } = await sessao(`${base}?demo=aluno&ir=/sessao&tema=${tema}`, async ({ ev, cmd, clicarTexto, esperarTexto, temTexto, foto }) => {
    const rede = async (semSinal) => {
      await cmd("Network.enable");
      await cmd("Network.emulateNetworkConditions", { offline: semSinal, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
      await dormir(500);
    };
    const aviso = () => ev(`document.querySelector('[data-testid="treino-guardado"]')?.innerText || ""`);
    const naFila = () => ev(`(JSON.parse(localStorage.getItem(${JSON.stringify(FILA)}) || "[]")).length`);
    const tocar = async (texto) => {
      if (await temTexto("Descanse")) await clicarTexto("Pular descanso");
      await dormir(300);
      await clicarTexto(texto);
      await dormir(1900); // a nova tentativa espera 0,7 s antes de guardar
    };

    confere(await esperarTexto("EXERCÍCIO", 12000), "sessão abre");
    confere((await aviso()) === "" && (await naFila()) === 0, "com sinal: nada guardado e nenhum aviso");
    await clicarTexto("Série feita");
    await dormir(900);
    confere((await aviso()) === "" && (await naFila()) === 0, "série marcada com sinal vai direto ao servidor");

    await rede(true);
    confere((await ev(`navigator.onLine`)) === false, "aparelho sem rede");
    await tocar("Série feita");
    confere(await temTexto("Descanse"), "sem sinal a série fica marcada e o descanso começa");
    confere(!(await temTexto("não foi possível salvar")), "não aparece erro nem desfaz a série");
    confere((await aviso()).includes("1 marcação guardada"), `aviso de sem sinal com 1 marcação (${await aviso()})`);
    confere((await naFila()) === 1, "a marcação está guardada no aparelho");
    confere(await temTexto("o que você marca fica guardado"), "avisa uma vez que o treino segue");
    if (await temTexto("Descanse")) await clicarTexto("Pular descanso");
    await dormir(500);
    await foto(`treino-sem-sinal-${tema}`);

    await tocar("Série feita");
    confere((await aviso()).includes("marcações guardadas") && (await naFila()) >= 2, `segunda marcação entra atrás da primeira (${await aviso()})`);
    confere(await ev(`document.documentElement.scrollWidth <= document.documentElement.clientWidth`), "sem rolagem lateral com o aviso");
    confere(await ev(`(() => { const e = document.querySelector('[data-testid="treino-guardado"]'); return !!e && parseFloat(getComputedStyle(e).fontSize) >= 11; })()`), "aviso com fonte de pelo menos 11 px");

    // Encerrar o exercício, ainda sem sinal: o encerramento também fica guardado, depois das séries.
    // (Na última série o app já pede o feedback do exercício; senão, encerra pela metade.)
    const itensAntes = await naFila();
    if (await temTexto("Como foi este exercício?")) await clicarTexto("Pular o feedback");
    else {
      if (await temTexto("Descanse")) await clicarTexto("Pular descanso");
      await ev(`[...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Encerrar')?.click()`);
      await dormir(600);
      await clicarTexto("Pesado");
      await clicarTexto("Encerrar exercício", { ultimo: true });
    }
    await dormir(1800);
    confere(!(await temTexto("Como foi este exercício?")) && !(await temTexto("Encerrar este exercício?")), "encerrar o exercício sem sinal deixa a tela seguir");
    const antes = await naFila();
    confere(antes === itensAntes + 1, `o encerramento entrou na fila depois das séries (${itensAntes} → ${antes} itens)`);
    confere(await ev(`JSON.parse(localStorage.getItem(${JSON.stringify(FILA)})).pop().tipo === "concluir"`), "o último da fila é o encerramento");

    // Registrar o treino exige conexão: nada se perde e a tela fica onde está.
    await ev(`document.querySelector('[aria-label="Sair ou encerrar o treino"]').click()`);
    await dormir(500);
    await clicarTexto("Encerrar o treino agora");
    await dormir(600);
    await clicarTexto("Salvar treino");
    await dormir(1800);
    confere(await temTexto("Sem sinal para registrar o treino"), "salvar o treino sem sinal explica e não perde nada");
    confere((await temTexto("Salvar treino")) && !(await temTexto("XP ganhos")), "continua na tela de encerrar");
    confere((await naFila()) === antes, "a fila segue intacta");

    // Volta o sinal: a fila sai sozinha, em ordem.
    await rede(false);
    for (let i = 0; i < 20 && ((await naFila()) > 0 || (await aviso()) !== ""); i++) await dormir(500);
    confere((await naFila()) === 0, "com o sinal de volta a fila esvazia sozinha");
    confere((await aviso()) === "", "o aviso de sem sinal some");
    await clicarTexto("Salvar treino");
    await dormir(1500);
    confere((await temTexto("XP ganhos")) && ((await temTexto("Treino salvo")) || (await temTexto("Treino concluído"))), "treino registrado depois que o sinal voltou");
  });
  confere(!erros.some(ruido), "sem erros de console");
  if (erros.some(ruido)) console.log(erros.filter(ruido).slice(0, 4));
}

if (falhas) {
  console.log(`\n${falhas} verificação(ões) falharam.`);
  process.exit(1);
}
console.log("\nTudo certo.");
