// Tutorial do sistema: personal (Mais → Tutorial) e aluno (Conta → Como usar o app).
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-tutorial.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);
const preencher = (ev, rotulo, valor) =>
  ev(`(() => { const el = document.querySelector('[aria-label="${rotulo}"]'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, ${JSON.stringify(valor)}); el.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
const grupos = (ev) => ev(`[...document.querySelectorAll('[data-testid^="tutorial-grupo-"]')].map((g) => g.getAttribute('data-testid').replace('tutorial-grupo-', ''))`);
const itens = (ev) => ev(`document.querySelectorAll('[data-testid="tutorial-item"]').length`);

console.log("Personal: Mais → Ajuda (o Tutorial)");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/mais&tema=escuro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    confere(await esperarTexto("Ajuda", 12000), "Mais tem o atalho Ajuda");
    await foto("mais-ajuda");
    await clicarTexto("Ajuda");
    await dormir(800);
    confere((await ev(`location.pathname`)) === "/treinador/tutorial", "abre a tela do tutorial");
    confere(await esperarTexto("Como usar o Foco Personal", 10000), "com o título e a introdução");
    const g = await grupos(ev);
    confere(["menu", "hoje", "agenda", "alunos"].every((x) => g.includes(x)), `grupos do menu principal (${g.length} no total)`);
    confere((await itens(ev)) >= 4, "o primeiro grupo já vem aberto, com os itens do menu");
    confere((await temTexto("Hoje")) && (await temTexto("Agenda")) && (await temTexto("Alunos")) && (await temTexto("Ação")) && (await temTexto("Negócio")), "explica Hoje, Alunos, Ação, Agenda e Negócio");
    await foto("tutorial-personal");
    // abrir um grupo
    await ev(`document.querySelector('[data-testid="tutorial-grupo-agenda"] button').click()`);
    await dormir(400);
    confere((await temTexto("Marcar: o que você quer marcar?")) && (await temTexto("Evento")), "grupo Agenda explica os tipos do Marcar");
    // busca sem acento e com acento
    await preencher(ev, "Buscar no tutorial", "avaliacao");
    await dormir(400);
    confere((await itens(ev)) >= 2 && (await temTexto("Avaliação física")), "a busca acha 'avaliação' mesmo sem o acento");
    await preencher(ev, "Buscar no tutorial", "bracelete");
    await dormir(400);
    confere((await temTexto("Bracelete no atendimento")) && (await temTexto("Bluefy")), "a busca acha o bracelete e cita o Bluefy");
    await preencher(ev, "Buscar no tutorial", "zzzxxx");
    await dormir(400);
    confere(await temTexto("Nada encontrado"), "busca sem resultado avisa");
    await preencher(ev, "Buscar no tutorial", "evento");
    await dormir(400);
    await foto("tutorial-busca");
    // Abrir leva à tela
    await preencher(ev, "Buscar no tutorial", "Financeiro");
    await dormir(400);
    await ev(`[...document.querySelectorAll('[data-testid="tutorial-item"] button')].find((b) => /Abrir/.test(b.innerText))?.click()`);
    await dormir(1000);
    confere((await ev(`location.pathname`)).startsWith("/treinador/"), `Abrir leva à tela (${await ev(`location.pathname`)})`);
  });
  confere(erros.filter(ruido).length === 0, `sem erros de console${erros.filter(ruido).length ? ": " + erros.filter(ruido)[0] : ""}`);
}

console.log("Personal: todas as telas do tutorial existem");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/tutorial&tema=escuro`, async ({ ev, esperarTexto }) => {
    await esperarTexto("Como usar o Foco Personal", 12000);
    const rotas = await ev(`(async () => { const mod = await import('/src/lib/tutorial.js'); return [...new Set(mod.TUTORIAL_PERSONAL.grupos.flatMap((g) => g.itens.map((i) => i.rota)).filter(Boolean))]; })()`);
    confere(rotas.length >= 15, `${rotas.length} telas ligadas ao tutorial do personal`);
    const validas = ["/treinador", "/treinador/contabilidade", "/treinador/vender", "/treinador/avaliacao-avulsa", "/treinador/suporte", "/treinador/agenda", "/treinador/alunos", "/treinador/negocio", "/treinador/negocio?sumindo=1", "/treinador?fila=1", "/treinador/mais", "/treinador/atencao", "/treinador/convidar", "/treinador/combinados", "/treinador/retencao", "/treinador/notificacao", "/treinador/pagina", "/treinador/financeiro", "/treinador/caixa", "/treinador/comunicar", "/treinador/treinos", "/treinador/modelos", "/treinador/recados", "/treinador/videos", "/treinador/publicar-relatorio", "/treinador/cardio", "/treinador/automacoes", "/treinador/perfil", "/treinador/alunos/novo", "/treinador/alunos?presenca=1", "/treinador/dicas", "/treinador/tutorial", "/treinador/tutorial?aba=marketing", "/treinador/mensagens", "/treinador/regras", "/treinador/mensagens?tipo=videos", "/treinador/mensagens?aba=enviar&formato=aviso", "/treinador/mensagens?aba=enviar&formato=dica", "/treinador/mensagens?aba=enviar&formato=video", "/treinador/mensagens?aba=enviar&formato=relatorio", "/treinador/regras?aba=avisos"];
    const fora = rotas.filter((r) => !validas.includes(r));
    confere(fora.length === 0, `todas apontam para rotas que existem${fora.length ? ": " + fora.join(", ") : ""}`);
  });
  confere(erros.filter(ruido).length === 0, "sem erros de console");
}

console.log("Personal: guia Marketing e vendas (Ajuda → segunda guia)");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/tutorial")}&tema=escuro`, async ({ ev, esperarTexto, temTexto, foto }) => {
    confere(await esperarTexto("Marketing e vendas", 12000), "a Ajuda tem a guia Marketing e vendas");
    await ev(`document.querySelector('[data-testid="tutorial-aba-marketing"]').click()`);
    await dormir(900);
    confere((await ev(`location.search`)) === "?aba=marketing", "abre o tutorial já na guia Marketing e vendas");
    confere((await ev(`document.querySelector('[data-testid="tutorial-aba-marketing"]')?.getAttribute('aria-selected')`)) === "true", "a guia Marketing e vendas fica selecionada");
    const g = await grupos(ev);
    confere(["caminho", "atrair", "converter", "produtos", "valor", "reter", "indicar", "rotina", "mensagens"].every((x) => g.includes(x)), `grupos do guia (${g.length} no total)`);
    await foto("tutorial-marketing");
    await preencher(ev, "Buscar no tutorial", "avaliacao avulsa");
    await dormir(400);
    confere((await itens(ev)) >= 1 && (await temTexto("Como rende")), "a busca acha a avaliação como produto e mostra 'Como rende'");
    await preencher(ev, "Buscar no tutorial", "");
    await dormir(300);
    await ev(`document.querySelector('[data-testid="tutorial-grupo-mensagens"] button').click()`);
    await dormir(400);
    confere(await ev(`!!document.querySelector('[data-testid="tutorial-mensagem"] button')`), "as mensagens prontas têm botão de copiar");
    await foto("tutorial-marketing-mensagens");
    await ev(`document.querySelector('[data-testid="tutorial-aba-uso"]').click()`);
    await dormir(500);
    confere(await temTexto("Como usar o Foco Personal"), "a outra guia volta para Como usar");
  });
  confere(erros.filter(ruido).length === 0, `sem erros de console${erros.filter(ruido).length ? ": " + erros.filter(ruido)[0] : ""}`);
}

console.log("Aluno: Conta → Como usar o app");
{
  const { erros } = await sessao(`${base}?demo=aluno&ir=/aluno/perfil&tema=escuro`, async ({ ev, esperarTexto, temTexto, foto }) => {
    confere(await esperarTexto("Como usar o app", 12000), "Conta tem o atalho Como usar o app");
    await ev(`document.querySelector('[data-testid="abrir-tutorial"]').click()`);
    await dormir(800);
    confere((await ev(`location.pathname`)) === "/aluno/tutorial", "abre o tutorial do aluno");
    confere((await temTexto("Início")) && (await temTexto("Treino")) && (await temTexto("Evolução")) && (await temTexto("Conta")), "explica os quatro menus");
    await foto("tutorial-aluno");
    await preencher(ev, "Buscar no tutorial", "bracelete");
    await dormir(400);
    confere((await temTexto("Bracelete de batimento")) && (await temTexto("Bluefy")), "busca acha o bracelete e cita o Bluefy, Chrome ou computador");
    await preencher(ev, "Buscar no tutorial", "evento");
    await dormir(400);
    confere(await temTexto("Os eventos que seu personal marcou"), "o tutorial do aluno explica os eventos");
    await ev(`[...document.querySelectorAll('[data-testid="tutorial-item"] button')].find((b) => /Abrir/.test(b.innerText))?.click()`);
    await dormir(1000);
    confere((await ev(`location.pathname`)).startsWith("/aluno"), "Abrir leva à tela do aluno");
    const aluno = await ev(`(async () => { const m = await import('/src/lib/tutorial.js'); return [...new Set(m.TUTORIAL_ALUNO.grupos.flatMap((g) => g.itens.map((i) => i.rota)).filter(Boolean))]; })()`);
    const validas = ["/aluno", "/aluno/treino", "/aluno/avaliacao", "/aluno/perfil", "/aluno/agenda", "/aluno/avisos", "/aluno/checkin", "/aluno/pagamentos", "/aluno/mensagens", "/aluno/cardio", "/aluno/corrida", "/aluno/videos", "/aluno/avaliacao?aba=avaliacoes", "/aluno/avaliacao?aba=corpo", "/aluno/avaliacao?aba=treinos", "/aluno/avaliacao?aba=conquistas", "/aluno/dicas", "/aluno/diagnostico", "/aluno/testes", "/aluno?checkin=1"];
    confere(aluno.every((r) => validas.includes(r)), "todas as telas do tutorial do aluno existem");
  });
  confere(erros.filter(ruido).length === 0, `sem erros de console${erros.filter(ruido).length ? ": " + erros.filter(ruido)[0] : ""}`);
}

console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo");
process.exit(falhas ? 1 : 0);
