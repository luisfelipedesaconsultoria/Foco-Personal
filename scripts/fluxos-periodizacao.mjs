// Periodização: assistente do personal, grade de semanas, painel de ajustes e a visão do aluno (modo demonstração).
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-periodizacao.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);
const caminho = (ev) => ev(`location.pathname + location.search`);
const clicarAria = (ev, rotulo) => ev(`(() => { const b = document.querySelector('[aria-label="${rotulo}"]'); if (!b) return false; b.click(); return true; })()`);

console.log("Personal: assistente de periodização");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/alunos/demo-1/gerar-plano&tema=escuro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    await esperarTexto("Automática", 12000);
    confere((await temTexto("Manual")) && (await temTexto("Automática")), "passo 1: escolher entre montar de forma manual ou automática");
    await foto("periodizacao-modo");
    await clicarAria(ev, "Montar de forma automática");
    await dormir(600);
    await ev(`document.querySelector('[data-testid="ajustes-avancados"] button')?.click()`);
    await dormir(500);
    const secoes = ["Modalidade", "Perfil do aluno", "Tipo de periodização", "Mobilidade, alongamento e cardio", "Variáveis"];
    let todas = true;
    for (const t of secoes) todas = todas && (await temTexto(t));
    confere(todas, "passo 2: cinco seções recolhíveis (modalidade, perfil, tipo, mobilidade/alongamento/cardio, variáveis)");
    confere(await ev(`document.querySelectorAll('[data-secao] > button[aria-expanded="true"]').length === 1`), "só uma seção fica aberta por vez");
    confere((await temTexto("Musculação")) && (await temTexto("Calistenia")) && (await temTexto("Natação")) && (await temTexto("Lutas")) && (await temTexto("Ciclismo")), "a modalidade é perguntada: musculação, calistenia, natação, lutas, ciclismo...");
    await foto("periodizacao-modalidade");
    await clicarTexto("Perfil do aluno");
    await dormir(400);
    confere((await temTexto("Ganhar massa")) && (await temTexto("Treinos por semana")) && (await temTexto("Onde treina")) && (await temTexto("Intermediário")), "perfil: nível, objetivo, dias e local");
    confere((await temTexto("Quadril")) && (await temTexto("Pescoço")) && (await temTexto("Tornozelo")), "cuidados: joelho, lombar, ombro, quadril, pescoço, punho, tornozelo");
    await clicarTexto("Tipo de periodização");
    await dormir(400);
    confere((await temTexto("Deixar o app escolher")) && (await temTexto("Ondulatória")) && (await temTexto("Blocos e fases")) && (await temTexto("Esforço e tempo")), "um botão por família de periodização");
    confere((await ev(`document.querySelectorAll('[role="radiogroup"] [role="radio"]').length`)) <= 2, "os tipos de cada família ficam escondidos até tocar na família");
    await clicarTexto("Blocos e fases");
    await dormir(400);
    confere(await ev(`document.querySelectorAll('[aria-label="Blocos e fases"] [role="radio"]').length >= 2`), "tocar na família abre o submenu com os tipos dela");
    await clicarTexto("Em blocos");
    await dormir(400);
    confere((await temTexto("O ciclo é dividido em três blocos")) && (await temTexto("Combina com este aluno?")), "tocar num tipo mostra a explicação e se combina com o aluno");
    await foto("periodizacao-tipos");
    await clicarTexto("Mobilidade, alongamento e cardio");
    await dormir(500);
    confere((await temTexto("Sugestão para este aluno")) && (await temTexto("Mobilidade antes do treino")) && (await temTexto("Alongamento")) && (await temTexto("Cardio")), "pergunta se entra mobilidade, alongamento e cardio, com a sugestão do app");
    await foto("periodizacao-complementos");
    await ev(`document.querySelector('[data-secao="variaveis"] > button').click()`);
    await dormir(400);
    confere((await temTexto("Volume")) && (await temTexto("Esforço")) && (await temTexto("Foco das repetições")) && (await temTexto("Semana leve")), "mostra as variáveis do personal");
    await clicarTexto("Mais séries");
    await clicarTexto("Intenso");
    await clicarTexto("Tipo de periodização");
    await dormir(300);
    await clicarTexto("Deixar o app escolher");
    await dormir(300);
    await foto("periodizacao-filtros");
    await clicarTexto("Ver a sugestão");
    await dormir(900);
    confere(await temTexto("Mais séries · Esforço intenso"), "a sugestão lembra as variáveis aplicadas");
    confere(await temTexto("Ondulatória diária"), "sugere a periodização pelo perfil");
    confere((await temTexto("Por que esta")) && (await temTexto("Evidência moderada")), "explica por que e mostra o nível de evidência");
    await ev(`document.querySelector('details summary').click()`);
    await dormir(300);
    confere((await temTexto("Para quem serve")) && (await temTexto("Quando evitar")) && (await temTexto("O que a ciência diz")), "“Entender melhor” traz para quem serve, quando evitar e a ciência");
    confere((await temTexto("ABC · Hipertrofia")) && (await temTexto("Treinos que combinam")), "lista os treinos da biblioteca que combinam");
    await foto("periodizacao-sugestao");
    await clicarTexto("Volume progressivo com semana leve");
    await dormir(700);
    confere(await temTexto("Mais séries por semana tendem a render mais hipertrofia"), "trocar de periodização mostra a explicação da nova");
    confere(await temTexto("Duração do ciclo"), "a sugestão mostra a duração do ciclo");
    confere((await temTexto("Por que o treino é assim")) && (await temTexto("Orientação fixada para o aluno")), "tem a caixa de texto do por que e a orientação fixada");
    await ev(`(() => { const t = document.getElementById('rec-orientacao'); Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(t, 'Descanse 2 a 3 minutos nos treinos pesados.'); t.dispatchEvent(new Event('input', { bubbles: true })); })()`);
    await dormir(200);
    confere(await ev(`document.getElementById('rec-orientacao').value.startsWith('Descanse')`), "o personal escreve a orientação fixada");
    await foto("periodizacao-sugestao-recado");
    await clicarTexto("Ajustar as semanas antes");
    await dormir(700);
    confere(await temTexto("Semana a semana"), "passo 4 mostra as semanas editáveis");
    confere((await ev(`document.querySelectorAll('[aria-label^="Semana "][aria-expanded]').length`)) === 6, "o ciclo de volume tem 6 semanas");
    await clicarAria(ev, "Semana 2: Mais volume");
    await dormir(300);
    confere(await temTexto("Séries"), "tocar numa semana abre os campos editáveis");
    await clicarAria(ev, "Semana 2 mais uma série");
    await dormir(200);
    confere(await ev(`document.querySelector('[aria-label="Semana 2 séries"]').innerText.includes('+2')`), "o personal muda as séries da semana (a variável já tinha dado +1)");
    await foto("periodizacao-semanas");
    await clicarTexto("Eu aprovo antes");
    await dormir(200);
    confere(await ev(`document.querySelector('[role="radio"][aria-checked="true"]').innerText.includes('Eu aprovo antes')`), "escolhe aprovar os aumentos de carga");
    await clicarTexto("Atribuir ao aluno");
    await dormir(1500);
    confere(await temTexto("Periodização atribuída") || (await caminho(ev)).startsWith("/treinador/alunos/demo-1"), "atribui e volta para a ficha do aluno");
  });
  if (erros.some(ruido)) console.log(erros.filter(ruido).slice(0, 4));
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Personal: ajustes da semana");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador&tema=escuro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    await esperarTexto("por você", 12000);
    confere(await temTexto("esperam por você"), "o topo do início mostra quantos assuntos esperam");
    await ev(`document.querySelector('[data-testid="topo-atencao"]').click()`);
    await dormir(1200);
    confere((await caminho(ev)).startsWith("/treinador/atencao"), "a linha da Atenção, no topo, abre a tela Atenção");
    confere((await temTexto("Alunos para chamar")) && (await temTexto("João Pedro")) && (await temTexto("Enviar aviso")), "Atenção lista o aluno, o motivo e o aviso pronto");
    await foto("atencao-tela");
    await clicarTexto("Ver todos os ajustes dos treinos");
    await dormir(1200);
    confere((await caminho(ev)).startsWith("/treinador/ajustes"), "abre o painel completo dos ajustes");
    confere((await temTexto("Supino reto com barra: 60,00 kg")) || (await temTexto("Supino reto com barra: 60 kg")), "mostra o aumento sugerido com a carga de e para");
    confere((await temTexto("Dor: trocar exercício")) && (await temTexto("Voltando de pausa")), "mostra dor e retorno de pausa");
    confere(await temTexto("Aprovar todos os aumentos (2)"), "oferece aprovar todos os aumentos de uma vez");
    await foto("ajustes-painel");
    await clicarTexto("Aprovar todos os aumentos (2)");
    await dormir(900);
    confere((await temTexto("aumentos liberados")) && !(await temTexto("Aprovar todos os aumentos")), "aprova em lote");
    await clicarAria(ev, "Trocar Elevação lateral de João Pedro");
    await dormir(700);
    confere((await temTexto("Elevação lateral na polia")) && (await temTexto("Exercícios do mesmo grupo muscular")), "dor abre equivalentes do mesmo grupo muscular");
    await foto("ajustes-trocar");
    await clicarAria(ev, "Trocar por Elevação lateral na polia");
    await dormir(900);
    confere(!(await temTexto("Dor: trocar exercício")), "depois de trocar, o pedido some da lista");
    await clicarAria(ev, "Dispensar aviso de João Pedro") || await clicarTexto("Entendi");
    await dormir(700);
    confere(await temTexto("Nenhum aluno precisa de ajuste") || (await temTexto("Já resolvidos pelo app")), "a lista esvazia ou fica só com o que o app resolveu");
  });
  if (erros.some(ruido)) console.log(erros.filter(ruido).slice(0, 4));
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Aluno: semana do ciclo, faixa, esforço e versão curta");
{
  const { erros } = await sessao(`${base}?demo=aluno&ir=/aluno/treino&tema=escuro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    await esperarTexto("Semana 3 de 8", 12000);
    confere((await temTexto("Mais perto do limite")) && (await temTexto("8 a 10 repetições")) && (await temTexto("na reserva")), "mostra a semana, a meta de repetições e o esforço");
    confere((await temTexto("Orientação do seu personal")) && (await temTexto("Descanse 2 a 3 minutos")), "a orientação fixada pelo personal aparece à vista");
    await foto("aluno-semana");
    await clicarAria(ev, "Semana 3 de 8: Mais perto do limite. Toque para entender");
    await dormir(400);
    confere((await temTexto("Seu ciclo de treino")) && (await temTexto("Onde você está")) && (await temTexto("Por que o treino é assim")), "o ciclo mostra onde o aluno está e por que o personal prescreveu assim");
    confere((await temTexto("Você está aqui")) && (await temTexto("O ciclo todo")) && (await ev(`document.querySelectorAll('[aria-label="Semanas do seu ciclo"] li').length === 8`)), "mostra as 8 semanas do ciclo e a atual marcada");
    await foto("aluno-ciclo");
    await clicarTexto("Entendi");
    await dormir(300);
    confere(await ev(`/\\d ?[x×] ?8–12/.test(document.body.innerText)`), "a lista mostra a faixa de repetições (ex.: 4x8–12)");
    // Na sessão do dia A (com treino já começado) aparecem a faixa e o esforço da semana.
    await clicarTexto("Continuar sessão");
    await dormir(2400);
    confere(await temTexto("2 na reserva"), "na sessão aparece o esforço da semana (2 na reserva)");
    confere(await temTexto("8–12"), "e a faixa de repetições do exercício");
    await ev(`history.pushState({}, "", "/aluno/treino"); window.dispatchEvent(new PopStateEvent("popstate"))`);
    await dormir(1500);
    // Para a versão curta, um treino ainda não começado: o C.
    await ev(`[...document.querySelectorAll('button')].find((b) => b.innerText.split('\\n')[0].trim() === 'C' && b.innerText.includes('exercícios')).click()`);
    await dormir(700);
    await clicarTexto("Trocar e começar");
    await dormir(2400);
    await ev(`history.pushState({}, "", "/aluno/treino"); window.dispatchEvent(new PopStateEvent("popstate"))`);
    await dormir(1500);
    await clicarTexto("Mais opções do treino");
    await dormir(400);
    confere(await temTexto("Estou com pouco tempo hoje"), "oferece a versão curta antes de começar");
    await clicarTexto("Estou com pouco tempo hoje");
    await dormir(1200);
    confere(await temTexto("Versão curta de hoje"), "ativa a versão curta");
    await foto("aluno-versao-curta");
    await clicarTexto("Voltar ao completo");
    await dormir(1200);
    confere(!(await temTexto("Versão curta de hoje")), "volta ao treino completo");
  });
  if (erros.some(ruido)) console.log(erros.filter(ruido).slice(0, 4));
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Aluno: sugestão de carga com motivo");
{
  const { erros } = await sessao(`${base}?demo=aluno&ir=/sessao&tema=escuro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    await esperarTexto("Série", 12000);
    await ev(`document.querySelector('button[aria-label="Ver todos os exercícios do treino"]')?.click()`);
    await dormir(400);
    await ev(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))`);
    // Depois do supino (primeiro exercício do dia A em demonstração), o agachamento tem sugestão de subir; o leg press, de reduzir.
    confere((await temTexto("Hoje tente")) || (await temTexto("Hoje use")) || (await temTexto("Mantenha")), "mostra a sugestão de carga do exercício");
  });
  if (erros.some(ruido)) console.log(erros.filter(ruido).slice(0, 4));
  confere(!erros.some(ruido), "sem erros de console");
}

console.log(falhas ? `${falhas} falha(s)` : "Tudo certo");
process.exit(falhas ? 1 : 0);
