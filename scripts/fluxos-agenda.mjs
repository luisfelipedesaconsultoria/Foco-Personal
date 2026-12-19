// Agenda, presença do dia, financeiro fixo no início, menu e blocos em cards (modo demonstração).
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-agenda.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);
const caminho = (ev) => ev(`location.pathname + location.search`);

console.log("Personal: menu curto, números do financeiro e ações rápidas");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador&tema=escuro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    await esperarTexto("Olá", 12000);
    await dormir(800);
    const menu = await ev(`[...document.querySelectorAll('nav[aria-label="Menu principal"] a')].map((a) => a.innerText.trim()).join("|")`);
    confere(/Agenda/.test(menu) && /Mais/.test(menu) && !/Financeiro/.test(menu), `menu de baixo é Hoje, Agenda, Alunos e Mais (${menu.replace(/\n/g, " ")})`);
    confere((await temTexto("recebido neste mês")) && (await temTexto("Agenda de hoje")) && (await temTexto("Presença de hoje")), "início tem os números do financeiro, Agenda de hoje e Presença de hoje");
    await foto("inicio-personal");
    await clicarTexto("recebido neste mês");
    await dormir(1200);
    confere((await caminho(ev)).startsWith("/treinador/financeiro"), "os números levam ao Financeiro");
    await ev(`history.back()`);
    await dormir(900);
    await ev(`document.querySelector('button[aria-label="Ações rápidas"]').click()`);
    await dormir(500);
    confere((await temTexto("Atribuir treino")) && (await temTexto("Convidar")) && (await temTexto("Cobrar")) && !(await ev(`!![...document.querySelectorAll('[role=dialog] button')].find((b) => b.innerText.trim() === "Agenda")`)), "ações rápidas só têm verbos (sem Agenda, que já é aba)");
  });
  if (erros.some(ruido)) console.log(erros.filter(ruido).slice(0, 4));
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Personal: agenda");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/agenda&tema=escuro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    confere(await esperarTexto("Agenda", 12000), "tela abre");
    await dormir(800);
    const celulas = await ev(`document.querySelectorAll('[role=gridcell]').length`);
    confere(celulas === 42, `calendário com 6 semanas (${celulas} dias)`);
    const comPonto = await ev(`[...document.querySelectorAll('[role=gridcell]')].filter((c) => c.querySelectorAll('i').length > 0).length`);
    confere(comPonto >= 8, `dias com eventos aparecem com pontos (${comPonto})`);
    await foto("agenda-personal");
    // dia de um atendimento marcado (segunda ou quarta)
    const achou = await ev(`(() => { const c = [...document.querySelectorAll('[role=gridcell]')].find((x) => /segunda|quarta/.test(x.getAttribute('aria-label') || '') && x.getAttribute('aria-label').includes('evento')); if (!c) return false; c.click(); return true; })()`);
    await dormir(500);
    confere(achou && (await temTexto("Atendimento")), "toque no dia mostra a lista do dia");
    await clicarTexto("Atendimento ·");
    await dormir(600);
    confere((await temTexto("Atender agora")) && (await temTexto("Apagar a série inteira")), "toque no atendimento oferece atender agora e apagar a série");
    await ev(`document.querySelector('button[aria-label="Fechar"]')?.click(); document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))`);
    await dormir(500);
    // marcar um atendimento novo
    await clicarTexto("Marcar");
    await dormir(600);
    confere(await temTexto("O que você quer marcar?"), "marcar pergunta primeiro o que será marcado");
    await ev(`document.querySelector('[data-testid="marcar-atendimento"]').click()`);
    await dormir(500);
    confere(await temTexto("Repetir toda semana"), "formulário de atendimento abre");
    await ev(`(() => { const s = document.querySelector('select[aria-label="Aluno"]'); const o = [...s.options].find((x) => /Marina/.test(x.text)); const set = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set; set.call(s, o.value); s.dispatchEvent(new Event('change', { bubbles: true })); })()`);
    await clicarTexto("Marcar atendimento");
    await dormir(900);
    confere(await temTexto("O aluno foi avisado"), "atendimento salvo, com aviso ao aluno");
    // filtros
    await clicarTexto("Cobranças");
    await dormir(400);
    const so = await ev(`[...document.querySelectorAll('[role=gridcell]')].filter((c) => c.querySelectorAll('i').length > 0).length`);
    confere(so >= 1 && so <= 3, `filtro Cobranças deixa só os dias de cobrança (${so})`);
  });
  if (erros.some(ruido)) console.log(erros.filter(ruido).slice(0, 4));
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Personal: presença do dia na lista de alunos");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/alunos&tema=escuro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    confere(await esperarTexto("Presença", 12000), "barra de presença aparece");
    await dormir(600);
    const marcar = (nome) => ev(`document.querySelector('button[aria-label="Marcar presença de ${nome}"]')?.click()`);
    const antes = await ev(`document.querySelectorAll('button[aria-pressed="true"][aria-label*="presente"]').length`);
    await marcar("Marina Costa");
    await dormir(400);
    const depois = await ev(`document.querySelectorAll('button[aria-pressed="true"][aria-label*="presente"]').length`);
    confere(depois === antes + 1, "um toque marca a presença na hora");
    confere((await temTexto("treinou")) || (await temTexto("treinaram")), "contador do dia atualiza");
    await foto("presenca-lista");
    confere(await temTexto("Gerar card do dia"), "botão do card do dia aparece");
    await clicarTexto("Gerar card do dia");
    // A imagem é desenhada no navegador (fontes e fotos): espera até 12 s em vez de um tempo fixo, que oscilava com a máquina ocupada.
    let previa = false;
    for (let i = 0; i < 24 && !previa; i++) {
      await dormir(500);
      previa = await ev(`!!document.querySelector('img[alt^="Prévia da imagem"]')`);
    }
    confere(previa, "prévia do card de agenda aparece");
    await foto("card-agenda");
    await ev(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))`);
    await dormir(400);
    await ev(`document.querySelector('button[aria-label="Marina Costa presente (marcado). Toque para desmarcar."]')?.click()`);
    await dormir(400);
    const final = await ev(`document.querySelectorAll('button[aria-pressed="true"][aria-label*="presente"]').length`);
    confere(final === antes, "tocar de novo desmarca");
    // dia anterior
    await ev(`document.querySelector('button[aria-label="Dia anterior"]').click()`);
    await dormir(500);
    confere(await temTexto("Ontem"), "navega para o dia anterior");
    confere(await ev(`document.querySelector('button[aria-label="Próximo dia"]').disabled === false`), "dá para voltar a hoje");
  });
  if (erros.some(ruido)) console.log(erros.filter(ruido).slice(0, 4));
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Personal: resumo antes de atender e baixa na hora");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/atendimento/demo-2&tema=escuro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    confere(await esperarTexto("Atendimento presencial", 12000), "central abre");
    await dormir(900);
    confere((await temTexto("Último treino")) && (await temTexto("Dor relatada")), "resumo mostra o último treino e a dor relatada");
    confere((await temTexto("Mensalidade — dezembro")) && (await temTexto("Recebi")), "resumo mostra a cobrança em aberto com o botão Recebi");
    await foto("atendimento-resumo");
    await clicarTexto("Recebi");
    await dormir(500);
    confere(await temTexto("Confirmar: recebi"), "dar baixa pede confirmação");
    await clicarTexto("Confirmar: recebi");
    await dormir(900);
    confere(await temTexto("Pagamento registrado"), "baixa registrada");
  });
  if (erros.some(ruido)) console.log(erros.filter(ruido).slice(0, 4));
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Aluno: agenda e blocos em cards");
{
  const { erros } = await sessao(`${base}?demo=aluno&ir=/aluno/agenda&tema=escuro`, async ({ ev, esperarTexto, temTexto, foto }) => {
    confere(await esperarTexto("Agenda", 12000), "agenda do aluno abre");
    await dormir(700);
    confere(!(await ev(`!!document.querySelector('button.bg-green')?.innerText.includes('Marcar')`)), "aluno não marca atendimento");
    confere(await ev(`!!document.querySelector('header button[aria-label="Agenda"]')`), "ícone da agenda no topo");
    await foto("agenda-aluno");
  });
  if (erros.some(ruido)) console.log(erros.filter(ruido).slice(0, 4));
  confere(!erros.some(ruido), "sem erros de console");
}
{
  const { erros } = await sessao(`${base}?demo=aluno&ir=/aluno/treino&tema=escuro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    await esperarTexto("Exercícios de hoje", 12000);
    // o treino é uma linha da lista "Seus treinos": tocar nela já começa a sessão
    await ev(`[...document.querySelectorAll('button')].find((b) => b.innerText.split('\\n')[0].trim() === 'B' && b.innerText.includes('exercícios')).click()`);
    await dormir(700);
    if (await ev(`document.body.innerText.toLowerCase().includes('trocar de treino?')`)) await clicarTexto('Trocar e começar');
    await dormir(2400);
    const n2 = await ev(`document.querySelectorAll('[role="tablist"] [role="tab"]').length`);
    confere(n2 === 2, `bi-set: duas abas, A e B (${n2})`);
    await foto("bloco-2-cards");
    await ev(`document.querySelector('button[aria-label="Ver todos os exercícios do treino"]').click()`);
    await dormir(600);
    confere((await temTexto("Bloco · Bi-set")) && (await temTexto("2 exercícios")), "menu mostra o bloco com o método e a quantidade");
    await foto("menu-blocos");
    await ev(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))`);
    await dormir(500);
    await clicarTexto("Feito: Puxada frontal");
    await dormir(500);
    confere(await temTexto("Feito: Remada baixa"), "avança sozinho para o próximo exercício");
  });
  if (erros.some(ruido)) console.log(erros.filter(ruido).slice(0, 4));
  confere(!erros.some(ruido), "sem erros de console");
}
{
  const { erros } = await sessao(`${base}?demo=aluno&ir=/aluno/treino&tema=escuro`, async ({ ev, clicarTexto, esperarTexto, foto }) => {
    await esperarTexto("Exercícios de hoje", 12000);
    // o treino é uma linha da lista "Seus treinos": tocar nela já começa a sessão
    await ev(`[...document.querySelectorAll('button')].find((b) => b.innerText.split('\\n')[0].trim() === 'C' && b.innerText.includes('exercícios')).click()`);
    await dormir(700);
    if (await ev(`document.body.innerText.toLowerCase().includes('trocar de treino?')`)) await clicarTexto('Trocar e começar');
    await dormir(2400);
    const n4 = await ev(`document.querySelectorAll('[role="tablist"] [role="tab"]').length`);
    confere(n4 === 4, `circuito de 4: quatro abas (${n4})`);
    await foto("bloco-4-cards");
  });
  if (erros.some(ruido)) console.log(erros.filter(ruido).slice(0, 4));
}

console.log(falhas ? `${falhas} falha(s)` : "Tudo certo");
process.exit(falhas ? 1 : 0);
