// Testes físicos do atendimento: escolha compacta, tela só com os testes escolhidos (com vídeo), registro,
// e o que o aluno enxerga (início e Evolução > Testes), além da barra inferior (modo demonstração).
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-testes-carga.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);
const preencher = (testid, v) => `(() => { const el = document.querySelector('[data-testid="${testid}"]'); const d = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value'); d.set.call(el, '${v}'); el.dispatchEvent(new Event('input', { bubbles: true })); })()`;

console.log("Personal (390×844): escolher testes");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/atendimento/demo-1?aba=treino&modo=testes")}&tema=escuro`, async ({ ev, esperarTexto, temTexto, foto }) => {
    confere(await esperarTexto("Quais testes fazer com", 12000), "abre a escolha dos testes");
    confere(await ev(`!!document.querySelector('[data-testid="aba-teste-forca"]') && !!document.querySelector('[data-testid="aba-teste-mobilidade"]')`), "há abas por tipo de teste");
    const total = await ev(`document.querySelectorAll('[data-testid^="teste-escolher-"]').length`);
    confere(total > 0 && total <= 10, `a lista inicial é curta (${total} linhas)`);
    confere((await ev(`document.querySelector('[data-testid="comecar-testes"]').disabled`)) === true, "Começar testes fica desligado sem escolha");
    await foto("testes-escolha");
    await ev(`document.querySelector('[data-testid="aba-teste-cardio"]').click()`);
    await dormir(300);
    confere((await temTexto("Cooper")) || (await temTexto("corrida de 12")), "a aba Cardio traz testes de corrida");
    await ev(`document.querySelector('[data-testid="aba-teste-forca"]').click()`);
    await dormir(300);
    await ev(`document.querySelector('[data-testid="teste-escolher-Agachamento livre"]').click()`);
    await ev(`document.querySelector('[data-testid="teste-escolher-Supino reto com barra"]').click()`);
    await dormir(300);
    confere((await ev(`document.querySelector('[data-testid="comecar-testes"]').innerText`)).includes("(2)"), "o botão mostra 2 testes escolhidos");
    // busca fora dos testes prontos: exercício da biblioteca
    await ev(preencher("busca-teste", "xyzinexistente"));
    await dormir(300);
    confere(await temTexto("Criar “xyzinexistente” na biblioteca"), "sem resultado, oferece criar na biblioteca");
    await ev(preencher("busca-teste", ""));
    await dormir(300);
    // a barra de baixo fica colada no rodapé
    const nav = await ev(`(() => { const n = document.querySelector('nav'); if (!n) return null; const r = n.getBoundingClientRect(); return JSON.stringify({ b: Math.round(window.innerHeight - r.bottom), v: getComputedStyle(n).display }); })()`);
    if (nav) {
      const x = JSON.parse(nav);
      confere(x.b <= 1, `a barra inferior está colada no rodapé (${x.b}px)`);
    }
    await foto("testes-escolha-marcados");
    await ev(`document.querySelector('[data-testid="comecar-testes"]').click()`);
    await dormir(1200);
  }, { altura: 844 });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Personal (390×844): tela só com os testes escolhidos");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/atendimento/demo-1?aba=treino&modo=testes")}&tema=escuro`, async ({ ev, esperarTexto, temTexto, foto }) => {
    await esperarTexto("Quais testes fazer com", 12000);
    await ev(`document.querySelector('[data-testid="teste-escolher-Agachamento livre"]').click()`);
    await ev(`document.querySelector('[data-testid="teste-escolher-Barra fixa"]')?.click()`);
    await dormir(300);
    await ev(`document.querySelector('[data-testid="aba-teste-potencia"]').click()`);
    await dormir(300);
    await ev(`document.querySelector('[data-testid="teste-escolher-Salto vertical com contramovimento"]')?.click()`);
    await dormir(300);
    const n = Number(await ev(`document.querySelector('[data-testid="comecar-testes"]').innerText.match(/\\((\\d+)\\)/)?.[1] || 0`));
    await ev(`document.querySelector('[data-testid="comecar-testes"]').click()`);
    await dormir(1500);
    confere(await ev(`location.pathname.endsWith('/testes')`), "abre a rota própria dos testes");
    confere(await temTexto(`Teste 1 de ${n}`), `mostra "Teste 1 de ${n}"`);
    confere(await ev(`document.querySelectorAll('[data-testid="contador-teste"]').length === 1`), "só um teste por vez");
    confere(await ev(`!document.querySelector('nav')`), "sem barra inferior nesta tela");
    confere(await ev(`(() => { const r = document.querySelector('[data-tela-teste]'); return r.scrollHeight <= r.clientHeight + 1; })()`), "a tela não rola");
    confere(await ev(`!!document.querySelector('iframe') || !!document.querySelector('[data-testid="sem-video"]')`), "tem vídeo (ou aviso de que não há)");
    confere(await ev(`!!document.querySelector('[data-testid="entrada-carga"]')`), "Agachamento pede carga e repetições");
    await foto("teste-1-agachamento");
    await ev(preencher("entrada-carga", "80"));
    await ev(preencher("entrada-reps", "8"));
    await dormir(300);
    // gravar a execução em vídeo (o personal grava ou escolhe da galeria; fica guardado só para ele)
    await ev(`document.querySelector('[data-testid="abrir-gravar-execucao"]').click()`);
    await dormir(400);
    confere(await ev(`!!document.querySelector('[data-testid="gravar-execucao"]')`), "o botão da câmera abre a gravação da execução");
    confere(await temTexto("o aluno não recebe"), "avisa que o vídeo é só do personal");
    await ev(`(() => { const i = document.querySelector('[data-testid="gravar-execucao-galeria"]'); const dt = new DataTransfer(); dt.items.add(new File([new Uint8Array(32)], 'execucao.mp4', { type: 'video/mp4' })); i.files = dt.files; i.dispatchEvent(new Event('change', { bubbles: true })); })()`);
    await dormir(900);
    confere(await ev(`!!document.querySelector('[data-testid="execucao-anexada"]')`), "o vídeo fica anexado ao teste");
    await foto("teste-gravar-execucao");
    await ev(`[...document.querySelectorAll('[data-testid="gravar-execucao"] button')].find((b) => b.innerText.trim() === 'Pronto').click()`);
    await dormir(400);
    confere(await ev(`/gravada/i.test(document.querySelector('[data-testid="abrir-gravar-execucao"]').getAttribute('aria-label'))`), "o botão da câmera mostra que há execução gravada");
    confere(/1RM/.test(await ev(`document.querySelector('[data-testid="resultado-atual"]').innerText`)), "calcula o 1RM estimado na hora");
    await ev(`document.querySelector('[data-testid="proximo-teste"]').click()`);
    await dormir(700);
    confere(await temTexto(`Teste 2 de ${n}`), "avança para o teste 2");
    await foto("teste-2");
    // até o último
    for (let i = 2; i < n; i++) {
      await ev(`document.querySelector('[data-testid="proximo-teste"]').click()`);
      await dormir(600);
    }
    await ev(`document.querySelector('[data-testid="proximo-teste"]').click()`);
    await dormir(800);
    confere(await ev(`!!document.querySelector('[data-testid="revisao-testes"]')`), "chega na revisão");
    confere((await temTexto("Registrar 1 teste")), "só registra o que tem resultado");
    await foto("testes-revisao");
    await ev(`document.querySelector('[data-testid="salvar-testes"]').click()`);
    await dormir(1200);
    confere(await ev(`!!document.querySelector('[data-testid="testes-salvos"]')`), "confirma o registro");
    confere(await temTexto("Ver a evolução do aluno"), "oferece ver a evolução do aluno");
    await foto("testes-salvos");
    await ev(`document.querySelector('[data-testid="ver-evolucao-aluno"]').click()`);
    await dormir(1800);
    await ev(`document.querySelector('[data-testid="evolucao-testes"] button[aria-expanded="false"]')?.click()`);
    await dormir(600);
    confere(await ev(`!!document.querySelector('[data-testid="execucoes-Agachamento livre"]')`), "a ficha do aluno mostra as execuções gravadas do teste");
    await ev(`document.querySelector('[data-testid="execucoes-Agachamento livre"]').click()`);
    await dormir(500);
    confere(await ev(`!!document.querySelector('[data-testid="comparador-execucao"]')`), "abre o comparador de execuções");
    await foto("comparador-execucao");
  }, { altura: 844 });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Aluno (390×844): início e Evolução > Testes");
{
  const { erros } = await sessao(`${base}?demo=aluno&ir=/aluno&tema=claro`, async ({ ev, esperarTexto, temTexto, foto }) => {
    confere(await esperarTexto("Seus testes", 12000), "o início do aluno mostra o destaque dos testes");
    confere(await ev(`!!document.querySelector('[data-testid="destaque-testes"]')`), "cartão de destaque presente");
    await foto("aluno-inicio-testes");
    await ev(`document.querySelector('[data-testid="destaque-testes"]').scrollIntoView()`);
    await dormir(400);
    await foto("aluno-inicio-testes");
    await ev(`document.querySelector('[data-testid="destaque-testes"] button').click()`);
    await dormir(1500);
    confere(await ev(`!!document.querySelector('[data-testid="painel-testes"]')`), "abre Evolução > Testes");
    confere(await ev(`document.querySelectorAll('[data-testid^="resultado-"]').length > 0`), "mostra os resultados com gráfico");
    confere(await ev(`!!document.querySelector('svg[role="img"], [data-testid^="resultado-"] svg')`), "há gráfico");
    await ev(`document.querySelector('[data-testid^="resultado-"] button[aria-expanded]')?.click()`);
    await dormir(400);
    confere(await ev(`!!document.querySelector('[data-testid="explicacao-teste"]')`), "a explicação do teste abre");
    await foto("aluno-evolucao-testes");
    const nav = JSON.parse(await ev(`(() => { const n = document.querySelector('nav'); const r = n.getBoundingClientRect(); return JSON.stringify({ b: Math.round(window.innerHeight - r.bottom) }); })()`));
    confere(nav.b <= 1, `a barra inferior do aluno está no rodapé (${nav.b}px)`);
  }, { altura: 844 });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Personal: ficha do aluno mostra os testes");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/alunos/demo-1?aba=evolucao")}&tema=escuro`, async ({ ev, esperarTexto, temTexto, foto }) => {
    confere(await esperarTexto("Testes físicos", 12000), "a Evolução do aluno tem a seção Testes físicos");
    await ev(`document.querySelector('[data-testid="evolucao-testes"] button[aria-expanded="false"], [data-testid="evolucao-testes"]')?.click()`);
    await dormir(600);
    await foto("ficha-testes");
  }, { altura: 844 });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo");
process.exit(falhas ? 1 : 0);
