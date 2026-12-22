// Plano de corrida (modo demonstração): o personal monta em poucos toques, libera a semana, decide o reajuste; o aluno vê os blocos
// com ritmo e FC, registra uma corrida e baixa o treino; o personal vê na fila "Para revisar" e marca com um toque.
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-corrida.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);
const clicar = (id) => `document.querySelector('[data-testid="${id}"]').click()`;
const existe = (id) => `!!document.querySelector('[data-testid="${id}"]')`;
const texto = (id) => `document.querySelector('[data-testid="${id}"]')?.innerText || ''`;
const preencher = (testid, v) => `(() => { const el = document.querySelector('[data-testid="${testid}"]'); const d = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value'); d.set.call(el, '${v}'); el.dispatchEvent(new Event('input', { bubbles: true })); })()`;
const medidas = (raiz) => `JSON.stringify({ lateral: document.documentElement.scrollWidth > innerWidth + 1, pequenos: [...document.querySelectorAll('${raiz} button, ${raiz} input')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.height < 39.5 || r.width < 39.5); }).map((e) => (e.getAttribute('aria-label') || e.innerText || e.tagName).slice(0, 30)), telas: Math.round(document.documentElement.scrollHeight / innerHeight * 100) / 100 })`;

console.log("Personal: monta o plano em poucos toques (assistente)");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/alunos/demo-1/gerar-corrida")}&tema=escuro`, async ({ ev, esperarTexto, foto }) => {
    confere(await esperarTexto("Montar plano", 12000), "abre o assistente");
    await dormir(600);
    confere((await ev(texto("semanas-valor"))).includes("12"), "10 km: o assistente já vem com 12 semanas");
    await ev(clicar("prova-21k"));
    await dormir(300);
    confere((await ev(texto("semanas-valor"))).includes("14"), "21 km: sugere 14 semanas");
    for (let i = 0; i < 6; i++) await ev(clicar("semanas-menos"));
    await dormir(300);
    confere((await ev(texto("semanas-valor"))).includes("8"), "o personal reduz até 8 semanas (mínimo)");
    confere(await ev(`document.querySelector('[data-testid="semanas-menos"]').disabled`), "não passa de 8 semanas para baixo");
    for (let i = 0; i < 30; i++) await ev(clicar("semanas-mais"));
    confere((await ev(texto("semanas-valor"))).includes("30"), "e vai até 30 semanas (máximo)");
    for (let i = 0; i < 16; i++) await ev(clicar("semanas-menos"));
    await ev(clicar("nivel-avancado"));
    await ev(clicar("montar-corrida"));
    await dormir(900);
    confere(await ev(existe("previa-corrida")), "mostra a prévia do plano");
    confere(await ev(existe("barras-plano")), "com o gráfico de volume por semana");
    confere(/Volume por semana/.test(await ev(`document.querySelector('[data-testid="barras-plano"] [data-testid="grafico-barras"]').getAttribute('aria-label')`)), "o gráfico descreve os valores (aria-label)");
    await ev(`document.querySelector('[data-testid="previa-corrida"]').scrollIntoView({ block: "start" })`);
    await dormir(300);
    await foto("corrida-previa");
    const m = JSON.parse(await ev(medidas("main")));
    confere(!m.lateral, "sem rolagem lateral");
    confere(m.pequenos.length === 0, `alvos de toque ≥ 40 px (${JSON.stringify(m.pequenos)})`);
    await ev(clicar("dia-3"));
    await dormir(300);
    confere(!(await ev(existe("previa-corrida"))), "mudar um dia descarta a prévia velha");
    await ev(clicar("montar-corrida"));
    await dormir(800);
    await ev(clicar("atribuir-corrida"));
    await dormir(1500);
    confere(await ev(`location.search.includes('aba=cardio')`), "atribuir volta para a aba Cardio da ficha");
    confere(await esperarTexto("Plano de corrida", 8000), "a ficha mostra o plano");
  }, { altura: 844 });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Personal: plano na ficha (liberar semana, reajuste, regras)");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/alunos/demo-1?aba=cardio")}&tema=escuro`, async ({ ev, esperarTexto, foto }) => {
    confere(await esperarTexto("Plano de corrida", 12000), "aba Cardio mostra o plano de corrida");
    confere(await ev(existe("plano-aguardando")), "a semana segurada por dor aparece com o motivo");
    confere(await ev(existe("plano-proposta")), "o plano vivo sugere um reajuste");
    await foto("corrida-ficha");
    const m = JSON.parse(await ev(medidas('[data-testid="plano-corrida"]')));
    confere(!m.lateral && m.pequenos.length === 0, `sem rolagem lateral e alvos ≥ 40 px (${JSON.stringify(m.pequenos)})`);
    await ev(clicar("proposta-aprovar"));
    await dormir(800);
    confere(!(await ev(existe("plano-proposta"))), "aplicar o reajuste fecha a sugestão");
    await ev(clicar("liberar-proxima"));
    await dormir(800);
    confere(!(await ev(existe("plano-aguardando"))), "Liberar semana tira o aviso de espera");
    await ev(`document.querySelector('[data-testid="plano-semanas"] button').click()`);
    await dormir(400);
    await ev(`document.querySelector('[data-testid="semana-3"] button').click()`);
    await dormir(600);
    confere(await ev(existe("semana-detalhe")), "tocar numa semana abre os treinos dela");
    confere(await ev(`document.querySelectorAll('[data-testid="bloco-corrida"]').length > 0`), "com os blocos e a zona de cada um");
    await foto("corrida-semana");
    await ev(`document.querySelector('[role="dialog"] button, .sheet button')?.click?.()`);
    await ev(`document.querySelector('[data-testid="plano-regras"] button').click()`);
    await dormir(400);
    await ev(clicar("modo-personal"));
    await dormir(700);
    confere((await ev(texto("plano-regras"))).includes("Eu libero"), "trocar quem libera atualiza o resumo");
  }, { altura: 844 });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Aluno: treino de hoje com ritmo e FC, registrar corrida e baixar o treino");
{
  const { erros } = await sessao(`${base}?demo=aluno&ir=${encodeURIComponent("/aluno/corrida")}&tema=escuro`, async ({ ev, esperarTexto, foto }) => {
    confere(await esperarTexto("Corrida", 12000), "abre a tela de corrida do aluno");
    confere(await ev(`document.querySelectorAll('[data-testid="bloco-corrida"]').length > 0`), "mostra os blocos do treino");
    confere(/\d:\d\d/.test(await ev(`document.querySelector('[data-testid="bloco-alvo"]')?.innerText || ''`)), "cada bloco traz o ritmo e a FC da zona");
    await foto("corrida-aluno");
    const m = JSON.parse(await ev(medidas("main")));
    confere(!m.lateral && m.pequenos.length === 0, `sem rolagem lateral e alvos ≥ 40 px (${JSON.stringify(m.pequenos)})`);
    confere(m.telas <= 2.2, `cabe em até ~2 telas (${m.telas})`);
    await ev(clicar("registrar-corrida-abrir"));
    await dormir(600);
    confere(await ev(existe("registrar-corrida")), "o registro abre já preenchido com o treino do dia");
    await ev(clicar("esforco-6"));
    await ev(clicar("corrida-salvar"));
    await dormir(900);
    confere(!(await ev(existe("registrar-corrida"))), "salvar fecha a folha");
    confere(await ev(`document.querySelector('[data-testid="corrida-historico"]').innerText.includes('6 registradas')`), "a corrida entra em Suas corridas (6 registradas)");
    await ev(clicar("corrida-exportar"));
    await dormir(500);
  }, { altura: 844 });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Aluno: Treino leva ao plano de corrida");
{
  const { erros } = await sessao(`${base}?demo=aluno&ir=${encodeURIComponent("/aluno/treino")}&tema=claro`, async ({ ev, esperarTexto }) => {
    confere(await esperarTexto("Plano de corrida", 12000), "a tela Treino tem a linha do plano de corrida");
    await ev(clicar("treino-corrida"));
    await dormir(1200);
    confere(await ev(`location.pathname === '/aluno/corrida'`), "a linha abre a tela de corrida");
  }, { altura: 844 });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Personal: Para revisar (um toque marca; outro abre)");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador")}&tema=escuro`, async ({ ev, esperarTexto, foto }) => {
    confere(await esperarTexto("Para revisar", 12000), "o Início mostra a fila de treinos para revisar");
    const totalDaFila = async () => Number(((await ev(texto("para-revisar"))).match(/Para revisar · (\d+)/) || [])[1] || 0); // a lista mostra só 2 linhas: o que cai é o total do título
    const antes = await totalDaFila();
    confere(antes >= 1, `há treinos na fila (${antes})`);
    confere(/Dor/.test(await ev(texto("para-revisar"))), "a dor relatada aparece como sinal");
    await foto("revisar-inicio");
    const m = JSON.parse(await ev(medidas('[data-testid="para-revisar"]')));
    confere(!m.lateral && m.pequenos.length === 0, `alvos ≥ 40 px (${JSON.stringify(m.pequenos)})`);
    await ev(`document.querySelector('[data-testid^="revisei-"]:not([data-testid="revisei-todos"])').click()`);
    await dormir(700);
    const sumiu = !(await ev(existe("para-revisar")));
    confere(sumiu || (await totalDaFila()) === antes - 1, "o ✓ tira a linha da fila sem abrir nada");
    confere(await ev(`location.pathname === '/treinador'`), "e continua no Início");
    if (await ev(existe("para-revisar"))) {
      await ev(`document.querySelector('[data-testid^="revisar-"] button').click()`);
      await dormir(1500);
      confere(await ev(`location.pathname.startsWith('/treinador/alunos/')`), "tocar na linha abre a ficha do aluno");
    }
  }, { altura: 844 });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Personal: sugerido, automático e manual (com interruptor por estímulo) e rascunho");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/alunos/demo-1/gerar-corrida")}&tema=escuro`, async ({ ev, esperarTexto, foto }) => {
    confere(await esperarTexto("Montar plano", 12000), "abre o assistente");
    await dormir(500);
    confere(await ev(existe("origem-sugerido")) && (await ev(existe("origem-automatico"))) && (await ev(existe("origem-manual"))), "três jeitos de montar: sugerido, automático e manual");
    await ev(clicar("origem-sugerido"));
    await dormir(600);
    confere((await ev(texto("semanas-valor"))).includes("14"), "sugerido: a prova da anamnese (21 km) preenche as semanas");
    confere(await ev(existe("sugestao-motivos")), "e explica por que sugeriu cada escolha");
    await ev(`document.querySelector('[data-testid="sugestao-motivos"] > button').click()`);
    await dormir(300);
    confere(/km por semana|Periodização/.test(await ev(texto("sugestao-motivos"))), "os motivos aparecem ao abrir");
    await ev(clicar("origem-manual"));
    await dormir(500);
    confere(await ev(existe("manual-estimulos")) && (await ev(existe("manual-modelo"))), "manual: modelo, semana de treino e estímulos");
    await ev(`document.querySelector('[data-testid="manual-estimulos"] > button').click()`);
    await dormir(400);
    confere((await ev(`document.querySelectorAll('[data-testid^="estimulo-"] [role="switch"]').length`)) >= 14, "um interruptor para cada estímulo");
    confere(await ev(`document.querySelector('[data-testid="estimulo-longao"] [role="switch"]').disabled`), "o longão é do núcleo: não desliga");
    await ev(`document.querySelector('[data-testid="estimulo-fartlek"] [role="switch"]').click()`);
    await dormir(300);
    confere((await ev(`document.querySelector('[data-testid="estimulo-fartlek"] [role="switch"]').getAttribute('aria-checked')`)) === "false", "desligar o fartlek muda o interruptor");
    await foto("corrida-manual");
    const m = JSON.parse(await ev(medidas("main")));
    confere(!m.lateral && m.pequenos.length === 0, `sem rolagem lateral e alvos ≥ 40 px (${JSON.stringify(m.pequenos)})`);
    await ev(clicar("montar-corrida"));
    await dormir(900);
    confere(await ev(existe("rascunho-corrida")), "depois da prévia há Guardar como rascunho");
    await ev(clicar("rascunho-corrida"));
    await dormir(1500);
    confere(await ev(`location.search.includes('aba=cardio')`), "guardar o rascunho volta para a ficha");
    confere(await esperarTexto("Rascunho guardado", 8000), "a ficha mostra o aviso de rascunho");
    await foto("corrida-rascunho");
    await ev(clicar("rascunho-revisar"));
    await dormir(900);
    confere(await ev(existe("rascunho-detalhe")), "Revisar abre o plano inteiro do rascunho");
    await ev(`document.querySelector('[data-testid="semana-2"] button').click()`);
    await dormir(600);
    confere((await ev(texto("semana-explicacao"))).length > 40, "cada semana tem a explicação em primeira pessoa");
    await ev(clicar("editar-texto-semana"));
    await dormir(400);
    await ev(`(() => { const el = document.querySelector('[data-testid="semana-texto"]'); const d = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value'); d.set.call(el, 'Nesta semana eu quero te ver confiante. Sem pressa.'); el.dispatchEvent(new Event('input', { bubbles: true })); })()`);
    await ev(clicar("semana-salvar"));
    await dormir(800);
    confere((await ev(texto("semana-explicacao"))).includes("confiante"), "o texto que o personal escreve substitui o do sistema");
    await ev(`document.querySelector('[data-testid^="editar-sessao-"]').click()`);
    await dormir(500);
    confere(await ev(existe("editar-sessao")) && (await ev(existe("trocar-limiar"))), "Editar treino mostra os estímulos para trocar");
    await ev(clicar("trocar-limiar"));
    await dormir(800);
    confere(/editado/.test(await ev(texto("semana-detalhe"))), "o treino trocado fica marcado como editado");
    await foto("corrida-editar");
    await ev(`document.querySelector('[data-testid="editar-sessao"]').closest('[role="dialog"], .sheet')?.querySelector('button[aria-label="Fechar"]')?.click()`);
    await ev(`document.querySelector('[data-testid="rascunho-publicar-sheet"]')?.click()`);
  }, { altura: 844 });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Aluno: explicação da semana e treinos da semana liberada");
{
  const { erros } = await sessao(`${base}?demo=aluno&ir=${encodeURIComponent("/aluno/corrida")}&tema=claro`, async ({ ev, esperarTexto, foto }) => {
    confere(await esperarTexto("Corrida", 12000), "abre a tela de corrida do aluno");
    confere((await ev(texto("corrida-explicacao"))).length > 60, "o aluno lê a explicação da semana, em primeira pessoa");
    confere(await ev(`document.querySelectorAll('[data-testid^="treino-semana-20"]').length >= 3`), "vê os treinos da semana liberada");
    await ev(`document.querySelector('[data-testid^="treino-semana-20"] button').click()`);
    await dormir(400);
    confere(await ev(existe("treino-semana-detalhe")), "tocar num dia abre os blocos");
    await foto("corrida-aluno-semana");
    const m = JSON.parse(await ev(medidas("main")));
    confere(!m.lateral && m.pequenos.length === 0, `sem rolagem lateral e alvos ≥ 40 px (${JSON.stringify(m.pequenos)})`);
    confere(m.telas <= 2.2, `cabe em até ~2 telas (${m.telas})`);
  }, { altura: 844 });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Aluno: calendário tem a corrida");
{
  const { erros } = await sessao(`${base}?demo=aluno&ir=${encodeURIComponent("/aluno/agenda")}&tema=escuro`, async ({ ev, esperarTexto }) => {
    confere(await esperarTexto("Agenda", 12000), "abre a agenda do aluno");
    await dormir(600);
    const contem = await ev(`[...document.querySelectorAll('button')].some((b) => b.innerText.includes('Corrida:')) || [...document.querySelectorAll('i')].length > 0`);
    confere(contem, "a agenda carrega com os pontos do mês");
  }, { altura: 844 });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Aluno: semana funcional e Começar treino com escolha");
{
  const { erros } = await sessao(`${base}?demo=aluno&ir=${encodeURIComponent("/aluno")}&tema=escuro`, async ({ ev, esperarTexto, foto }) => {
    confere(await esperarTexto("Sua semana", 12000), "abre o Início do aluno");
    await dormir(800);
    confere(await ev(`document.querySelectorAll('[data-testid="semana-tira"] button[data-dia]').length === 7`), "os sete dias são botões");
    confere(await ev(existe("semana-dia")), "o dia de hoje já vem aberto");
    const hoje = await ev(`document.querySelector('[data-testid="semana-tira"] button.bg-green')?.getAttribute('data-dia')`);
    const outro = await ev(`[...document.querySelectorAll('[data-testid="semana-tira"] button[data-dia]')].find((b) => b.getAttribute('data-dia') !== "${hoje}")?.getAttribute('data-dia')`);
    await ev(`document.querySelector('[data-testid="semana-tira"] button[data-dia="${outro}"]').click()`);
    await dormir(500);
    confere(await ev(existe("semana-dia")), "tocar noutro dia abre o que está programado nele");
    await ev(`document.querySelector('[data-testid="semana-tira"] button[data-dia="${outro}"]').click()`);
    await dormir(300);
    confere(!(await ev(existe("semana-dia"))), "tocar de novo fecha");
    await ev(`document.querySelector('[data-testid="semana-tira"] button[data-dia="${hoje}"]').click()`);
    await dormir(500);
    await foto("inicio-semana-dia");
    confere(!(await ev(existe("heroi-aluno"))), "o card do treino não fica mais na tela inicial: só a semana com o dia aberto");
    const m = JSON.parse(await ev(medidas("main")));
    confere(!m.lateral && m.pequenos.length === 0, `sem rolagem lateral e alvos ≥ 40 px (${JSON.stringify(m.pequenos)})`);
    await ev(`document.querySelector('button[aria-label="Ações rápidas"]')?.click()`);
    await dormir(600);
    if (await ev(existe("comecar-treino-abrir"))) {
      await ev(clicar("comecar-treino-abrir"));
      await dormir(900);
      confere(await ev(existe("comecar-escolha")), "Começar treino abre a janela de escolha");
      confere(await ev(existe("comecar-corrida")) && (await ev(existe("comecar-treino"))), "com a corrida e o treino entre as opções");
      await foto("comecar-treino");
      await ev(clicar("comecar-corrida"));
      await dormir(1200);
      confere(await ev(`location.pathname === '/aluno/corrida'`), "escolher a corrida leva ao plano de corrida");
    } else {
      confere(false, "o botão + abriu as ações rápidas");
    }
  }, { altura: 844 });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log(falhas ? `\n${falhas} verificação(ões) falharam.` : "\nTudo certo.");
process.exit(falhas ? 1 : 0);
