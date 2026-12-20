// Vídeo vertical (Shorts) na tela do exercício: palco dividido (vídeo + informações), caixas de uma linha e modo cinema com
// controles do app (modo demonstração).
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-video-vertical.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);

async function abrirTreino({ ev, clicarTexto, esperarTexto, temTexto }) {
  await esperarTexto("Começar sessão", 12000);
  await clicarTexto((await temTexto("Continuar sessão")) ? "Continuar sessão" : "Começar sessão");
  await dormir(1500);
}

console.log("Aluno (390×900): vídeo vertical, caixas e cinema");
const a = await sessao(`${base}?demo=aluno&ir=/aluno/treino&tema=claro`, async (ctx) => {
  const { ev, temTexto, foto } = ctx;
  await abrirTreino(ctx);
  confere(await ev(`!!document.querySelector('[data-testid="palco-vertical"]')`), "o vídeo vertical usa o palco vertical");
  await dormir(800);
  confere(await ev(`!!document.querySelector('[data-testid="palco-lateral"]')`), "há painel ao lado do vídeo (palco dividido)");
  confere(await ev(`/última vez/i.test(document.querySelector('[data-testid="palco-lateral"]').innerText) && /ampliar vídeo/i.test(document.querySelector('[data-testid="palco-lateral"]').innerText)`), "o painel traz a última vez e o botão de ampliar");
  confere(await ev(`document.querySelectorAll('[aria-label^="Última vez neste exercício"]').length === 1`), "a última vez não aparece duplicada");
  const video = await ev(`(() => { const f = document.querySelector('[data-testid="palco-vertical"] iframe'); const r = f.getBoundingClientRect(); return JSON.stringify({ w: Math.round(r.width), h: Math.round(r.height), src: f.src }); })()`);
  const v = JSON.parse(video);
  console.log(`  (quadro do vídeo: ${v.w}×${v.h})`);
  confere(v.h / v.w > 1.7 && v.h / v.w < 1.85, "o quadro mantém a proporção 9:16");
  confere(v.h >= 270, "o quadro vertical tem boa altura (270 px ou mais)");
  confere(/controls=0/.test(v.src), "o quadro do treino não mostra os controles cortados do YouTube");
  const caixa = JSON.parse(await ev(`(() => { const c = document.querySelector('[data-testid="guia-metodo"]'); const r = c.getBoundingClientRect(); return JSON.stringify({ h: Math.round(r.height), t: c.innerText.replace(/\\s+/g, ' ') }); })()`));
  console.log(`  (caixa do método: ${caixa.h} px, "${caixa.t}")`);
  confere(caixa.h <= 40, "a caixa do método ocupa uma linha só (40 px, o alvo de toque mínimo da sessão)");
  confere(await ev(`(() => { const r = document.querySelector('[data-tela-exercicio]'); return r.scrollHeight <= r.clientHeight + 1; })()`), "a tela não rola");
  await foto("video-vertical-palco");

  await ev(`document.querySelector('[data-testid="ampliar-lateral"]').click()`);
  await dormir(600);
  confere(await ev(`!!document.querySelector('[data-testid="video-cinema"]')`), "Ampliar abre o modo cinema");
  const cine = JSON.parse(await ev(`(() => { const f = document.querySelector('[data-testid="video-cinema"] iframe'); const r = f.getBoundingClientRect(); return JSON.stringify({ w: Math.round(r.width), h: Math.round(r.height), vh: window.innerHeight }); })()`));
  console.log(`  (cinema: ${cine.w}×${cine.h} em ${cine.vh} px de altura)`);
  confere(cine.h >= cine.vh * 0.6, "no cinema o vídeo ocupa mais de 60% da altura da tela");
  confere((await temTexto("Velocidade")) && (await temTexto("Reiniciar")) && (await temTexto("Som")), "o cinema tem os controles do app");
  await ev(`document.querySelector('[aria-label="Velocidade"]').click()`);
  await dormir(200);
  confere(await temTexto("0,5×"), "a velocidade vai para câmera lenta (0,5×)");
  // O player responde aos comandos do app? (depende de rede para o YouTube: só informa)
  await dormir(3500);
  const fill = await ev(`parseFloat(document.querySelector('[aria-label="Barra de progresso do vídeo"] span span')?.style.width || '0')`);
  console.log(fill > 0 ? `  ok  a barra de progresso do cinema acompanha o vídeo (${Math.round(fill)}%)` : "  (sem retorno do player do YouTube: sem rede ou vídeo bloqueado; não deu para conferir a barra)");
  await foto("video-vertical-cinema");
  await ev(`document.querySelector('[data-testid="cinema-fechar"]').click()`);
  await dormir(300);
  confere(!(await ev(`!!document.querySelector('[data-testid="video-cinema"]')`)), "fechar volta para a tela do exercício");
  // o toque no próprio quadro também amplia
  await ev(`document.querySelector('[data-testid="ampliar-video"]').click()`);
  await dormir(400);
  confere(await ev(`!!document.querySelector('[data-testid="video-cinema"]')`), "tocar no quadro também abre o cinema");
  await ev(`document.querySelector('[data-testid="cinema-fechar"]').click()`);
  await dormir(200);
});
if (a.erros.some(ruido)) console.log(a.erros.filter(ruido).slice(0, 4));
confere(!a.erros.some(ruido), "sem erros de console");

console.log("Aluno (360×640, celular pequeno): nada estoura");
const b = await sessao(`${base}?demo=aluno&ir=/aluno/treino&tema=escuro`, async (ctx) => {
  const { ev, foto } = ctx;
  await abrirTreino(ctx);
  console.log("  (sobra de altura: " + (await ev(`(() => { const r = document.querySelector('[data-tela-exercicio]'); return r.scrollHeight - r.clientHeight; })()`)) + " px)");
  confere(await ev(`(() => { const r = document.querySelector('[data-tela-exercicio]'); return r.scrollHeight <= r.clientHeight + 1; })()`), "a tela não rola");
  confere(await ev(`document.documentElement.scrollWidth <= window.innerWidth + 1`), "nada passa da largura da tela");
  await foto("video-vertical-pequeno");
}, { largura: 360, altura: 640 });
confere(!b.erros.some(ruido), "sem erros de console");

console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo");
process.exit(falhas ? 1 : 0);
