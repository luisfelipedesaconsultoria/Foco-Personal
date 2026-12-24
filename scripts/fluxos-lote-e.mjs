// Lote E (modo demonstração): peças fechadas e governança do design: abas únicas com teclado, folha e confirmação padronizadas,
// confete domesticado, Financeiro com total herói, menu lateral do admin, aluno centrado sem moldura e a vitrine de componentes.
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-lote-e.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);
const tecla = (ev, chave) => ev(`document.querySelector('[role="tab"][aria-selected="true"]').dispatchEvent(new KeyboardEvent('keydown', { key: ${JSON.stringify(chave)}, bubbles: true }))`);
const selecionada = (ev) => ev(`document.querySelector('[role="tab"][aria-selected="true"]')?.innerText.trim().replace(/\\s+/g, ' ')`);

console.log("Abas: um componente só, com teclado");
for (const tema of ["escuro", "claro"]) {
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/alunos&tema=${tema}`, async ({ ev, esperarTexto }) => {
    confere(await esperarTexto("Todos", 12000), `(${tema}) Alunos abre`);
    const n = await ev(`document.querySelectorAll('[role="tablist"] [role="tab"]').length`);
    confere(n >= 2 && n <= 5, `(${tema}) no máximo 5 abas (${n})`);
    const roving = await ev(`[...document.querySelectorAll('[role="tablist"] [role="tab"]')].filter((b) => b.tabIndex === 0).length`);
    confere(roving === 1, `(${tema}) só a aba ativa entra na ordem do Tab (${roving})`);
    const antes = await selecionada(ev);
    await tecla(ev, "ArrowRight");
    await dormir(500);
    const depois = await selecionada(ev);
    confere(depois && depois !== antes, `(${tema}) seta para a direita troca de aba (${antes} → ${depois})`);
    await tecla(ev, "Home");
    await dormir(400);
    confere((await selecionada(ev)) === antes, `(${tema}) Home volta à primeira (${await selecionada(ev)})`);
    const nome = await ev(`document.querySelector('[role="tab"][aria-label*=","]')?.getAttribute('aria-label') || ''`);
    confere(/, \d+$/.test(nome), `(${tema}) a contagem entra no nome acessível da aba (${nome})`);
  });
  confere(erros.filter(ruido).length === 0, `(${tema}) sem erros de console`);
}

console.log("Vitrine de componentes: folha, confirmação e confete");
{
  const { erros } = await sessao(`${base}dev/componentes`, async ({ ev, esperarTexto, clicarTexto, foto }) => {
    confere(await esperarTexto("Peças fechadas", 12000), "a vitrine abre (rota só de desenvolvimento)");
    for (const t of ["Primário (54 px)", "Secundário (50 px)", "Contorno (48 px)", "Destrutivo (só em confirmação)", "Pequeno", "Chip ativo", "Cartão-herói", "Selo"]) {
      confere(await ev(`document.body.innerText.includes(${JSON.stringify(t)})`), `vitrine mostra ${t}`);
    }
    await foto("vitrine-escuro");
    await clicarTexto("Claro", { seletor: "button" });
    await dormir(400);
    confere((await ev(`document.documentElement.getAttribute('data-tema')`)) === "claro", "a vitrine troca de tema");
    await foto("vitrine-claro");
    await clicarTexto("Azul", { seletor: "button" });
    await dormir(300);
    confere((await ev(`getComputedStyle(document.documentElement).getPropertyValue('--cor-marca').trim()`)) !== "", "a vitrine troca de marca");
    await ev(`(() => { const b = [...document.querySelectorAll('button')].find((x) => x.innerText.trim() === 'Confirmação'); b.focus(); b.click(); })()`);
    await dormir(700);
    confere(await ev(`!!document.querySelector('[role=dialog] h2')`), "o título da folha é um heading");
    confere(await ev(`document.querySelector('[role=dialog]').innerText.includes('Excluir treino') && document.querySelector('[role=dialog]').innerText.includes('Cancelar')`), "a confirmação tem confirmar e cancelar");
    await ev(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))`);
    await dormir(700);
    confere(!(await ev(`!!document.querySelector('[role=dialog]')`)), "Escape fecha a folha");
    confere((await ev(`document.activeElement?.innerText || ''`)).trim() === "Confirmação", "o foco volta ao botão que abriu");
    await clicarTexto("Confete (conquista rara)", { seletor: "button" });
    await dormir(150);
    const c = await ev(`JSON.stringify({ n: document.querySelectorAll('.confete').length, dur: getComputedStyle(document.querySelector('.confete')).animationDuration, cores: [...new Set([...document.querySelectorAll('.confete')].map((e) => e.style.background))] })`);
    const j = JSON.parse(c);
    confere(j.n > 0 && j.n <= 30, `confete curto, poucas peças (${j.n})`);
    confere(parseFloat(j.dur) <= 0.45, `confete dura no máximo 450 ms (${j.dur})`);
    confere(j.cores.every((x) => /--cor-(marca|marca-suave|texto)\)/.test(x)), `confete só nas cores da marca e do texto (${j.cores.length} cores)`);
  });
  confere(erros.filter(ruido).length === 0, "vitrine sem erros de console");
}

console.log("Financeiro: total herói, dinheiro neutro e colunas do caixa");
for (const tema of ["escuro", "claro"]) {
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/financeiro&tema=${tema}`, async ({ ev, esperarTexto, clicarTexto, foto }) => {
    confere(await esperarTexto("Recebido neste mês", 12000), `(${tema}) Financeiro abre`);
    confere(await ev(`!!document.querySelector('[data-testid="financeiro-heroi"]')`), `(${tema}) um total herói`);
    const vermelhos = await ev(`[...document.querySelectorAll('[data-testid="financeiro-heroi"] .numeral')].filter((e) => e.className.includes('text-erro') || e.closest('.text-erro') && !e.closest('.rounded-selo')).length`);
    confere(vermelhos === 0, `(${tema}) nenhum valor em vermelho (atraso é selo com palavra) (${vermelhos})`);
    confere(await ev(`!!document.querySelector('[data-testid="financeiro-heroi"] .rounded-selo') && document.querySelector('[data-testid="financeiro-heroi"] .rounded-selo').innerText.includes('Atrasado')`), `(${tema}) atraso é um selo com a palavra`);
    await foto(`financeiro-heroi-${tema}`);
    await clicarTexto("Saúde do caixa");
    await dormir(600);
    const svg = await ev(`JSON.stringify({ ok: !!document.querySelector('svg[data-testid="colunas-caixa"][role="img"]'), rotulo: document.querySelector('svg[data-testid="colunas-caixa"]')?.getAttribute('aria-label') || '', nan: document.querySelector('svg[data-testid="colunas-caixa"]')?.outerHTML.includes('NaN') })`);
    const s = JSON.parse(svg);
    confere(s.ok && /Este mês/.test(s.rotulo) && !s.nan, `(${tema}) gráfico de caixa em colunas, com texto para leitor de tela e sem NaN`);
    await foto(`financeiro-caixa-${tema}`);
  });
  confere(erros.filter(ruido).length === 0, `(${tema}) sem erros de console`);
}

console.log("Larguras por perfil (computador)");
{
  const { erros } = await sessao(`${base}?demo=admin&ir=/admin&tema=escuro`, async ({ ev, esperarTexto, foto }) => {
    confere(await esperarTexto("Plataforma", 12000), "admin abre no computador");
    confere(await ev(`getComputedStyle(document.querySelector('aside[aria-label="Menu lateral"]')).display !== 'none'`), "admin tem menu lateral");
    confere(await ev(`getComputedStyle(document.querySelector('nav[aria-label="Menu principal"]')).display === 'none'`), "o menu de baixo some no computador");
    confere(await ev(`document.querySelector('[data-densidade="admin"]').getBoundingClientRect().width > 700`), "admin usa a largura do computador");
    await foto("admin-computador");
  }, { largura: 1280, altura: 800 });
  confere(erros.filter(ruido).length === 0, "admin sem erros de console");
}
{
  const { erros } = await sessao(`${base}?demo=aluno&ir=/aluno&tema=escuro`, async ({ ev, esperarTexto, foto }) => {
    confere(await esperarTexto("Olá", 12000), "aluno abre no computador");
    const r = JSON.parse(await ev(`(() => { const e = document.querySelector('[data-densidade="aluno"]'); const b = e.getBoundingClientRect(); return JSON.stringify({ w: Math.round(b.width), esq: Math.round(b.left), dir: Math.round(innerWidth - b.right), borda: getComputedStyle(e).borderLeftWidth }); })()`));
    confere(r.w <= 480 && Math.abs(r.esq - r.dir) <= 16, `aluno em coluna de até 480 px, centrada (${r.w} px)`);
    confere(r.borda === "0px", "aluno sem moldura de telefone");
    await foto("aluno-computador");
  }, { largura: 1280, altura: 800 });
  confere(erros.filter(ruido).length === 0, "aluno sem erros de console");
}

if (falhas) {
  console.log(`\n${falhas} falha(s).`);
  process.exit(1);
}
console.log("\nTudo certo.");
