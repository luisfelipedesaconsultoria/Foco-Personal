// O que o sistema já preparou (assistente do personal, modo demonstração): painel único com acolhimento, retomada, marco da meta,
// encaixe na agenda, dica e renovação de ciclo; a escolha do personal (perguntar, sozinho, desligado) em Regras e combinados.
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-assistente-painel.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);
const clicaRotulo = (ev, rotulo) => ev(`(() => { const e = document.querySelector('[aria-label=${JSON.stringify(rotulo)}]'); if (!e) return false; e.click(); return true; })()`);
const quantos = (ev, seletor) => ev(`document.querySelectorAll('${seletor}').length`);
const pequenos = (raiz) => `JSON.stringify([...document.querySelectorAll('${raiz} button, ${raiz} a, ${raiz} select')].filter((b) => { const r = b.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.height < 43.5; }).map((b) => (b.getAttribute('aria-label') || b.innerText || '').slice(0, 40)))`;

for (const tema of ["escuro", "claro"]) {
  console.log(`Personal: painel O que o sistema já preparou (${tema}, 390×844)`);
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/atencao")}&tema=${tema}`, async ({ ev, esperarTexto, temTexto, foto }) => {
    confere(await esperarTexto("O sistema já preparou 6 ações", 15000), "a Atenção avisa quantas ações o sistema deixou prontas");
    await ev(`document.querySelector('[data-testid="atencao-preparado"] button').click()`);
    confere(await esperarTexto("O que o sistema já preparou", 8000), "o link abre o painel");
    confere(await esperarTexto("6 ações prontas para você", 8000), "o painel conta as ações");
    await dormir(400);
    confere(await quantos(ev, '[data-testid^="sugestao-"]') === 3, "mostra as 3 primeiras (cabe em ~1,5 tela) e esconde o resto atrás de um toque");
    confere(await temTexto("Ver as outras 3"), "Ver as outras 3");
    confere(await ev(`document.querySelectorAll('[role=tab]').length`) === 7, "um filtro por assunto mais Todas");
    confere(await ev(`document.querySelector('[data-testid="sugestao-abandono"]') && !document.querySelector('[data-testid="sugestao-agenda"]')`), "o mais urgente (retomada) vem antes");
    confere(JSON.parse(await ev(pequenos('[data-testid="lista-preparado"]'))).length === 0, "todos os botões têm 44px");
    confere(!(await ev(`document.documentElement.scrollWidth > innerWidth + 1`)), "sem rolagem lateral");
    await foto(`assistente-painel-${tema}`);

    // Um toque envia: a ação some e o contador desce.
    confere(await clicaRotulo(ev, "Enviar mensagem para Paulo Rocha"), "Enviar pelo app na retomada");
    await dormir(500);
    confere(await temTexto("Aviso enviado para Paulo"), "confirma o envio");
    confere(await esperarTexto("5 ações prontas para você", 4000), "o contador desce");

    // Filtro por assunto e encaixe na agenda.
    await ev(`[...document.querySelectorAll('[role=tab]')].find((b) => b.innerText.startsWith('Agenda')).click()`);
    await dormir(300);
    confere(await temTexto("segunda 7h · quarta 7h · sexta 18h"), "o encaixe mostra os horários propostos");
    confere(!(await clicaRotulo(ev, "Enviar pelo WhatsApp para João Pedro")), "o encaixe não tem WhatsApp (só vale pelo app)");
    await foto(`assistente-encaixe-${tema}`);
    confere(await clicaRotulo(ev, "Encaixar João Pedro na agenda e avisar"), "Encaixar e avisar");
    await dormir(500);
    confere(await temTexto("Horários de João marcados"), "confirma o encaixe");

    // Renovar o ciclo abre a montagem já pronta, sem enviar nada.
    await ev(`[...document.querySelectorAll('[role=tab]')].find((b) => b.innerText.startsWith('Todas'))?.click()`);
    await dormir(300);
    confere(await clicaRotulo(ev, "Renovar o ciclo: Rebeca Vaz"), "Renovar o ciclo");
    confere(await esperarTexto("Recomeçando mais leve", 15000), "abre a periodização já sugerida, e como a aderência ficou abaixo do mínimo o próximo ciclo recomeça mais leve");
    confere((await ev(`location.search`)).includes("renovar=1"), "o destino traz renovar=1");
  }, { altura: 844 });
  confere(!erros.some(ruido), `(${tema}) sem erros de console`);
}

console.log("Personal: dispensar até esvaziar e voltar sem nada");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/preparado")}&tema=escuro`, async ({ ev, esperarTexto, temTexto }) => {
    confere(await esperarTexto("6 ações prontas para você", 15000), "painel cheio");
    for (let i = 0; i < 6; i += 1) {
      await ev(`document.querySelector('[data-testid^="sugestao-"] button[aria-label^="Dispensar"]').click()`);
      await dormir(450);
    }
    confere(await esperarTexto("Nada esperando por você", 4000), "sem ações, o painel diz que está tudo em dia");
    confere(await temTexto("Escolher o que o assistente faz"), "e leva às regras");
    await ev(`[...document.querySelectorAll('button')].find((b) => b.innerText.includes('Escolher o que o assistente faz')).click()`);
    confere(await esperarTexto("Regras e avisos automáticos", 6000), "Escolher o que o assistente faz abre Regras e avisos automáticos");
  }, { altura: 844 });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Personal: Regras e combinados, bloco Assistente");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/combinados")}&tema=escuro`, async ({ ev, esperarTexto, temTexto, clicarTexto, foto }) => {
    confere(await esperarTexto("Assistente", 15000), "o bloco Assistente existe");
    await clicarTexto("Assistente");
    await dormir(400);
    confere(await quantos(ev, 'select[id^="assistente-"]') === 6, "uma escolha por ação");
    confere(await ev(`document.getElementById('assistente-agenda').innerText.includes('Sozinho')`) === false && await ev(`document.getElementById('assistente-renovar').innerText.includes('Sozinho')`) === false, "agenda e ciclo nunca têm a opção Sozinho");
    confere(await ev(`document.getElementById('assistente-marco').innerText.includes('Sozinho')`), "mensagens têm Sozinho");
    confere(await ev(`document.getElementById('assistente-dicas').value`) === "desligado", "dicas vêm desligadas por padrão");
    confere(JSON.parse(await ev(pequenos('[data-testid="combinados-assistente"]'))).length === 0, "as escolhas têm 44px");
    await ev(`document.querySelector('[data-testid="combinados-assistente"]').scrollIntoView({ block: "start" })`);
    await dormir(300);
    await foto("assistente-regras-escuro");
    confere(!(await ev(`document.documentElement.scrollWidth > innerWidth + 1`)), "sem rolagem lateral");
  }, { altura: 844 });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo");
process.exit(falhas ? 1 : 0);
