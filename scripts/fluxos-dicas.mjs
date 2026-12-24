// Dicas do personal (modo demonstração): o personal liga o envio, escolhe os dias, escreve, pausa e apaga dicas e adiciona sugestões;
// o aluno lê em Conta > Dicas do seu personal e, pelo destino do aviso, vê a dica destacada.
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-dicas.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);
const clicar = (testid) => `document.querySelector('[data-testid="${testid}"]').click()`;
const preencher = (ev, seletor, valor) =>
  ev(`(() => { const el = document.querySelector(${JSON.stringify(seletor)}); const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement : HTMLInputElement; Object.getOwnPropertyDescriptor(proto.prototype, 'value').set.call(el, ${JSON.stringify(valor)}); el.dispatchEvent(new Event('input', { bubbles: true })); })()`);
const escolher = (ev, seletor, valor) =>
  ev(`(() => { const el = document.querySelector(${JSON.stringify(seletor)}); Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(el, ${JSON.stringify(valor)}); el.dispatchEvent(new Event('change', { bubbles: true })); })()`);
const botao = (rotulo) => `[...document.querySelectorAll('button')].find((b) => b.innerText.trim() === ${JSON.stringify(rotulo)})`;
const medidas = (raiz) => `JSON.stringify({ lateral: document.documentElement.scrollWidth > innerWidth + 1, telas: +(document.documentElement.scrollHeight / innerHeight).toFixed(2), pequenos: [...document.querySelectorAll(${JSON.stringify(raiz)} + ' button:not([aria-label=Fechar]):not([role=switch])')].filter((b) => { const r = b.getBoundingClientRect(); return r.height > 0 && (r.height < 43.5 || r.width < 43.5); }).map((b) => (b.getAttribute('aria-label') || b.innerText || '').slice(0, 30)) })`;

for (const tema of ["escuro", "claro"]) {
  console.log(`Personal: Dicas para alunos (${tema}, 390×844)`);
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent('/treinador/mensagens?aba=enviar&formato=dica')}&tema=${tema}`, async ({ ev, esperarTexto, temTexto, clicarTexto, foto }) => {
    confere(await esperarTexto("Suas dicas", 12000), "Mensagens e avisos > Enviar > Dica abre a lista de dicas");
    await dormir(600);
    confere((await ev(`location.pathname`)) === "/treinador/mensagens", "as dicas moram em Mensagens e avisos");
    confere(await temTexto("Suas dicas · 5"), "lista as 5 dicas de exemplo");
    const m = JSON.parse(await ev(medidas("[data-testid=dicas-alunos]")));
    confere(!m.lateral && m.pequenos.length === 0, `sem rolagem lateral e com alvos de 44px (${m.telas} telas; pequenos: ${JSON.stringify(m.pequenos)})`);
    confere(m.telas <= 1.7, `cabe em até 1,7 tela (${m.telas})`);
    await foto(`dicas-personal-${tema}`);
    // dias da semana: tirar um e voltar; não deixa zerar
    const dias = () => ev(`[...document.querySelectorAll('[aria-label="Dias da semana em que as dicas saem"] button')].filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.getAttribute('aria-label'))`);
    confere(JSON.stringify(await dias()) === JSON.stringify(["segunda", "quarta", "sexta"]), "dias padrão: segunda, quarta e sexta");
    await ev(`document.querySelector('[aria-label="terça"]').click()`);
    await dormir(300);
    confere((await dias()).includes("terça"), "escolher a terça marca o dia");
    await ev(`document.querySelector('[aria-label="terça"]').click()`);
    await dormir(300);
    // interruptor: desligar esconde os dias, ligar volta
    await ev(`document.querySelector('[aria-label="Enviar dicas aos alunos"]').click()`);
    await dormir(400);
    confere(!(await ev(`!!document.querySelector('[aria-label="Dias da semana em que as dicas saem"]')`)), "desligar o envio esconde os dias");
    await ev(`document.querySelector('[aria-label="Enviar dicas aos alunos"]').click()`);
    await dormir(400);
    // nova dica
    await ev(clicar("nova-dica"));
    await dormir(500);
    confere(await ev(`document.querySelector('[data-testid="salvar-dica"]').disabled`), "sem título e texto não dá para salvar");
    await preencher(ev, '[data-testid="editor-dica"] input', "Alongue depois do treino");
    await preencher(ev, '[data-testid="editor-dica"] textarea', "Dois minutos de alongamento ajudam a soltar o corpo e a dormir melhor.");
    await ev(`[...document.querySelectorAll('[data-testid="editor-dica"] button')].find((b) => b.innerText.trim() === 'Recuperação').click()`);
    await ev(`[...document.querySelectorAll('[role=group][aria-label="Nível"] button')].find((b) => b.innerText.trim() === 'Iniciante').click()`);
    await dormir(200);
    const folha = JSON.parse(await ev(medidas("[role=dialog]")));
    confere(folha.pequenos.length === 0 && !folha.lateral, `a folha da dica tem alvos de 44px (pequenos: ${JSON.stringify(folha.pequenos)})`);
    await foto(`dicas-editor-${tema}`);
    await ev(clicar("salvar-dica"));
    await dormir(800);
    confere(await temTexto("Suas dicas · 6") && await temTexto("Alongue depois do treino"), "a dica nova entra na lista");
    confere(await temTexto("Recuperação · Iniciante · chega a 1 aluno"), "mostra o assunto, o público e para quantos alunos chega");
    // pausar
    await ev(`[...document.querySelectorAll('[data-testid="lista-dicas"] button')].find((b) => /Alongue depois/.test(b.innerText)).click()`);
    await dormir(400);
    await ev(`${botao("Pausar dica")}.click()`);
    await dormir(700);
    confere(await temTexto("Pausada"), "pausar marca a dica como pausada");
    // apagar (pede confirmação)
    await ev(`[...document.querySelectorAll('[data-testid="lista-dicas"] button')].find((b) => /Alongue depois/.test(b.innerText)).click()`);
    await dormir(400);
    await ev(`${botao("Apagar")}.click()`);
    await dormir(300);
    await ev(clicar("confirmar-apagar-dica"));
    await dormir(700);
    confere(await temTexto("Suas dicas · 5") && !(await temTexto("Alongue depois do treino")), "apagar (com confirmação) tira a dica da lista");
    // sugestões prontas
    await ev(clicar("abrir-sugestoes"));
    await dormir(500);
    const sug = JSON.parse(await ev(medidas("[role=dialog]")));
    confere(sug.pequenos.length === 0, `as sugestões têm alvos de 44px (pequenos: ${JSON.stringify(sug.pequenos)})`);
    await foto(`dicas-sugestoes-${tema}`);
    await ev(`document.querySelector('[aria-label="Adicionar Água ao longo do dia"]').click()`);
    await dormir(700);
    await ev(`document.querySelector('[aria-label="Fechar"]').click()`);
    await dormir(400);
    confere(await temTexto("Suas dicas · 6"), "adicionar uma sugestão entra na lista");

    // biblioteca grande: filtrar por assunto, adicionar todas de um assunto e todas de uma vez; a lista mostra aos poucos
    await ev(clicar("abrir-sugestoes"));
    await dormir(500);
    await escolher(ev, 'select[aria-label="Filtrar sugestões por assunto"]', "rotina");
    await dormir(300);
    confere(await temTexto("Adicionar todas deste assunto (1)"), "filtrar por Rotina mostra a sugestão do assunto e o botão de adicionar todas dele");
    await ev(clicar("adicionar-todas"));
    await dormir(700);
    confere(await temTexto("Tudo já adicionado"), "depois de adicionar, o assunto fica completo");
    await escolher(ev, 'select[aria-label="Filtrar sugestões por assunto"]', "");
    await dormir(300);
    confere(await temTexto("Adicionar todas (6)"), "sem filtro, o botão soma o que ainda falta");
    await ev(clicar("adicionar-todas"));
    await dormir(800);
    await ev(`document.querySelector('[aria-label="Fechar"]').click()`);
    await dormir(500);
    confere(await temTexto("Suas dicas · 13"), "adicionar todas leva a lista a 13 dicas (sem limite)");
    const antes = await ev(`document.querySelectorAll('[data-testid="lista-dicas"] > button').length`);
    confere(antes === 10 && (await temTexto("Ver mais 3")), `a lista mostra 10 e oferece "Ver mais 3" (mostra ${antes})`);
    await ev(clicar("ver-mais"));
    await dormir(300);
    confere((await ev(`document.querySelectorAll('[data-testid="lista-dicas"] > button').length`)) === 13, "Ver mais mostra as 13");
    await escolher(ev, 'select[aria-label="Filtrar dicas por assunto"]', "comportamento");
    await dormir(300);
    confere((await ev(`document.querySelectorAll('[data-testid="lista-dicas"] > button').length`)) === 1, "filtrar por Comportamento mostra só a dica do assunto");
    await foto(`dicas-filtro-${tema}`);
  }, { altura: 844 });
  confere(!erros.some(ruido), `(${tema}) sem erros de console`);
}

console.log("Personal: Avisos e automações leva às dicas");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent('/treinador/regras?aba=avisos')}&tema=escuro`, async ({ ev, esperarTexto }) => {
    await esperarTexto("Avisos automáticos", 12000);
    await dormir(600);
    await ev(`[...document.querySelectorAll('[data-testid^="automacoes-"] button')].find((b) => /Automáticos|automáticos|Lembretes/.test(b.innerText))?.click()`);
    await dormir(400);
    const tem = await ev(`!!document.querySelector('[data-testid="abrir-dicas-alunos"]')`);
    if (!tem) await ev(`[...document.querySelectorAll('[data-testid^="automacoes-"] > button, [data-testid^="automacoes-"] [aria-expanded]')].forEach((b) => b.getAttribute('aria-expanded') === 'false' && b.click())`);
    await dormir(400);
    confere(await ev(`!!document.querySelector('[data-testid="abrir-dicas-alunos"]')`), "a regra Dicas do personal tem o botão Escolher dias e dicas");
    await ev(clicar("abrir-dicas-alunos"));
    await dormir(700);
    confere((await ev(`location.pathname + location.search`)) === "/treinador/mensagens?aba=enviar&formato=dica", "o botão leva às dicas, dentro de Mensagens e avisos");
  });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Personal: nível e objetivo na ficha do aluno");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/alunos/demo-1")}&tema=escuro`, async ({ ev, esperarTexto }) => {
    await esperarTexto("Rebeca", 12000);
    await dormir(600);
    await ev(`[...document.querySelectorAll('button')].find((b) => /Editar dados/.test(b.innerText))?.click()`);
    await dormir(600);
    const v = JSON.parse(await ev(`JSON.stringify({ nivel: document.querySelector('select[aria-label="Nível"]')?.value, objetivo: document.querySelector('select[aria-label="Objetivo"]')?.value })`));
    confere(v.nivel === "iniciante" && v.objetivo === "emagrecimento", `a ficha mostra nível e objetivo (${JSON.stringify(v)})`);
  });
  confere(!erros.some(ruido), "sem erros de console");
}

for (const tema of ["escuro", "claro"]) {
  console.log(`Aluno: Dicas do seu personal (${tema}, 390×844)`);
  const { erros } = await sessao(`${base}?demo=aluno&ir=/aluno/perfil&tema=${tema}`, async ({ ev, esperarTexto, temTexto, foto }) => {
    confere(await esperarTexto("Dicas do seu personal", 12000), "Conta tem a linha Dicas do seu personal");
    await ev(clicar("abrir-dicas"));
    await dormir(800);
    confere((await ev(`location.pathname`)) === "/aluno/dicas", "abre a tela de dicas do aluno");
    const n = await ev(`document.querySelectorAll('[data-testid="dica"], [data-testid="dica-destaque"]').length`);
    confere(n === 3, `lê só as dicas do nível e do objetivo dela (${n}: para todos, iniciante e emagrecer)`);
    confere(!(await temTexto("Progressão é o motor do ganho")) && !(await temTexto("Semana leve também é treino")), "as dicas de outro nível ou objetivo não aparecem");
    confere(await temTexto("recebida há 2 dias"), "mostra quando cada dica chegou");
    const m = JSON.parse(await ev(medidas("[data-testid=dicas-aluno]")));
    confere(!m.lateral && m.telas <= 1.7, `sem rolagem lateral e em até 1,7 tela (${m.telas})`);
    await foto(`dicas-aluno-${tema}`);
  }, { altura: 844 });
  confere(!erros.some(ruido), `(${tema}) sem erros de console`);
}

console.log("Aluno: o aviso leva à dica destacada");
{
  const { erros } = await sessao(`${base}?demo=aluno&ir=${encodeURIComponent("/aluno/dicas?dica=dica-2")}&tema=escuro`, async ({ ev, esperarTexto, foto }) => {
    await esperarTexto("Dicas do seu personal", 12000);
    await dormir(600);
    const d = JSON.parse(await ev(`JSON.stringify({ n: document.querySelectorAll('[data-testid="dica-destaque"]').length, primeira: document.querySelector('[data-testid="dica-destaque"], [data-testid="dica"]')?.getAttribute('data-testid'), texto: document.querySelector('[data-testid="dica-destaque"]')?.innerText.slice(0, 80) })`));
    confere(d.n === 1 && d.primeira === "dica-destaque" && /dietas radicais/.test(d.texto), `a dica do aviso vem destacada no alto (${d.texto})`);
    await foto("dicas-aluno-destaque");
  });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo");
process.exit(falhas ? 1 : 0);
