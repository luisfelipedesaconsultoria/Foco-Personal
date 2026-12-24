// Tabelas de referência dos testes: o personal registra Cooper, flexão e prancha; a tela final traz o resultado com a faixa oficial
// (e a fonte) onde existe tabela e o aviso "sem tabela oficial" onde não existe; o aluno vê o mesmo em Evolução > Testes;
// o personal pode desligar a faixa para o aluno (Combinados).
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-referencias.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);
const preencher = (testid, v) => `(() => { const el = document.querySelector('[data-testid="${testid}"]'); const d = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value'); d.set.call(el, '${v}'); el.dispatchEvent(new Event('input', { bubbles: true })); })()`;
const COOPER = "Teste de Cooper: corrida de 12 minutos (metros)";

console.log("Personal (390×844): registrar testes e ver o resultado final");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/atendimento/demo-2?aba=treino&modo=testes")}&tema=escuro`, async ({ ev, esperarTexto, temTexto, foto }) => {
    await esperarTexto("Quais testes fazer com", 12000);
    await ev(`document.querySelector('[data-testid="aba-teste-cardio"]').click()`);
    await dormir(300);
    await ev(`document.querySelector('[data-testid="teste-escolher-${COOPER}"]').click()`);
    await ev(`document.querySelector('[data-testid="aba-teste-resistencia"]').click()`);
    await dormir(300);
    await ev(`document.querySelector('[data-testid="teste-escolher-Flexão de braço"]').click()`);
    await ev(`document.querySelector('[data-testid="teste-escolher-Prancha abdominal (segundos)"]').click()`);
    await dormir(300);
    await ev(`document.querySelector('[data-testid="comecar-testes"]').click()`);
    await dormir(1500);
    // a ordem segue a escolha; preenche cada um conforme o campo que a tela pede
    for (let i = 0; i < 3; i++) {
      const titulo = await ev(`document.querySelector('[data-testid="titulo-teste"]')?.innerText || ''`);
      if (/Cooper/i.test(titulo)) await ev(preencher("entrada-valor", "2350"));
      else if (/Flex/i.test(titulo)) await ev(preencher("entrada-reps", "24"));
      else await ev(preencher("entrada-valor", "90"));
      await dormir(300);
      await ev(`document.querySelector('[data-testid="proximo-teste"]').click()`);
      await dormir(700);
    }
    confere(await ev(`!!document.querySelector('[data-testid="revisao-testes"]')`), "chega na revisão com os 3 testes");
    await ev(`document.querySelector('[data-testid="salvar-testes"]').click()`);
    await dormir(1500);
    confere(await ev(`!!document.querySelector('[data-testid="testes-salvos"]')`), "confirma o registro");
    confere(await temTexto("Resultado de João"), "a tela final é o resultado do aluno");
    confere((await ev(`document.querySelector('[data-testid="resumo-final"]').innerText`)).includes("3 testes registrados"), "resume quantos testes foram registrados");
    const cooper = await ev(`document.querySelector('[data-testid="final-${COOPER}"]')?.innerText || ''`);
    confere(/Acima da média/.test(cooper), "Cooper de 2.350 m: faixa Acima da média para homens de 30 a 39 anos");
    confere(/Tabela para homens de 30 a 39 anos/.test(cooper), "diz para qual grupo a tabela vale");
    confere(/Fonte: Teste de Cooper/.test(cooper), "cita a fonte da tabela");
    const flex = await ev(`document.querySelector('[data-testid="final-Flexão de braço"]')?.innerText || ''`);
    confere(/Muito bom/.test(flex), "24 flexões: faixa Muito bom (homens de 30 a 39 anos)");
    const prancha = await ev(`document.querySelector('[data-testid="final-Prancha abdominal (segundos)"]')?.innerText || ''`);
    confere(!/Tabela para|Fonte:/.test(prancha), "prancha não recebe faixa inventada");
    confere(/Sem tabela oficial de referência/.test(prancha), "prancha diz que não há tabela oficial");
    await foto("referencias-final");
    await ev(`document.querySelector('[data-testid="final-${COOPER}"] button[aria-expanded]').click()`);
    await dormir(300);
    confere(await ev(`/JAMA/.test(document.querySelector('[data-testid="fonte-referencia"]')?.innerText || '')`), "abre a citação da fonte");
  }, { altura: 844 });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Personal (390×844): Evolução > Testes traz a faixa e o aviso de sem tabela");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/alunos/demo-1?aba=evolucao")}&tema=claro`, async ({ ev, esperarTexto, temTexto, foto }) => {
    await esperarTexto("Evolução", 12000);
    await dormir(800);
    const achou = await ev(`(() => { const b = [...document.querySelectorAll('button')].find((x) => /^Testes físicos/.test(x.innerText.trim())); if (b) { b.click(); return true; } return false; })()`);
    await dormir(1000);
    confere(achou || (await temTexto("Salto vertical")), "abre os testes do aluno");
    confere(await ev(`!!document.querySelector('[data-testid="nota-referencias"]')`), "o resumo explica que só alguns testes têm tabela oficial");
    confere(await temTexto("não existe tabela oficial"), "o aviso é explícito (nada inventado)");
    confere(await ev(`!!document.querySelector('[data-testid="resultado-Flexão de braço"] [data-testid="referencia-teste"]')`), "teste com tabela mostra a faixa");
    await foto("referencias-evolucao-personal");
  }, { altura: 844 });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Personal (390×844): regra em Combinados (padrão e por aluno)");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/combinados")}&tema=escuro`, async ({ ev, esperarTexto, temTexto }) => {
    await esperarTexto("Treino, aula e eventos", 12000);
    await ev(`document.querySelector('[data-testid="combinados-treino"] button')?.click()`);
    await dormir(500);
    confere(await temTexto("Aluno vê a faixa da tabela oficial"), "o padrão do personal tem o interruptor da faixa");
  }, { altura: 844 });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Aluno (390×844): Evolução > Testes mostra a faixa e a fonte");
{
  const { erros } = await sessao(`${base}?demo=aluno&ir=${encodeURIComponent("/aluno/avaliacao?aba=testes")}&tema=claro`, async ({ ev, esperarTexto, temTexto, foto }) => {
    await esperarTexto("Seus testes", 12000);
    await dormir(800);
    const cooper = await ev(`document.querySelector('[data-testid="resultado-${COOPER}"]')?.innerText || ''`);
    confere(/Média/.test(cooper) && /Tabela para homens de 30 a 39 anos/.test(cooper), "o aluno vê a faixa do Cooper (2.240 m: Média)");
    confere(/Fonte: Teste de Cooper/.test(cooper), "e a fonte");
    const flex = await ev(`document.querySelector('[data-testid="resultado-Flexão de braço"]')?.innerText || ''`);
    confere(/Bom/.test(flex) && /17 a 21 reps/.test(flex), "flexão: 21 repetições, faixa Bom");
    confere(await ev(`!document.querySelector('[data-testid="resultado-Salto vertical com contramovimento"] [data-testid="referencia-teste"]')`), "salto vertical não recebe faixa inventada");
    confere(await ev(`!!document.querySelector('[data-testid="nota-referencias"]')`), "o resumo explica que só alguns testes têm tabela oficial");
    await foto("referencias-aluno");
  }, { altura: 844 });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo");
process.exit(falhas ? 1 : 0);
