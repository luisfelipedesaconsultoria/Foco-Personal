// Testes físicos do atendimento: encerrar antes de o aluno fazer todos os escolhidos. O que está completo é registrado, o que ficou
// pela metade (nota, observação, tentativa sem fechar) é guardado como parcial e o que não foi feito fica de fora (modo demonstração).
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-testes-encerrar.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);
const preencher = (testid, v) => `(() => { const el = document.querySelector('[data-testid="${testid}"]'); const d = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value'); d.set.call(el, '${v}'); el.dispatchEvent(new Event('input', { bubbles: true })); })()`;
const clicar = (testid) => `document.querySelector('[data-testid="${testid}"]').click()`;

for (const [nome, largura, altura] of [["390×844", 390, 844], ["390×650", 390, 650]]) {
  console.log(`Personal (${nome}): encerrar os testes antes do fim`);
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/atendimento/demo-1?aba=treino&modo=testes")}&tema=escuro`, async ({ ev, esperarTexto, temTexto, foto }) => {
    await esperarTexto("Quais testes fazer com", 12000);
    for (const t of ["Agachamento livre", "Supino reto com barra", "Barra fixa"]) await ev(`document.querySelector('[data-testid="teste-escolher-${t}"]')?.click()`);
    await ev(clicar("aba-teste-potencia"));
    await dormir(300);
    await ev(`document.querySelector('[data-testid="teste-escolher-Salto vertical com contramovimento"]')?.click()`);
    await dormir(300);
    const escolhidos = Number(await ev(`document.querySelector('[data-testid="comecar-testes"]').innerText.match(/\\((\\d+)\\)/)?.[1] || 0`));
    confere(escolhidos === 4, `escolheu ${escolhidos} testes`);
    await ev(clicar("comecar-testes"));
    await dormir(1500);

    confere(!(await ev(`!!document.querySelector('[data-testid="encerrar-testes"]')`)), "sem nada preenchido não há botão Encerrar");
    // Teste 1: resultado completo
    await ev(preencher("entrada-carga", "80"));
    await ev(preencher("entrada-reps", "8"));
    await dormir(300);
    confere(await ev(`!!document.querySelector('[data-testid="encerrar-testes"]')`), "com um resultado preenchido aparece o botão Encerrar");
    const m = await ev(`(() => { const b = document.querySelector('[data-testid="encerrar-testes"]').getBoundingClientRect(); return { alt: Math.round(b.height), lateral: document.documentElement.scrollWidth > innerWidth }; })()`);
    confere(m.alt >= 44 && !m.lateral, `o botão tem ${m.alt}px de altura e não há rolagem lateral`);
    await foto(`testes-encerrar-botao-${largura}`);
    // Teste 2: só uma tentativa pela metade (carga sem repetições) e nota de execução
    await ev(clicar("proximo-teste"));
    await dormir(500);
    await ev(preencher("entrada-carga", "60"));
    await ev(`document.querySelector('[aria-label="Execução 3 de 5"]').click()`);
    await dormir(300);
    // Teste 3: nada preenchido: pula
    await ev(clicar("proximo-teste"));
    await dormir(500);
    // Encerra no teste 3 de 4, sem passar por todos
    await ev(clicar("encerrar-testes"));
    await dormir(800);
    confere(await ev(`!!document.querySelector('[data-testid="revisao-testes"]')`), "Encerrar leva à revisão sem passar pelos testes restantes");
    const resumo = await ev(`document.querySelector('[data-testid="resumo-revisao"]').innerText`);
    confere(/1 de \d+ testes? com resultado/.test(resumo) && /1 só com anotação/.test(resumo) && /não feitos?/.test(resumo), `resumo da revisão: "${resumo.replace(/\s+/g, " ")}"`);
    const estados = await ev(`JSON.stringify([...document.querySelectorAll('[data-testid^="revisao-"][data-estado]')].map((e) => e.dataset.estado))`);
    const lista = JSON.parse(estados);
    confere(lista[0] === "completo" && lista[1] === "parcial" && lista.slice(2).every((s) => s === "vazio"), `estados: ${lista.join(", ")}`);
    const botao = await ev(`document.querySelector('[data-testid="salvar-testes"]').innerText`);
    confere(/Registrar 1 teste e 1 anotação/.test(botao), `o botão diz o que será guardado ("${botao.trim()}")`);
    confere(!(await ev(`document.querySelector('[data-testid="salvar-testes"]').disabled`)), "o registro está liberado");
    await foto(`testes-encerrar-revisao-${largura}`);
    await ev(clicar("salvar-testes"));
    await dormir(1500);
    confere(await ev(`!!document.querySelector('[data-testid="testes-salvos"]')`), "registrou e mostrou o resultado");
    const fim = await ev(`document.querySelector('[data-testid="resumo-encerrado-antes"]')?.innerText || ''`);
    confere(/Encerrado antes do fim/.test(fim) && /anotado guardado/.test(fim) && /ficaram de fora|ficou de fora/.test(fim), `a tela final avisa o que sobrou ("${fim.replace(/\s+/g, " ")}")`);
    const final = await ev(`document.querySelector('[data-testid="resumo-final"]').innerText`);
    confere(/1 teste registrado/.test(final), `só o teste completo foi contado ("${final.replace(/\s+/g, " ").slice(0, 80)}")`);
    await foto(`testes-encerrar-final-${largura}`);
  }, { largura, altura });
  confere(!erros.some(ruido), `(${nome}) sem erros de console`);
}

console.log("Personal: só anotações, sem nenhum resultado");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/atendimento/demo-1?aba=treino&modo=testes")}&tema=escuro`, async ({ ev, esperarTexto }) => {
    await esperarTexto("Quais testes fazer com", 12000);
    for (const t of ["Agachamento livre", "Barra fixa"]) await ev(`document.querySelector('[data-testid="teste-escolher-${t}"]')?.click()`);
    await dormir(300);
    await ev(clicar("comecar-testes"));
    await dormir(1500);
    await ev(`document.querySelector('[aria-label="Execução 2 de 5"]').click()`);
    await dormir(300);
    await ev(`document.querySelector('[aria-label="Sair dos testes"]').click()`);
    await dormir(500);
    confere(await ev(`!!document.querySelector('[data-testid="encerrar-e-registrar"]')`), "o X oferece Encerrar e registrar o que foi feito");
    await ev(clicar("encerrar-e-registrar"));
    await dormir(600);
    const botao = await ev(`document.querySelector('[data-testid="salvar-testes"]').innerText`);
    confere(/Guardar 1 anotação/.test(botao), `sem resultado, o botão guarda só a anotação ("${botao.trim()}")`);
    await ev(clicar("salvar-testes"));
    await dormir(1500);
    const final = await ev(`document.querySelector('[data-testid="resumo-final"]')?.innerText || ''`);
    confere(/^0 testes registrados/.test(final.trim()) && !/recebeu um aviso/.test(final), `nenhum resultado e nenhum aviso ao aluno ("${final.replace(/\s+/g, " ").slice(0, 70)}")`);
  }, { altura: 844 });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo");
process.exit(falhas ? 1 : 0);
