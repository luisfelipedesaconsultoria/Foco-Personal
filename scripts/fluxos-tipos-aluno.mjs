// Prova dos tipos de aluno (presencial, consultoria, avulso) no modo demonstração: cada tipo se comporta do seu jeito.
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-tipos-aluno.mjs [pasta-de-fotos]
// Alunos da demonstração: Rebeca (consultoria, com uma aula avulsa hoje), João e Paulo (presencial), Marina (consultoria), Sofia (avulso, 1 aula de saldo).
import { sessao, dormir, trazerDecisao, textoDoCartao } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);
const caminho = (ev) => ev(`location.pathname`);
const existe = (ev, seletor) => ev(`!!document.querySelector(${JSON.stringify(seletor)})`);
// Clica no dia do calendário (daqui a `n` dias).
const irParaDia = (ev, n) =>
  ev(`(() => { const d = new Date(); d.setDate(d.getDate() + (${n})); const alvo = String(d.getDate()); const cs = [...document.querySelectorAll('[role=gridcell]')].filter((c) => c.innerText.trim().split('\\n')[0] === alvo); const c = cs.find((x) => !x.className.includes('opacity-35')) || cs[0]; if (!c) return null; c.click(); return d.getDay(); })()`);
const textos = (ev, seletor) => ev(`[...document.querySelectorAll(${JSON.stringify(seletor)})].map((e) => e.innerText.trim()).join("|")`);

console.log("Personal: lista de alunos com os três tipos");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/alunos&tema=escuro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    await esperarTexto("Sofia Lima", 12000);
    for (const t of ["Presencial2", "Consultoria2", "Avulso1"]) confere(await temTexto(t.replace(/\d+$/, "")) , `filtro ${t.replace(/\d+$/, "")} existe`);
    confere(!(await temTexto("Online")) || (await ev(`!document.querySelector('[role=tablist]')?.innerText.includes("Online")`)), "o filtro Online virou Consultoria");
    const nomes = await textos(ev, '[data-testid="modalidade"]');
    confere(nomes.includes("Avulso") && nomes.includes("Consultoria") && nomes.includes("Presencial"), `a linha de cada aluno diz o tipo (${nomes})`);
    // Presença: só presencial ou quem tem aula contratada hoje.
    confere(await existe(ev, 'button[aria-label^="Marcar presença de João Pedro"]'), "presencial (João) tem o quadrado de presença");
    confere(await existe(ev, 'button[aria-label^="Marcar presença de Sofia Lima"]'), "avulso com aula hoje (Sofia) tem o quadrado de presença");
    confere(await existe(ev, 'button[aria-label^="Marcar presença de Rebeca Vaz"]') || (await existe(ev, 'button[aria-label^="Rebeca Vaz presente"]')), "consultoria com aula avulsa hoje (Rebeca) tem o quadrado de presença");
    confere(!(await existe(ev, 'button[aria-label*="presença de Marina Costa"]')) && !(await existe(ev, 'button[aria-label^="Marina Costa presente"]')), "consultoria sem aula hoje (Marina) NÃO tem presença");
    await foto("tipos-lista");
    await clicarTexto("Avulso", { seletor: '[role=tab], [role=tablist] button' });
    await dormir(500);
    confere((await temTexto("Sofia Lima")) && !(await temTexto("João Pedro")), "filtro Avulso lista só a Sofia");
    confere(await temTexto("1 aula de saldo"), "o avulso mostra o saldo de aulas em vez de 'sem treinar'");
    confere(!(await temTexto("sem treinar")), "avulso nunca aparece como 'sem treinar'");
    await clicarTexto("Mudar o tipo de vários alunos");
    await esperarTexto("Quem muda", 4000);
    confere(await existe(ev, '[data-testid="seletor-tipo-aluno"]'), "mudança em lote abre com os três tipos");
    await foto("tipos-lote");
  });
  confere(erros.filter(ruido).length === 0, `sem erros no console (${erros.filter(ruido).slice(0, 2).join(" | ")})`);
}

console.log("Personal: ficha de cada tipo mostra só as ações que fazem sentido");
{
  const ficha = async (nome, roteiro) => {
    const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/alunos&tema=escuro`, async (ctx) => {
      await ctx.esperarTexto(nome, 12000);
      await ctx.clicarTexto(nome, { seletor: "[role=button]" });
      await ctx.esperarTexto("Resumo", 8000);
      await dormir(600);
      await roteiro(ctx);
    });
    confere(erros.filter(ruido).length === 0, `${nome}: sem erros no console (${erros.filter(ruido).slice(0, 2).join(" | ")})`);
  };
  await ficha("João Pedro", async ({ ev, temTexto }) => {
    confere(await existe(ev, '[data-testid="atender-agora"]'), "presencial: tem 'Atender agora'");
    confere(await existe(ev, '[data-testid="cobrar-deste-aluno"]'), "presencial: tem 'Cobrar este aluno' (mensalidade)");
    confere((await ev(`document.querySelector('[data-testid="tipo-do-aluno"]')?.innerText`))?.startsWith("Presencial"), "o topo da ficha diz Presencial");
  });
  await ficha("Marina Costa", async ({ ev }) => {
    confere(!(await existe(ev, '[data-testid="atender-agora"]')), "consultoria sem aula hoje: NÃO tem 'Atender agora' (sem presença)");
    confere(await existe(ev, '[data-testid="cobrar-deste-aluno"]'), "consultoria: tem mensalidade");
    confere((await ev(`document.querySelector('[data-testid="tipo-do-aluno"]')?.innerText`))?.startsWith("Consultoria"), "o topo da ficha diz Consultoria");
  });
  await ficha("Rebeca Vaz", async ({ ev }) => {
    confere(await existe(ev, '[data-testid="atender-agora"]'), "consultoria COM aula avulsa hoje: entra na lógica presencial só para essa aula");
    confere((await ev(`document.querySelector('[data-testid="atender-agora"]')?.innerText`))?.includes("aula de hoje"), "e o botão diz 'Atender a aula de hoje', não 'presencial'");
  });
  await ficha("Sofia Lima", async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    confere(!(await existe(ev, '[data-testid="cobrar-deste-aluno"]')) && (await existe(ev, '[data-testid="vender-deste-aluno"]')), "avulso: 'Vender aula ou pacote' no lugar de 'Cobrar este aluno'");
    confere(await temTexto("Saldo: 1 aula"), "avulso: o saldo de aulas aparece na ação");
    await foto("tipos-ficha-avulso");
    await clicarTexto("Cobrança", { seletor: "[role=tab], button" });
    await dormir(500);
    confere((await existe(ev, '[data-testid="cobranca-avulso"]')) && (await temTexto("não tem mensalidade")), "aba Cobrança do avulso não tem mensalidade nem plano recorrente");
    confere(!(await temTexto("Plano de cobrança")), "sem 'Plano de cobrança' para o avulso");
  });
}

console.log("Personal: mudar o tipo guarda o histórico");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/alunos&tema=escuro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    await esperarTexto("Marina Costa", 12000);
    await clicarTexto("Marina Costa", { seletor: "[role=button]" });
    await esperarTexto("Resumo", 8000);
    await dormir(500);
    await clicarTexto("Tipo: Consultoria");
    await esperarTexto("tipo de partida", 5000);
    confere(await existe(ev, '[data-testid="historico-tipo"]'), "abre o tipo com a linha do tempo");
    await clicarTexto("Presencial", { seletor: '[role=radio]' });
    await ev(`(() => { const i = document.querySelector('input[aria-label^="Motivo"]'); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(i, 'Passou a treinar na academia'); i.dispatchEvent(new Event('input', { bubbles: true })); })()`);
    await foto("tipos-mudar");
    await clicarTexto("Mudar para presencial");
    await dormir(1200);
    confere((await ev(`document.querySelector('[data-testid="tipo-do-aluno"]')?.innerText`))?.startsWith("Presencial"), "Marina agora é presencial");
    confere(await existe(ev, '[data-testid="atender-agora"]'), "e ganhou 'Atender agora' (presença vale para presencial)");
    await clicarTexto("Tipo: Presencial");
    await esperarTexto("Consultoria → Presencial", 4000);
    confere((await temTexto("Consultoria → Presencial")) && (await temTexto("Passou a treinar na academia")), "o histórico guarda de → para, data, origem e motivo");
    confere(await temTexto("tipo de partida"), "e o tipo de partida continua lá (nada se perde)");
  });
  confere(erros.filter(ruido).length === 0, `sem erros no console (${erros.filter(ruido).slice(0, 2).join(" | ")})`);
}

console.log("Personal: agenda — cada tipo tem o seu compromisso");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/agenda&tema=escuro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    await esperarTexto("Agenda", 12000);
    await dormir(800);
    await clicarTexto("Marcar", { seletor: "button" });
    const abriu = await esperarTexto("O que você quer marcar?", 4000);
    confere(abriu, "abre o Marcar da agenda");
    confere((await temTexto("Sessão de consultoria")) && (await temTexto("Aula avulsa")) && (await temTexto("Atendimento")), "oferece atendimento, sessão de consultoria e aula avulsa");
    await foto("tipos-agenda-marcar");
    await clicarTexto("Sessão de consultoria", { seletor: '[data-testid="marcar-sessao"]' });
    await esperarTexto("Escolha o aluno", 4000);
    const sessaoAlunos = await textos(ev, 'select[aria-label="Aluno"] option');
    confere(sessaoAlunos.includes("Rebeca") && sessaoAlunos.includes("Marina") && !sessaoAlunos.includes("João") && !sessaoAlunos.includes("Paulo") && !sessaoAlunos.includes("Sofia"), `sessão: só aluno de consultoria (${sessaoAlunos})`);
    await clicarTexto("Trocar", { seletor: '[data-testid="marcar-trocar-tipo"]' });
    await clicarTexto("Atendimento", { seletor: '[data-testid="marcar-atendimento"]' });
    await esperarTexto("Escolha o aluno", 4000);
    const atendAlunos = await textos(ev, 'select[aria-label="Aluno"] option');
    confere(atendAlunos.includes("João") && atendAlunos.includes("Paulo") && !atendAlunos.includes("Rebeca") && !atendAlunos.includes("Marina") && !atendAlunos.includes("Sofia"), `atendimento: só aluno presencial (${atendAlunos})`);
    await clicarTexto("Trocar", { seletor: '[data-testid="marcar-trocar-tipo"]' });
    await clicarTexto("Aula avulsa", { seletor: '[data-testid="marcar-aula"]' });
    await esperarTexto("Escolha o aluno", 4000);
    const aulaAlunos = await textos(ev, 'select[aria-label="Aluno"] option');
    confere(aulaAlunos.includes("Sofia") && aulaAlunos.includes("Rebeca") && aulaAlunos.includes("João"), `aula avulsa: qualquer tipo (${aulaAlunos})`);
  });
  confere(erros.filter(ruido).length === 0, `sem erros no console (${erros.filter(ruido).slice(0, 2).join(" | ")})`);
}

console.log("Personal: atenção respeita o tipo");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador?fila=1")}&tema=escuro`, async ({ ev, esperarTexto, foto }) => {
    await esperarTexto("Fila de decisões", 12000);
    await dormir(900);
    const grupo = '[role="group"][aria-label="Filtrar por tipo de aluno"]';
    const filtros = await ev(`[...document.querySelectorAll('${grupo} button')].map((t) => t.innerText.replace(/\\s+/g, ' ')).join('|')`);
    confere(filtros.includes("Consultoria") && filtros.includes("Avulso") && filtros.includes("Presencial"), `a fila filtra por Presencial, Consultoria e Avulso (${filtros})`);
    await ev(`[...document.querySelectorAll('${grupo} button')].find((b) => b.innerText.startsWith('Avulso')).click()`);
    await dormir(400);
    confere(await ev(`[...document.querySelectorAll('[data-testid="fila-item"]')].some((b) => b.innerText.includes('Sofia Lima'))`), "avulso com pacote acabando aparece na fila");
    await foto("tipos-fila");
    confere(await trazerDecisao(ev, "Sofia Lima"), "e vira o cartão da vez");
    const cartaoSofia = await textoDoCartao(ev);
    confere(/aulas? restantes?|de saldo/i.test(cartaoSofia), "com o motivo certo (saldo de aulas)");
    confere(!/sumiu|sem treinar|faltas|Sem atividade|Sem treino/i.test(cartaoSofia), `e sem sinal de presencial (${cartaoSofia.replace(/\n/g, " / ")})`);
  });
  confere(erros.filter(ruido).length === 0, `sem erros no console (${erros.filter(ruido).slice(0, 2).join(" | ")})`);
}

console.log("Personal: regras por tipo e avisos que não se aplicam");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/regras&tema=escuro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    await esperarTexto("Regras por tipo de aluno", 12000);
    await clicarTexto("Regras por tipo de aluno");
    await esperarTexto("Escolha o tipo", 4000);
    await clicarTexto("Avulso", { seletor: '[data-testid="regras-tipo-avulso"]' });
    await dormir(400);
    confere(await existe(ev, '[data-testid="avisos-nao-se-aplicam"]'), "avulso: lista os avisos que não se aplicam");
    confere((await temTexto("lembretes de pagamento")) && !(await existe(ev, '#pt-bloqueio-avulso')), "sem lembrete de pagamento nem bloqueio por mensalidade para o avulso");
    await clicarTexto("Presencial", { seletor: '[data-testid="regras-tipo-presencial"]' });
    await dormir(400);
    confere(await existe(ev, '#pt-bloqueio-presencial') && (await existe(ev, '#pt-falta-presencial')), "presencial: tem bloqueio e faltas e reposição");
    await foto("tipos-regras");
  });
  confere(erros.filter(ruido).length === 0, `sem erros no console (${erros.filter(ruido).slice(0, 2).join(" | ")})`);
}

console.log("Aluno (consultoria com aula avulsa hoje): sessão e aula avulsa se comportam diferente");
{
  const { erros } = await sessao(`${base}?demo=aluno&ir=/aluno/agenda&tema=escuro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    await esperarTexto("Cheguei", 12000);
    confere(await temTexto("Cheguei"), "consultoria com aula avulsa hoje vê 'Cheguei'");
    // próxima segunda ou quarta (a série semanal da sessão na demonstração) a pelo menos 3 dias
    let achou = 3;
    for (const n of [3, 4, 5, 6, 7, 8, 9]) {
      const dow = await ev(`new Date(Date.now() + ${n} * 86400000).getDay()`);
      if (dow === 1 || dow === 3) { achou = n; break; }
    }
    await irParaDia(ev, achou);
    await dormir(700);
    await clicarTexto("Sessão de consultoria", { seletor: "li button" });
    await esperarTexto("Não vou poder ir", 4000);
    confere(await temTexto("não tem prazo de reposição"), "sessão: sem prazo nem crédito de reposição");
    confere(!(await temTexto("a aula vira reposição")), "sessão: não promete reposição");
    await foto("tipos-aluno-sessao");
  });
  confere(erros.filter(ruido).length === 0, `sem erros no console (${erros.filter(ruido).slice(0, 2).join(" | ")})`);
}

console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo.");
process.exit(falhas ? 1 : 0);
