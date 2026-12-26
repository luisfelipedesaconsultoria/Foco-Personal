// Menu de 5 com a Ação no meio, a fila de decisões da Hoje, a folha Ação e a tela Negócio (modo demonstração).
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-decisoes.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);
const caminho = (ev) => ev(`location.pathname + location.search`);
const tem = (ev, id) => ev(`!!document.querySelector('[data-testid="${id}"]')`);
const texto = (ev, sel) => ev(`document.querySelector(${JSON.stringify(sel)})?.innerText.replace(/\\s+/g, ' ').trim() || ''`);
const toca = async (ev, sel, ms = 700) => {
  const ok = await ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return false; e.click(); return true; })()`);
  await dormir(ms);
  return ok;
};
const espera = async (ev, id) => {
  for (let i = 0; i < 40; i++) {
    if (await tem(ev, id)) return true;
    await dormir(300);
  }
  return false;
};
const ir = async (ev, rota) => {
  await ev(`history.pushState({}, "", ${JSON.stringify(rota)}); window.dispatchEvent(new PopStateEvent("popstate"))`);
  await dormir(1200);
};
const menu = (ev) => ev(`[...document.querySelector('nav[aria-label="Menu principal"]').querySelectorAll('a, button')].map((a) => a.innerText.trim().split('\\n').pop()).join('|')`);
const fechar = (ev) => toca(ev, '[role="dialog"] button[aria-label="Fechar"]', 500);
const nomeNoCartao = (ev) => texto(ev, '[data-testid="decisao"] h1');

async function rodar(titulo, url, roteiro) {
  console.log(titulo);
  const { erros } = await sessao(url, roteiro, { altura: 844 });
  if (erros.some(ruido)) console.log(erros.filter(ruido).slice(0, 4));
  confere(!erros.some(ruido), "sem erros de console");
}

await rodar("Menu e Hoje", `${base}?demo=treinador&ir=/treinador&tema=escuro`, async ({ ev, foto }) => {
  confere(await espera(ev, "decisao"), "a Hoje abre na decisão da vez");
  confere((await menu(ev)) === "Hoje|Alunos|Ação|Agenda|Negócio", `menu de 5 com a Ação no meio: ${await menu(ev)}`);
  confere(!(await ev(`!!document.querySelector('nav[aria-label="Menu principal"] a span span')`)), "o menu não tem selo de contagem: a contagem é a fila");
  confere(/^\d+ de \d+$/.test(await texto(ev, '[data-testid="fila-contador"]')), `contador da fila: ${await texto(ev, '[data-testid="fila-contador"]')}`);
  confere(await tem(ev, "topo-buscar-funcao"), "Buscar função a um toque, no topo da Hoje");
  confere((await ev(`document.querySelectorAll('[data-testid="decisao-primario"]').length`)) === 1, "um só botão principal");
  const primeiro = await nomeNoCartao(ev);
  await foto("hoje-fila");

  await toca(ev, '[data-testid="decisao-depois"]');
  confere((await nomeNoCartao(ev)) !== primeiro, `"Depois" passa para a próxima decisão (${primeiro} → ${await nomeNoCartao(ev)})`);
  confere(await ev(`[...document.querySelectorAll('button')].some((b) => b.innerText.trim() === 'Desfazer')`), "e oferece Desfazer");
  await ev(`[...document.querySelectorAll('button')].find((b) => b.innerText.trim() === 'Desfazer').click()`);
  await dormir(700);
  confere((await nomeNoCartao(ev)) === primeiro, "Desfazer traz a decisão de volta");

  await ev(`document.querySelector('[data-testid="decisao"] h1 button')?.click()`);
  await dormir(1200);
  confere((await caminho(ev)).startsWith("/treinador/alunos/"), "tocar no nome abre a ficha");
});

await rodar("Ver fila", `${base}?demo=treinador&ir=${encodeURIComponent("/treinador?fila=1")}&tema=escuro`, async ({ ev, foto }) => {
  confere(await espera(ev, "fila-lista"), "?fila=1 abre a fila inteira");
  const total = await ev(`document.querySelectorAll('[data-testid="fila-item"]').length`);
  confere(total > 5, `a fila lista as decisões (${total})`);
  const contagens = await ev(`[...document.querySelectorAll('[aria-label="Filtrar por tipo de aluno"] button')].map((b) => b.innerText.replace(/\\s+/g, ' ').trim()).join('|')`);
  confere(/^Todos \d+\|Presencial \d+\|Consultoria \d+\|Avulso \d+$/.test(contagens), `filtro por tipo de aluno: ${contagens}`);
  await ev(`[...document.querySelectorAll('[aria-label="Filtrar por tipo de aluno"] button')][2].click()`);
  await dormir(400);
  const soConsultoria = await ev(`[...document.querySelectorAll('[data-testid="fila-item"]')].every((b) => b.innerText.includes('Consultoria'))`);
  confere(soConsultoria, "o filtro não cruza os tipos");
  await ev(`[...document.querySelectorAll('[aria-label="Filtrar por tipo de aluno"] button')][0].click()`);
  await dormir(400);
  for (const id of ["fila-preparado", "fila-ajustes"]) confere(await tem(ev, id), `continua à mão na fila: ${id}`);
  await foto("fila-inteira");
  const alvo = await ev(`document.querySelectorAll('[data-testid="fila-item"]')[3].querySelector('b').innerText`);
  await ev(`document.querySelectorAll('[data-testid="fila-item"]')[3].click()`);
  await dormir(700);
  confere((await nomeNoCartao(ev)).startsWith(alvo), `escolher na lista traz o aluno para o cartão (${alvo})`);
});

await rodar("Endereços antigos", `${base}?demo=treinador&ir=/treinador/atencao&tema=escuro`, async ({ ev }) => {
  confere(await espera(ev, "fila-lista"), "/treinador/atencao abre a fila");
  confere((await caminho(ev)) === "/treinador?fila=1", `endereço novo: ${await caminho(ev)}`);
  await ir(ev, "/treinador/mais");
  confere((await caminho(ev)) === "/treinador/negocio", "/treinador/mais abre o Negócio");
  await ir(ev, "/treinador/retencao");
  confere((await caminho(ev)) === "/treinador/negocio?sumindo=1", "/treinador/retencao abre quem está sumindo");
});

await rodar("Ação", `${base}?demo=treinador&ir=/treinador/agenda&tema=claro`, async ({ ev, foto }) => {
  await dormir(1500);
  await toca(ev, 'nav[aria-label="Menu principal"] button[aria-label="Ação"], nav[aria-label="Menu principal"] button[aria-haspopup="dialog"]', 1200);
  confere(await tem(ev, "acoes-treinador"), "a Ação abre de qualquer tela");
  confere(await tem(ev, "acao-atender"), "com aluno presencial escolhido, o principal é Atender");
  for (const id of ["treino", "avaliar", "video-aluno", "avisar", "cobrar", "vender", "marcar", "ficha"]) confere(await tem(ev, `acao-${id}`), `verbo na Ação: ${id}`);
  confere(await tem(ev, "acao-buscar"), "Buscar função dentro da Ação");
  await foto("acao");
  await ev(`[...document.querySelectorAll('[data-testid="acao-para-quem"] button')].find((b) => b.innerText.trim() === 'Todos').click()`);
  await dormir(400);
  confere(!(await tem(ev, "acao-atender")) && (await tem(ev, "acao-avisar-todos")), "para todos, só o que vale para qualquer tipo");
  await toca(ev, '[data-testid="acao-marcar"]', 1500);
  confere((await caminho(ev)).startsWith("/treinador/agenda?marcar=1"), "Marcar horário abre a agenda já marcando");
});

await rodar("Negócio", `${base}?demo=treinador&ir=/treinador/negocio&tema=escuro`, async ({ ev, foto }) => {
  confere(await espera(ev, "negocio-numeros"), "o Negócio abre com o dinheiro do mês");
  await dormir(1200);
  confere(/reais recebidos/.test(await texto(ev, '[data-testid="negocio-numeros"]')), "recebido, a receber e atrasado em cima");
  for (const [bloco, linhas] of [["receber", 4], ["crescer", 3], ["automatico", 4], ["conta", 4]]) confere((await ev(`document.querySelectorAll('[data-testid="negocio-${bloco}"] button').length`)) === linhas, `bloco ${bloco}: ${linhas} linhas`);
  const telas = await ev(`document.documentElement.scrollHeight / innerHeight`);
  confere(telas <= 1.7, `cabe em até 1,7 tela (${telas.toFixed(2)})`);
  await foto("negocio");
  const abrirLinha = (rotulo) => ev(`[...document.querySelectorAll('[data-testid^="negocio-"] button')].find((b) => b.innerText.includes(${JSON.stringify(rotulo)})).click()`);
  await abrirLinha("Pedidos de novos alunos");
  await dormir(900);
  confere(await tem(ev, "pedidos"), "pedidos de novos alunos abrem numa folha");
  await fechar(ev);
  await abrirLinha("Quem está sumindo");
  await dormir(900);
  confere(await tem(ev, "sumindo"), "quem está sumindo abre numa folha");
  await foto("sumindo");
  await fechar(ev);
  await abrirLinha("Regras por tipo de aluno");
  await dormir(1500);
  confere(await ev(`document.querySelector('[data-testid="resumo-regras-por-tipo"] [aria-expanded]')?.getAttribute('aria-expanded') === 'true' || !!document.querySelector('[data-testid="regras-por-tipo"]')`), "as regras por tipo já abrem");
});

console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo");
process.exit(falhas ? 1 : 0);
