// Diagnóstico do aluno (modo demonstração): o aluno responde o formulário de treino em cinco passos (tudo opcional) e o personal
// recebe a periodização já sugerida a partir das respostas, com o que ficou em branco explicado e a alternativa usada.
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-diagnostico.mjs [pasta-de-fotos]
import { sessao, dormir, trazerDecisao, textoDoCartao } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);
const clicar = (testid) => `document.querySelector('[data-testid="${testid}"]').click()`;
const chip = (grupo, rotulo) => `[...document.querySelectorAll('[role=group][aria-label=${JSON.stringify(grupo)}] button')].find((b) => b.innerText.trim() === ${JSON.stringify(rotulo)}).click()`;
const medidas = (raiz) => `JSON.stringify({ lateral: document.documentElement.scrollWidth > innerWidth + 1, telas: +(document.documentElement.scrollHeight / innerHeight).toFixed(2), pequenos: [...document.querySelectorAll(${JSON.stringify(raiz)} + ' button:not([aria-label=Fechar]):not([role=switch])')].filter((b) => { const r = b.getBoundingClientRect(); return r.height > 0 && (r.height < 43.5 || r.width < 43.5); }).map((b) => (b.getAttribute('aria-label') || b.innerText || '').slice(0, 30)) })`;

for (const tema of ["escuro", "claro"]) {
  console.log(`Aluno: perfil de treino (${tema}, 390×844)`);
  const { erros } = await sessao(`${base}?demo=aluno&ir=/aluno&tema=${tema}`, async ({ ev, esperarTexto, temTexto, clicarTexto, foto }) => {
    confere(await esperarTexto("Conte sobre o seu treino", 12000), "o Início convida a responder o perfil de treino");
    await ev(clicar("pedido-diagnostico"));
    await dormir(800);
    confere((await ev(`location.pathname`)) === "/aluno/diagnostico", "o convite abre o formulário");
    confere(await temTexto("Seu objetivo") && await temTexto("0 de"), "começa no primeiro passo, sem nada respondido");
    await ev(chip("Qual é o seu principal objetivo?", "Emagrecer"));
    await ev(chip("O que você quer treinar?", "Musculação"));
    await ev(chip("Quer dar mais atenção a alguma parte do corpo?", "Glúteos"));
    await dormir(300);
    confere(await temTexto("3 de"), "o contador acompanha as respostas");
    let m = JSON.parse(await ev(medidas("[data-testid=diagnostico-aluno]")));
    confere(!m.lateral && m.pequenos.length === 0 && m.telas <= 1.7, `passo 1: sem rolagem lateral, alvos de 44px e até 1,7 tela (${m.telas}; pequenos: ${JSON.stringify(m.pequenos)})`);
    await foto(`diagnostico-passo1-${tema}`);
    await ev(clicar("diagnostico-continuar"));
    await dormir(400);
    confere(await temTexto("Sua rotina de treino"), "segue para a rotina");
    confere(!(await ev(`!!document.querySelector('[data-testid="pergunta-equipamentos"]')`)), "equipamentos de casa só aparecem para quem treina em casa");
    await ev(chip("Quantos dias por semana você consegue treinar?", "4"));
    await ev(chip("Quanto tempo você tem por treino?", "45 min"));
    await ev(chip("Onde você vai treinar?", "Em casa"));
    await dormir(300);
    confere(await ev(`!!document.querySelector('[data-testid="pergunta-equipamentos"]')`), "treinar em casa pergunta os equipamentos");
    m = JSON.parse(await ev(medidas("[data-testid=diagnostico-aluno]")));
    confere(!m.lateral && m.pequenos.length === 0 && m.telas <= 1.7, `passo 2: alvos de 44px e até 1,7 tela (${m.telas}; pequenos: ${JSON.stringify(m.pequenos)})`);
    await foto(`diagnostico-passo2-${tema}`);
    await ev(clicar("diagnostico-continuar"));
    await dormir(400);
    await ev(chip("Sente dor ou tem lesão em algum lugar?", "Joelho"));
    await dormir(300);
    confere(await ev(`!!document.querySelector('[data-testid="pergunta-dorTexto"]')`), "marcar uma dor abre o campo para explicar");
    await ev(chip("Sente dor ou tem lesão em algum lugar?", "Não sinto nada"));
    await dormir(300);
    confere(!(await ev(`!!document.querySelector('[data-testid="pergunta-dorTexto"]')`)), "“Não sinto nada” solta a dor marcada e esconde o campo");
    m = JSON.parse(await ev(medidas("[data-testid=diagnostico-aluno]")));
    confere(!m.lateral && m.pequenos.length === 0 && m.telas <= 1.7, `passo 3: alvos de 44px e até 1,7 tela (${m.telas}; pequenos: ${JSON.stringify(m.pequenos)})`);
    await foto(`diagnostico-passo3-${tema}`);
    await ev(clicar("diagnostico-continuar"));
    await dormir(400);
    await ev(chip("Quanto você dorme, em média?", "6 a 7 h"));
    await ev(clicar("diagnostico-continuar"));
    await dormir(400);
    confere(await temTexto("Esporte e provas"), "o passo seguinte pergunta de esporte, concurso e do material de teste");
    m = JSON.parse(await ev(medidas("[data-testid=diagnostico-aluno]")));
    confere(!m.lateral && m.pequenos.length === 0 && m.telas <= 1.7, `passo de esporte: alvos de 44px e até 1,7 tela (${m.telas}; pequenos: ${JSON.stringify(m.pequenos)})`);
    await ev(clicar("diagnostico-continuar"));
    await dormir(400);
    confere(await temTexto("Para fechar"), "o último passo fecha o formulário");
    m = JSON.parse(await ev(medidas("[data-testid=diagnostico-aluno]")));
    confere(!m.lateral && m.pequenos.length === 0 && m.telas <= 1.7, `passo 5: alvos de 44px e até 1,7 tela (${m.telas}; pequenos: ${JSON.stringify(m.pequenos)})`);
    await ev(clicar("diagnostico-enviar"));
    await dormir(1000);
    confere((await ev(`location.pathname`)) === "/aluno", "enviar volta ao Início");
    confere(!(await temTexto("Conte sobre o seu treino")), "depois de responder, o convite some do Início");
    await ev(`history.pushState({}, '', '/aluno/perfil'); dispatchEvent(new PopStateEvent('popstate'))`);
    await dormir(600);
    confere(await esperarTexto("Meu perfil de treino", 6000), "Conta tem a linha Meu perfil de treino");
    await ev(clicar("abrir-diagnostico"));
    await dormir(800);
    confere(await temTexto("Atualize quando algo mudar") && await temTexto("de") , "reabrir mostra as respostas de antes");
    confere(await ev(`document.querySelector('[data-testid="diagnostico-progresso"]').innerText.startsWith('7 de') || document.querySelector('[data-testid="diagnostico-progresso"]').innerText.startsWith('8 de')`), "as respostas voltam preenchidas (contador > 0)");
  }, { altura: 844 });
  confere(!erros.some(ruido), `(${tema}) sem erros de console`);
}

for (const tema of ["escuro", "claro"]) {
  console.log(`Personal: periodização sugerida pelo diagnóstico (${tema}, 390×844)`);
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/alunos/demo-1/gerar-plano?auto=1")}&tema=${tema}`, async ({ ev, esperarTexto, temTexto, foto }) => {
    confere(await esperarTexto("Diagnóstico do aluno", 15000), "o aviso abre a montagem com o painel do diagnóstico");
    await dormir(1200);
    confere(await ev(`!!document.querySelector('[aria-label="Passo 2 de 3"]')`), "cai direto na sugestão (passo 3), sem passar pelos filtros");
    confere(await temTexto("Atribuir agora"), "o botão Atribuir já está à mão");
    confere(await temTexto('"burpee"'), "o exercício que o aluno quer evitar vira aviso para conferir");
    confere(await temTexto("Casamento"), "a meta com data aparece no aviso");
    await ev(clicar("ver-usados"));
    await dormir(300);
    confere(await temTexto("Aluno respondeu") && await temTexto("Sua ficha"), "mostra o que veio do aluno e o que veio da ficha");
    const m = JSON.parse(await ev(medidas("body")));
    confere(!m.lateral, "sem rolagem lateral");
    await foto(`diagnostico-personal-${tema}`);
  }, { altura: 844 });
  confere(!erros.some(ruido), `(${tema}) sem erros de console`);
}

console.log("Personal: aluno que deixou em branco (alternativas) e pedido do diagnóstico");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/alunos/demo-3/gerar-plano")}&tema=escuro`, async ({ ev, esperarTexto, temTexto, foto }) => {
    confere(await esperarTexto("Montar com o diagnóstico", 15000), "no passo 1 há a opção Montar com o diagnóstico");
    confere(await temTexto("ainda não respondeu"), "diz que o aluno ainda não respondeu e que usa alternativas seguras");
    await ev(clicar("montar-com-diagnostico"));
    await dormir(1500);
    confere(await ev(`!!document.querySelector('[aria-label="Passo 2 de 3"]')`), "mesmo sem respostas a sugestão sai pronta");
    confere(await temTexto("O aluno ainda não respondeu o diagnóstico"), "avisa o personal que o aluno não respondeu");
    confere(await temTexto("Em branco: o que o sistema assumiu") && await temTexto("Comecei como iniciante"), "cada lacuna traz o que foi assumido e a alternativa");
    await foto("diagnostico-em-branco");
    await ev(clicar("pedir-diagnostico"));
    await dormir(700);
    confere(await temTexto("Pedido enviado"), "Pedir o diagnóstico avisa o aluno");
  }, { altura: 844 });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Personal: a fila oferece pedir ou usar o diagnóstico");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador?fila=1")}&tema=escuro`, async ({ ev, esperarTexto, temTexto }) => {
    await esperarTexto("Fila de decisões", 12000);
    await dormir(800);
    confere(await trazerDecisao(ev, "Marina Costa"), "Marina está na fila");
    confere(/ainda não respondeu o diagnóstico/.test(await textoDoCartao(ev)), "o motivo diz que falta o diagnóstico");
    const pedir = `[...document.querySelectorAll('[data-testid="decisao"] button')].find((b) => b.innerText.trim() === 'Pedir diagnóstico')`;
    confere(await ev(`!!${pedir}`), "há o botão Pedir diagnóstico");
    await ev(`${pedir}.click()`);
    await dormir(700);
    confere(await temTexto("Pedido enviado a Marina"), "pedir confirma o envio");
  });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Personal: regra do cadastro e automação");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/convidar&tema=escuro`, async ({ ev, esperarTexto, temTexto }) => {
    confere(await esperarTexto("Pedir o perfil de treino ao aluno novo", 12000), "Convidar alunos tem a regra do perfil de treino");
    const ligado = () => ev(`document.querySelector('[aria-label="Pedir o perfil de treino ao aluno novo"]').getAttribute('aria-checked')`);
    confere((await ligado()) === "true", "vem ligada por padrão");
    await ev(`document.querySelector('[aria-label="Pedir o perfil de treino ao aluno novo"]').click()`);
    await dormir(700);
    confere((await ligado()) === "false" && await temTexto("Você ainda pode pedir"), "o personal desliga e a explicação muda");
  });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log(falhas ? `\n${falhas} verificação(ões) falharam.` : "\nTudo certo.");
process.exit(falhas ? 1 : 0);
