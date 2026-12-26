// Regras e combinados, falta e reposição (modo demonstração).
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-regras.mjs [pasta-de-fotos]
import { sessao, dormir, trazerDecisao, textoDoCartao } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);
const caminho = (ev) => ev(`location.pathname`);
const interruptor = (ev, rotulo) => ev(`document.querySelector('button[role="switch"][aria-label=${JSON.stringify(rotulo)}]')?.getAttribute('aria-checked')`);
// Clica no dia do calendário (daqui a `n` dias, negativo = atrás) e devolve a data escolhida.
const irParaDia = (ev, n) =>
  ev(`(() => { const d = new Date(); d.setDate(d.getDate() + (${n})); const alvo = String(d.getDate()); const cs = [...document.querySelectorAll('[role=gridcell]')].filter((c) => c.innerText.trim().split('\\n')[0] === alvo); const c = cs.find((x) => !x.className.includes('opacity-35')) || cs[0]; if (!c) return null; c.click(); return d.getDay(); })()`);

console.log("Personal: Regras e combinados (padrão para todos)");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/mais&tema=escuro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    await esperarTexto("Regras e avisos automáticos", 12000);
    confere(await temTexto("Regras e avisos automáticos"), "Negócio mostra o atalho Regras e avisos automáticos");
    await clicarTexto("Regras e avisos automáticos", { seletor: "button" });
    await dormir(1200);
    confere((await caminho(ev)) === "/treinador/regras", "abre a tela de regras");
    for (const t of ["Mensalidade em atraso", "Faltas e reposição", "Níveis, XP e conquistas", "Avisos automáticos", "você decide quais valem"]) confere(await temTexto(t), `tela: ${t}`);
    await foto("regras-personal");

    confere((await interruptor(ev, "Pausar o treino quando a mensalidade atrasar")) === "true", "bloqueio por atraso vem ligado");
    await ev(`document.querySelector('button[role="switch"][aria-label="Pausar o treino quando a mensalidade atrasar"]').click()`);
    await dormir(600);
    confere((await interruptor(ev, "Pausar o treino quando a mensalidade atrasar")) === "false", "o personal desliga o bloqueio de uma vez");
    confere(!(await temTexto("Tolerância depois do vencimento")), "desligado: as opções de tolerância somem");
    confere(await temTexto("Desligado: o aluno nunca perde o acesso por atraso"), "o resumo diz o que acontece");
    await ev(`document.querySelector('button[role="switch"][aria-label="Pausar o treino quando a mensalidade atrasar"]').click()`);
    await dormir(600);

    confere((await interruptor(ev, "Usar faltas e reposição")) === "true", "faltas e reposição ligadas (demo)");
    confere((await temTexto("Quanto antes o aluno precisa avisar")) && (await temTexto("Prazo para repor a aula")) && (await temTexto("Se o aluno avisar tarde")), "as três escolhas da regra aparecem");
    await clicarTexto("2 dias antes", { seletor: "button" });
    await dormir(500);
    confere(await temTexto("Aviso 2 dias antes."), "escolher a antecedência confirma na tela");
    await ev(`document.querySelector('button[role="switch"][aria-label="Usar faltas e reposição"]').click()`);
    await dormir(600);
    confere(!(await temTexto("Prazo para repor a aula")), "desligar esconde as opções de falta");
  });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Personal: combinados de um aluno");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/alunos/demo-1?aba=combinados")}&tema=escuro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    await esperarTexto("Avisos automáticos para ele", 12000);
    for (const t of ["Mensalidade em atraso", "Faltas e reposição", "Níveis, XP e conquistas", "Como no geral", "Ligado só para ele", "Desligado para ele", "Rebeca lê em"]) confere(await temTexto(t), `aba Combinados: ${t}`);
    confere(await temTexto("Se não puder ir, avise pelo app"), "mostra o texto que o aluno lê");
    await foto("regras-aluno-personal");
    await ev(`[...document.querySelectorAll('[aria-label="Bloqueio por atraso para este aluno"] button')].find((b) => b.innerText.includes('Desligado para ele')).click()`);
    await dormir(600);
    confere(await temTexto("Bloqueio desligado para ele."), "desligar o bloqueio só para este aluno");
    await ev(`(() => { const s = document.getElementById('aviso-pagamento'); const nativo = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set; nativo.call(s, 'false'); s.dispatchEvent(new Event('change', { bubbles: true })); })()`);
    await dormir(600);
    confere(await temTexto("Lembretes de pagamento: desligado para ele."), "desligar um aviso automático só para este aluno");
  });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Personal: reposição na fila e na agenda");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador?fila=1")}&tema=escuro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    await esperarTexto("Fila de decisões", 12000);
    await dormir(800);
    const marcar = `[...document.querySelectorAll('[data-testid="decisao"] button')].find((b) => b.innerText.trim() === 'Marcar reposição')`;
    let cartaoComReposicao = false;
    for (const t of ["Reposição", "Ciclo terminou", "Pagamento", "Faltas", "Aniversário"]) {
      if ((await trazerDecisao(ev, "Rebeca Vaz", t)) && (await ev(`!!${marcar}`))) { cartaoComReposicao = true; break; }
    }
    confere(cartaoComReposicao, "o cartão da Rebeca tem o botão Marcar reposição");
    confere(/reposição|reposições/i.test(await textoDoCartao(ev)) && /vence em 11 dias/.test(await textoDoCartao(ev)), "o cartão mostra a reposição e o prazo");
    await foto("fila-reposicao");
    await ev(`${marcar}.click()`);
    await esperarTexto("Reposições de Rebeca", 4000);
    confere(await temTexto("Avisou a tempo"), "lista a aula que ela desmarcou");
    await ev(`[...document.querySelectorAll('[role=dialog] button')].find((b) => b.innerText.trim().toLowerCase() === "marcar").click()`);
    await esperarTexto("Duração", 3000);
    await dormir(400);
    await ev(`[...document.querySelectorAll('[role=dialog] button')].filter((b) => b.innerText.trim().toLowerCase() === "marcar reposição").pop().click()`);
    await dormir(800);
    confere(await temTexto("Reposição marcada. O aluno foi avisado."), "marca o novo horário");
  });
  confere(!erros.some(ruido), "sem erros de console");

  const r2 = await sessao(`${base}?demo=treinador&ir=/treinador/agenda&tema=escuro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    await esperarTexto("Agenda", 12000);
    await irParaDia(ev, -2);
    await dormir(600);
    confere(await temTexto("aluno desmarcou"), "o calendário marca a aula que o aluno desmarcou");
    await clicarTexto("aluno desmarcou", { seletor: "li button" });
    await esperarTexto("Falta e reposição", 3000);
    confere((await temTexto("O aluno desmarcou a tempo.")) && (await temTexto("Pode repor até")), "a ficha da aula mostra o prazo");
    confere((await temTexto("Marcar reposição")) && (await temTexto("Cobrar a aula (sem reposição)")) && (await temTexto("Desfazer o registro")), "o personal decide: repor, cobrar ou desfazer");
    await foto("agenda-falta-personal");
    await clicarTexto("Cobrar a aula", { seletor: "[role=dialog] button" });
    await dormir(600);
    confere(await temTexto("A aula passa a ser considerada dada."), "cobrar a aula confirma na tela");
  });
  confere(!r2.erros.some(ruido), "agenda: sem erros de console");
}

console.log("Aluno: combinados e aviso de falta");
{
  const { erros } = await sessao(`${base}?demo=aluno&ir=/aluno/perfil&tema=escuro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    await esperarTexto("Combinados com seu personal", 12000);
    confere((await temTexto("Mensalidade")) && (await temTexto("Faltas e reposição")) && (await temTexto("Se não puder ir, avise pelo app")), "o aluno lê o que foi combinado");
    await foto("combinados-aluno");
  });
  confere(!erros.some(ruido), "perfil: sem erros de console");

  const r2 = await sessao(`${base}?demo=aluno&ir=/aluno/agenda&tema=escuro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    await esperarTexto("Cheguei", 12000);
    // próxima segunda ou quarta (a série semanal da demonstração) a pelo menos 3 dias
    let achou = null;
    for (const n of [3, 4, 5, 6, 7, 8, 9]) {
      const dow = await ev(`new Date(Date.now() + ${n} * 86400000).getDay()`);
      if (dow === 1 || dow === 3) { achou = n; break; }
    }
    await irParaDia(ev, achou);
    await dormir(700);
    await clicarTexto("Sessão de consultoria", { seletor: "li button" });
    await esperarTexto("Não vou poder ir", 3000);
    // A demonstração do aluno é de consultoria: a sessão não gera reposição (o texto de aula com reposição, do presencial, é conferido nos testes do servidor e no fluxo de tipos de aluno).
    confere(await temTexto("não tem prazo de reposição"), "mostra o que acontece antes de avisar");
    await foto("agenda-falta-aluno");
    await clicarTexto("Não vou poder ir", { seletor: "[role=dialog] button" });
    await dormir(700);
    confere(await temTexto("Aviso enviado"), "o aluno avisa que não vai");

    await irParaDia(ev, -2);
    await dormir(700);
    await clicarTexto("aluno desmarcou", { seletor: "li button" });
    await esperarTexto("Você avisou que não vai.", 3000);
    confere(await temTexto("combine o novo horário com seu personal"), "a aula desmarcada mostra o prazo da reposição");
  });
  confere(!r2.erros.some(ruido), "agenda do aluno: sem erros de console");
}

console.log(falhas ? `${falhas} falha(s)` : "Tudo certo");
process.exit(falhas ? 1 : 0);
