// Sino em painel flutuante (aluno e treinador), vitrine do personal no início, editor do painel e imagem para compartilhar.
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-avisos-vitrine.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);
const caminho = (ev) => ev(`location.pathname + location.search`);

console.log("Aluno: início com a vitrine e sino em painel");
{
  const { erros } = await sessao(`${base}?demo=aluno&ir=/aluno&tema=escuro`, async ({ abrirRecolhidos, ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    confere(await esperarTexto("Seu personal", 12000) && (await ev(`!!document.querySelector('a[aria-label^="Falar com"]')`)), "vitrine do personal com botão de contato");
    confere(!(await temTexto("Começar treino")) && !(await temTexto("Continuar treino")), "sem card de treino no início");
    confere((await temTexto("Semana de teste de carga")) && (await temTexto("Agenda das aulas")), "destaques fixados aparecem");
    await foto("vitrine-aluno");

    await ev(`document.querySelector('button[aria-label^="Avisos"]').click()`);
    await dormir(600);
    confere(await ev(`!!document.querySelector('[role=dialog][aria-label="Avisos"]')`), "sino abre um painel flutuante");
    confere((await temTexto("Registrar avaliação")) && (await temTexto("Ver cobrança")), "cada aviso mostra o que fazer");
    await foto("sino-aluno");
    await clicarTexto("Ver cobrança");
    await dormir(900);
    confere((await caminho(ev)) === "/aluno/pagamentos", "tocar no aviso de cobrança abre Pagamentos");
    confere(!(await ev(`!!document.querySelector('[role=dialog][aria-label="Avisos"]')`)), "o painel fecha ao navegar");

    await ev(`document.querySelector('button[aria-label^="Avisos"]').click()`);
    await dormir(500);
    await clicarTexto("Não lidos");
    await dormir(300);
    confere(!(await temTexto("4 semanas seguidas em dia")), "filtro de não lidos esconde o que já foi lido");
    await clicarTexto("Marcar tudo como lido");
    await dormir(400);
    confere(await ev(`!document.querySelector('button[aria-label^="Avisos,"]')`), "marcar tudo zera o contador do sino");
  });
  if (erros.some(ruido)) console.log(erros.filter(ruido).slice(0, 4));
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Aluno: imagem para compartilhar");
{
  const { erros } = await sessao(`${base}?demo=aluno&ir=/aluno/avaliacao%3Faba%3Dconquistas&tema=escuro`, async ({ abrirRecolhidos, ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    await esperarTexto("Evolução", 12000);
    const achou = await clicarTexto("Compartilhar minha semana");
    let previa = false;
    for (let i = 0; i < 20 && !previa; i++) {
      await dormir(400);
      previa = await ev(`!!document.querySelector('img[alt^="Prévia da imagem"]')`);
    }
    confere(achou && previa, "prévia do PNG da semana aparece");
    confere((await temTexto("Story")) && (await temTexto("Quadrado")), "formatos feed, story e quadrado");
    await foto("compartilhar-semana");
  });
  if (erros.some(ruido)) console.log(erros.filter(ruido).slice(0, 4));
}

console.log("Treinador: sino, painel configurável e editor da vitrine");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador&tema=escuro`, async ({ abrirRecolhidos, ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    confere(await esperarTexto("de você", 12000), "início do personal com a faixa de atenção");
    await ev(`document.querySelector('button[aria-label^="Avisos"]').click()`);
    await dormir(600);
    confere((await temTexto("Ver avaliação")) && (await temTexto("Abrir financeiro")), "sino do treinador com ações por tipo");
    await clicarTexto("Abrir financeiro");
    await dormir(900);
    confere((await caminho(ev)) === "/treinador/financeiro", "aviso de pagamento abre o Financeiro");

    await ev(`history.pushState({}, "", "/treinador/perfil"); window.dispatchEvent(new PopStateEvent("popstate"))`);
    await dormir(1600);
    await abrirRecolhidos("vitrine");
    confere(await temTexto("Meu painel e vitrine do aluno"), "editor do painel no perfil");
    await clicarTexto("+ Aviso fixado");
    await dormir(300);
    await ev(`(() => { const i = document.querySelector('input[aria-label="Título do destaque"]'); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set; set.call(i, "Feriado"); i.dispatchEvent(new Event("input", { bubbles: true })); })()`);
    await clicarTexto("Ver como o aluno vê");
    await dormir(500);
    confere((await temTexto("Feriado")) && (await temTexto("Início do aluno")), "prévia mostra o destaque novo");
    await foto("editor-vitrine");
    await ev(`document.querySelector('[role=dialog] [aria-label="Fechar"]').click()`);
    await dormir(300);

    await ev(`[...document.querySelectorAll('[role=switch]')].find((b) => b.getAttribute('aria-label') === 'Faixa de atenção').click()`);
    await clicarTexto("Salvar painel");
    await dormir(700);
    await ev(`history.pushState({}, "", "/treinador"); window.dispatchEvent(new PopStateEvent("popstate"))`);
    await dormir(1500);
    confere(!(await ev(`!!document.querySelector('button[aria-label="Atenção"]')`)), "bloco escondido some do início do personal");
  });
  if (erros.some(ruido)) console.log(erros.filter(ruido).slice(0, 4));
  confere(!erros.some(ruido), "sem erros de console");
}

console.log(falhas ? `${falhas} falha(s)` : "Tudo certo");
process.exit(falhas ? 1 : 0);
