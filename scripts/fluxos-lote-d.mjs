// Lote D (modo demonstração): as casas novas do personal: Mensagens e avisos, Regras e avisos automáticos, Convidar com o caminho padrão à vista,
// Financeiro filtrado por aluno, a folha Montar treino, o contato único (Perfil e marca → página pública) e a legenda do calendário da Agenda.
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-lote-d.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);
const existe = (ev, id) => ev(`!!document.querySelector('[data-testid="${id}"]')`);
const clicar = (ev, id) => ev(`document.querySelector('[data-testid="${id}"]')?.click()`);
const caminho = (ev) => ev(`location.pathname + location.search`);
const medidas = (ev) => ev(`JSON.stringify({ lateral: document.documentElement.scrollWidth > innerWidth + 1, telas: +(document.documentElement.scrollHeight / innerHeight).toFixed(2), pequenos: [...document.querySelectorAll('main button, main a')].filter((x) => { const r = x.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.height < 40; }).length })`).then(JSON.parse);

console.log("Personal: Mensagens e avisos (receber, enviar, automático)");
for (const tema of ["escuro", "claro"]) {
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/mensagens&tema=${tema}`, async ({ ev, esperarTexto, temTexto, clicarTexto, foto }) => {
    confere(await esperarTexto("Mensagens, vídeos e avisos", 12000), `(${tema}) a tela abre`);
    const abas = await ev(`[...document.querySelectorAll('[role="tab"]')].map((b) => b.innerText.trim()).join("|")`);
    confere(/^Receber(?: · \d+)?\|Enviar\|Automático$/.test(abas), `(${tema}) três segmentos: receber (com o contador), enviar, automático (${abas})`);
    const m = await medidas(ev);
    confere(!m.lateral && m.pequenos === 0, `(${tema}) sem rolagem lateral e sem alvo pequeno (${m.pequenos})`);
    await foto(`mensagens-receber-${tema}`);
    await clicarTexto("Enviar", { seletor: "[role=tab]" });
    await dormir(600);
    confere(await existe(ev, "enviar"), `(${tema}) Enviar mostra o compositor`);
    for (const f of ["aviso", "video", "dica", "relatorio"]) confere(await existe(ev, `formato-${f}`), `(${tema}) formato ${f}`);
    await clicar(ev, "formato-dica");
    await dormir(700);
    confere(await temTexto("Suas dicas"), `(${tema}) a dica é um formato do Enviar, não uma tela`);
    await foto(`mensagens-enviar-${tema}`);
    await clicarTexto("Automático", { seletor: "[role=tab]" });
    await dormir(600);
    confere(await existe(ev, "automatico") && /avisos automáticos ligados|Lembretes/.test(await ev(`document.querySelector('[data-testid="automatico"]').innerText`)), `(${tema}) Automático resume o que sai sozinho`);
    await clicar(ev, "abrir-regras");
    await dormir(900);
    confere((await caminho(ev)) === "/treinador/regras?aba=avisos", `(${tema}) e leva às regras e avisos automáticos`);
  }, { altura: 844 });
  confere(!erros.some(ruido), `(${tema}) sem erros de console`);
}

console.log("Personal: Regras e avisos automáticos (duas abas)");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/regras&tema=escuro`, async ({ ev, esperarTexto, clicarTexto, temTexto, foto }) => {
    confere(await esperarTexto("Regras e avisos automáticos", 12000), "a tela abre");
    const abas = await ev(`[...document.querySelectorAll('[role="tab"]')].map((b) => b.innerText.trim()).join("|")`);
    confere(abas === "Regras|Avisos automáticos", `duas abas (${abas})`);
    confere(await temTexto("Mensalidade em atraso"), "Regras traz as regras do dia a dia");
    await clicarTexto("Avisos automáticos", { seletor: "[role=tab]" });
    await dormir(700);
    confere(/aba=avisos/.test(await caminho(ev)), "a aba fica no endereço (dá para voltar e compartilhar)");
    await foto("regras-avisos");
    const m = await medidas(ev);
    confere(!m.lateral, "sem rolagem lateral");
  }, { altura: 844 });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Personal: Convidar mostra o caminho padrão e esconde o resto");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/convidar&tema=escuro`, async ({ ev, esperarTexto, foto }) => {
    confere(await esperarTexto("Convidar", 12000), "a tela abre");
    confere(await existe(ev, "convite-padrao") && await existe(ev, "cadastrar-e-convidar"), "o cartão do caminho padrão está à vista com o botão principal");
    confere(!(await existe(ev, "codigo-geral")), "o código geral e o QR ficam atrás de Outras formas de convidar");
    await ev(`document.querySelector('[data-testid="outras-formas"] button').click()`);
    await dormir(700);
    confere(await existe(ev, "codigo-geral"), "abrindo, aparecem o código, o QR e os convites individuais");
    await foto("convidar-outras-formas");
  }, { altura: 844 });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Personal: Financeiro filtrado por aluno (vindo da ficha)");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/financeiro?aluno=demo-1")}&tema=escuro`, async ({ ev, esperarTexto, foto }) => {
    confere(await esperarTexto("Só de", 12000), "o Financeiro mostra só as cobranças do aluno");
    confere(await existe(ev, "filtro-aluno"), "com o aviso do filtro");
    await foto("financeiro-filtro-aluno");
    await ev(`[...document.querySelectorAll('[data-testid="filtro-aluno"] button')].find((b) => /Ver todos/.test(b.innerText)).click()`);
    await dormir(500);
    confere(!(await existe(ev, "filtro-aluno")), "Ver todos tira o filtro");
  }, { altura: 844 });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Personal: Montar treino (uma folha, cinco caminhos)");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/alunos/demo-1?aba=treino")}&tema=escuro`, async ({ ev, esperarTexto, foto }) => {
    confere(await esperarTexto("Montar outro treino", 12000), "a aba Treino tem o botão Montar treino");
    await clicar(ev, "montar-treino");
    await dormir(600);
    confere(await existe(ev, "montar-com-diagnostico"), "o caminho principal é montar com o diagnóstico");
    for (const id of ["montar-zero", "periodizar-treinos", "periodizar-corrida"]) confere(await existe(ev, id), `a folha oferece ${id}`);
    const alvos = await ev(`[...document.querySelectorAll('[role=dialog] button')].filter((x) => { const r = x.getBoundingClientRect(); return r.height < 44; }).length`);
    confere(alvos === 0, `todos os botões da folha têm 44 px ou mais (${alvos} pequenos)`);
    await foto("montar-treino-folha");
    await clicar(ev, "montar-com-diagnostico");
    await dormir(900);
    confere(/\/gerar-plano\?auto=1$/.test(await caminho(ev)), "Montar com o diagnóstico abre o assistente já no modo automático");
  }, { altura: 844 });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Personal: WhatsApp e CREF numa fonte só (Perfil e marca → página pública)");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/perfil&tema=escuro`, async ({ ev, esperarTexto, abrirRecolhidos, foto }) => {
    confere(await esperarTexto("Perfil e marca", 12000), "a tela chama Perfil e marca");
    await abrirRecolhidos("Seus dados");
    confere(await existe(ev, "perfil-whatsapp") && await existe(ev, "perfil-cref"), "WhatsApp e CREF se editam aqui");
    await foto("perfil-contato");
    await ev(`history.pushState({}, "", "/treinador/pagina"); window.dispatchEvent(new PopStateEvent("popstate"))`);
    await dormir(1500);
    await ev(`document.querySelector('[data-testid="pagina-aparece"] button')?.click()`);
    await dormir(500);
    confere(await existe(ev, "contato-do-perfil"), "a página pública só mostra o contato vindo do perfil");
    confere(!(await ev(`!!document.querySelector('input[aria-label*="WhatsApp"], input[aria-label*="CREF"]')`)), "e não repete os campos");
  }, { altura: 844 });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Personal: Agenda tem a legenda do calendário");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/agenda&tema=claro`, async ({ ev, esperarTexto, foto }) => {
    confere(await esperarTexto("Agenda", 12000), "a Agenda abre");
    await dormir(600);
    confere(await existe(ev, "legenda-calendario"), "o calendário explica o que cada ponto significa");
    await foto("agenda-legenda");
    const m = await medidas(ev);
    confere(!m.lateral, "sem rolagem lateral");
  }, { altura: 844 });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo");
process.exit(falhas ? 1 : 0);
