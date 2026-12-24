// Testes sugeridos pela anamnese e pedidos ao aluno online (modo demonstração): perguntas novas na anamnese, cartão "Testes indicados"
// do personal (presencial e online), pedido ao aluno, aluno fazendo e mandando os testes, e as chaves em Combinados.
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-testes-pedidos.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);
const clicar = (id) => `document.querySelector('[data-testid="${id}"]').click()`;
const preencher = (testid, v) => `(() => { const el = document.querySelector('[data-testid="${testid}"]'); const d = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value'); d.set.call(el, '${v}'); el.dispatchEvent(new Event('input', { bubbles: true })); })()`;
const abrir = `document.querySelector('[data-testid="testes-sugeridos"] button').click()`;
const existe = (id) => `!!document.querySelector('[data-testid="${id}"]')`;

console.log("Anamnese do aluno: perguntas que alimentam os testes");
{
  const { erros } = await sessao(`${base}?demo=aluno&ir=${encodeURIComponent("/aluno/diagnostico")}&tema=escuro`, async ({ ev, esperarTexto, foto }) => {
    confere(await esperarTexto("Seu objetivo", 12000), "abre o formulário");
    for (let i = 0; i < 4; i++) {
      if (i === 2) confere(!(await ev(existe("pergunta-quedas"))), "quem tem menos de 60 anos não vê as perguntas de queda (passo da saúde)");
      await ev(clicar("diagnostico-continuar"));
      await dormir(300);
    }
    confere((await dormir(500), await ev(existe("pergunta-esporte"))), "há um passo só para esporte, prova e testes");
    confere(await ev(existe("pergunta-esporte")) && await ev(existe("pergunta-concurso")), "pergunta do esporte e do concurso");
    confere(await ev(existe("pergunta-recursos")), "aluno online: pergunta o material que tem para testar em casa");
    const m = JSON.parse(await ev(`JSON.stringify({ telas: +(document.documentElement.scrollHeight / innerHeight).toFixed(2), lateral: document.documentElement.scrollWidth > innerWidth + 1 })`));
    confere(!m.lateral && m.telas <= 1.7, `o passo de esporte continua em até 1,7 tela (${m.telas})`);
    await foto("anamnese-esporte");
  }, { altura: 844 });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Personal: cartão Testes indicados (aluno online sem pedido)");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/alunos/demo-3?aba=evolucao")}&tema=escuro`, async ({ ev, esperarTexto, temTexto, foto }) => {
    confere(await esperarTexto("Testes indicados", 12000), "a Evolução mostra o cartão Testes indicados no topo");
    confere(await ev(`document.querySelector('[data-testid="testes-sugeridos"]').getBoundingClientRect().top < 760`), "e ele aparece já na primeira tela (abaixo do resumo do aluno)");
    await ev(abrir);
    await dormir(300);
    confere(await ev(`document.querySelectorAll('[data-testid^="indicado-"]').length >= 3`), "lista os testes com o motivo de cada um");
    confere(await temTexto("Essencial") && await temTexto("Em casa"), "mostra a prioridade e o que o aluno faz em casa");
    await foto("indicados-online");
    await ev(clicar("testes-pedir"));
    await esperarTexto("Pedido enviado", 6000);
    confere(await ev(existe("testes-pedido-enviado")), "o pedido sai para o aluno e o cartão mostra 0 de 3 feitos");
    confere(!(await ev(existe("testes-pedir"))), "não dá para pedir duas vezes");
    await foto("indicados-pedido-enviado");
  }, { altura: 844 });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Personal: aluno presencial começa os indicados");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/alunos/demo-2?aba=evolucao")}&tema=escuro`, async ({ ev, esperarTexto, foto }) => {
    confere(await esperarTexto("Testes indicados", 12000), "cartão no aluno presencial");
    await ev(abrir);
    await dormir(300);
    confere(await ev(existe("testes-comecar")), "tem o botão de começar os indicados");
    confere(!(await ev(existe("testes-pedir"))), "presencial não pede teste pelo app");
    await foto("indicados-presencial");
    await ev(clicar("testes-comecar"));
    await dormir(1500);
    confere(await ev(`location.pathname.includes('/atendimento/demo-2/testes')`), "abre a tela de testes do atendimento");
    confere(await esperarTexto("Sentar e levantar", 8000), "já com os testes indicados marcados");
    await foto("indicados-comecou");
  }, { altura: 844 });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Aluno: faz os testes de entrada em casa");
{
  const { erros } = await sessao(`${base}?demo=aluno&ir=/aluno/testes&tema=escuro`, async ({ ev, esperarTexto, foto }) => {
    // No Início o aluno vê um pedido por vez (A1): primeiro o diagnóstico; os testes vêm depois dele. Aqui entra direto na tela dos testes.
    confere(await esperarTexto("Poucos minutos, em casa", 12000), "a tela dos testes pedidos abre");
    confere(await ev(`document.querySelectorAll('[data-testid^="teste-"]').length === 3`), "lista os 3 testes pedidos");
    await foto("aluno-testes");
    const pequenos = await ev(`[...document.querySelectorAll('[data-testid^="resultado-"],[data-testid^="guia-"],[data-testid^="pular-"],[data-testid="testes-enviar"]')].filter((b) => b.getBoundingClientRect().height < 44).length`);
    confere(pequenos === 0, "campos e botões com ao menos 44 px");
    confere(await ev(`document.querySelector('[data-testid="testes-enviar"]').disabled`), "sem resultado, o envio fica desligado");
    await ev(clicar("guia-Caminhada de 6 minutos (metros)"));
    await dormir(400);
    confere(await ev(existe("guia-teste")), "o guia do teste abre (preparar, aplicar, registrar)");
    await foto("aluno-testes-guia");
    await ev(`document.querySelector('[aria-label="Fechar"],[data-testid="sheet-fechar"]')?.click()`);
    await dormir(300);
    await ev(preencher("resultado-Caminhada de 6 minutos (metros)", "540"));
    await ev(clicar("pular-Flexão de joelhos"));
    await dormir(300);
    confere(!(await ev(`document.querySelector('[data-testid="testes-enviar"]').disabled`)), "com um resultado, o envio liga");
    await ev(clicar("testes-enviar"));
    await dormir(1200);
    confere(await ev(`document.body.innerText.includes('Caminhada de 6 minutos') && document.body.innerText.includes('feito')`), "o teste enviado fica como feito");
    confere(await ev(existe("resultado-Sentar e levantar da cadeira (30 s)")), "o que falta continua para fazer depois");
    await ev(preencher("resultado-Sentar e levantar da cadeira (30 s)", "14"));
    await ev(clicar("testes-enviar"));
    await dormir(1500);
    confere(await ev(`location.pathname.startsWith('/aluno/avaliacao')`), "ao terminar, leva para a Evolução");
  }, { altura: 844 });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Personal: as chaves em Combinados");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/combinados")}&tema=escuro`, async ({ ev, esperarTexto, temTexto }) => {
    confere(await esperarTexto("Sugerir testes pela anamnese", 12000), "o padrão do personal tem a chave de sugerir testes");
    confere(await temTexto("Pedir os testes sozinho ao aluno online"), "e a chave do pedido automático");
  }, { altura: 844 });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log(falhas ? `\nRESULTADO: ${falhas} falha(s)` : "\nRESULTADO: tudo ok");
process.exit(falhas ? 1 : 0);
