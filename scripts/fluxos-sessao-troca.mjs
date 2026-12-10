// Sessão de treino: carga que vale para as próximas séries e troca de exercício com substitutos de verdade (modo demonstração).
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-sessao-troca.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);

console.log("Personal: sessão do aluno, carga e troca de exercício");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/atendimento/demo-1&tema=escuro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    await esperarTexto("Atendimento presencial", 12000);
    await ev(`document.querySelector('[role=radiogroup][aria-label="Energia"] [role=radio]:nth-child(4)').click()`);
    await dormir(200);
    await clicarTexto("Registrar check-in");
    await dormir(1200);
    await clicarTexto("o treino do aluno");
    await dormir(2000);
    const corpo = async () => (await ev(`document.body.innerText`)).replace(/\n+/g, " | ");

    // Troca: só substitutos do mesmo movimento e da mesma unidade.
    await clicarTexto("Trocar");
    await dormir(700);
    const texto = (await ev(`document.body.innerText`)).toLowerCase();
    confere(texto.includes("substitutos diretos") || texto.includes("mesmo músculo"), "a troca mostra substitutos sugeridos");
    confere(!texto.includes("prancha abdominal"), "não sugere exercício de outro tipo (prancha no lugar de supino)");
    await foto("troca-substitutos");
    await ev(`(document.querySelector('button[aria-label="Fechar"]') || document.querySelector('[role=dialog] button')).click()`);
    await dormir(500);

    // Carga: mudou na série 1, as outras séries mostram a mesma e a série 2 já começa com ela.
    confere(/S3[\s|]+10\s*×24([\s|]|$)/.test(await corpo()),"antes de mudar, a série 3 mostra a carga prescrita (24 kg)");
    await ev(`[...document.querySelectorAll('button[aria-label="Aumentar Carga"]')][0].click()`);
    await dormir(300);
    let c = await corpo();
    confere(/S2[\s|]+12\s*×24,5/.test(c) && /S3[\s|]+10\s*×24,5/.test(c),"mudar a carga da série 1 já aparece nas próximas séries");
    await foto("carga-vale-para-todas");
    await clicarTexto("Série feita");
    await dormir(1200);
    if (await temTexto("Pular descanso")) {
      await clicarTexto("Pular descanso");
      await dormir(800);
    }
    c = await corpo();
    if (process.env.DEPURAR) console.log(c.slice(0, 700));
    confere(/CARGA[\s|]+24,5/.test(c) && /S1[\s|]+12\s*×24,5/.test(c),"a série 2 já começa com a carga da série 1");
  });
  if (erros.some(ruido)) console.log(erros.filter(ruido).slice(0, 4));
  confere(!erros.some(ruido), "sem erros de console");
}
console.log(falhas ? `${falhas} falha(s)` : "Tudo certo");
process.exit(falhas ? 1 : 0);
