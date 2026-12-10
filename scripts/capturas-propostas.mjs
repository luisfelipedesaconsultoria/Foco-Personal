// Fotos da galeria de propostas de layout (docs/propostas-layout/layouts.html), uma por seção.
//   node scripts/capturas-propostas.mjs <pasta-de-fotos> [tema] [icone]
import { sessao, dormir } from "./edge.mjs";
import { pathToFileURL } from "node:url";
import path from "node:path";

const pasta = process.argv[2];
const tema = process.argv[3] || "padrao";
const icone = process.argv[4] || "auto";
const url = pathToFileURL(path.resolve("docs/propostas-layout/layouts.html")).href;
await sessao(url, async ({ ev, foto }) => {
  await ev(`document.querySelector('#seg-tema [data-v="${tema}"]').click(); document.querySelector('#seg-icone [data-v="${icone}"]').click();`);
  await dormir(600);
  await ev(`document.querySelector('.ctrl').style.position='static'`);
  for (const alvo of ["t-sessao", "t-hoje", "t-menu", "t-submenu", "botoes", "icones"]) {
    await ev(`(() => { const e = document.getElementById(${JSON.stringify(alvo)}); window.scrollTo(0, e.getBoundingClientRect().top + window.scrollY - 6); })()`);
    await dormir(500);
    await foto(`prop-${tema}-${alvo}`);
  }
  await ev(`window.scrollTo(0, 0)`);
  await foto(`prop-${tema}-topo`);
}, { largura: 1560, altura: 900, escala: 1, pastaFotos: pasta });
console.log("ok");
