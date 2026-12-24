// Ficha do aluno (data de nascimento, FC máxima automática, rotina de treino), check-in com dieta e álcool e o botão
// Mensagens no perfil, no modo demonstração.
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-ficha-rotina.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);
const digitar = (ev, seletor, valor) =>
  ev(`(() => { const el = document.querySelector(${JSON.stringify(seletor)}); Object.getOwnPropertyDescriptor(el.tagName === 'SELECT' ? HTMLSelectElement.prototype : el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype, 'value').set.call(el, ${JSON.stringify(valor)}); el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); return true; })()`);
const clicar = (ev, seletor) => ev(`(() => { const el = document.querySelector(${JSON.stringify(seletor)}); if (!el) return false; el.click(); return true; })()`);
const texto = (ev, seletor) => ev(`document.querySelector(${JSON.stringify(seletor)})?.innerText || ''`);
const anosAtras = (n) => {
  const d = new Date();
  d.setFullYear(d.getFullYear() - n);
  d.setDate(d.getDate() - 20);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

console.log("Cadastrar aluno: nascimento com idade e FC máxima na hora, e a rotina da semana");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/alunos/novo&tema=escuro`, async ({ ev, esperarTexto, temTexto, foto }) => {
    confere(await esperarTexto("Cadastrar aluno", 12000), "abre a tela Cadastrar aluno");
    confere(!(await ev(`!!document.querySelector('[data-testid="nascimento-fc"]')`)), "a data de nascimento fica recolhida em Mais detalhes");
    await ev(`document.querySelector('[data-testid="mais-detalhes"] button').click()`);
    await dormir(300);
    confere(await ev(`!!document.querySelector('[data-testid="nascimento-fc"]')`), "tem a data de nascimento (em Mais detalhes)");
    confere(await ev(`!!document.querySelector('[data-testid="rotina-semanal"]')`), "tem os dias de treino");
    confere(!(await ev(`!!document.querySelector('[data-testid="idade-calculada"]')`)), "sem data, não mostra idade");

    await digitar(ev, 'input[name="nome"]', "Paulo Ramos");
    await digitar(ev, 'input[name="email"]', "paulo@exemplo.com");
    await digitar(ev, 'input[name="dataNascimento"]', anosAtras(36));
    await dormir(300);
    confere(/36 anos/.test(await texto(ev, '[data-testid="idade-calculada"]')), "a data vira a idade (36 anos)");
    confere(/183/.test(await texto(ev, '[data-testid="fc-max-auto"]')), "e a FC máxima estimada (208 − 0,7 × 36 = 183)");
    await foto("cadastro-nascimento");

    // Online: só os dias, sem horário.
    await clicar(ev, '[data-testid="rotina-dia-2"]');
    await clicar(ev, '[data-testid="rotina-dia-4"]');
    await dormir(200);
    confere(!(await ev(`!!document.querySelector('[data-testid="rotina-hora-2"]')`)), "consultoria: não pede horário");

    // Presencial: pede o horário de cada dia.
    await clicar(ev, '[data-formato="presencial"]');
    await dormir(300);
    confere((await ev(`!!document.querySelector('[data-testid="rotina-hora-2"]')`)) && (await ev(`!!document.querySelector('[data-testid="rotina-hora-4"]')`)), "presencial: um horário para cada dia escolhido");
    await foto("cadastro-rotina-presencial");
    await digitar(ev, '[data-testid="rotina-hora-2"]', "");
    await clicar(ev, '[data-testid="concluir-cadastro"]');
    await dormir(400);
    confere(await temTexto("Informe o horário de cada dia"), "horário vazio: avisa antes de salvar");
    await digitar(ev, '[data-testid="rotina-hora-2"]', "07:30");
    await digitar(ev, '[data-testid="rotina-hora-4"]', "19:00");
    await clicar(ev, '[data-testid="concluir-cadastro"]');
    await dormir(900);
    confere(await ev(`!!document.querySelector('[data-testid="aluno-cadastrado"]')`), "cadastra");
    const r = await texto(ev, '[data-testid="rotina-cadastrada"]');
    confere(/Ter 07:30/.test(r) && /Qui 19:00/.test(r) && /agenda/.test(r), `mostra a rotina e que já está na agenda (${r.replace(/\s+/g, " ").slice(0, 80)})`);
    await foto("cadastro-feito");
  });
  confere(erros.filter(ruido).length === 0, `sem erros de console${erros.filter(ruido).length ? ": " + erros.filter(ruido)[0] : ""}`);
}

console.log("Perfil do aluno: idade, FC máxima, rotina, botão Mensagens e edição");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/alunos/demo-2&tema=escuro`, async ({ ev, esperarTexto, temTexto, foto }) => {
    confere(await esperarTexto("João Pedro", 12000), "abre o perfil do João");
    confere(/34 anos/.test(await ev(`document.body.innerText`)) && /FC máx\. 184 bpm/.test(await ev(`document.body.innerText`)), "mostra a idade e a FC máxima");
    confere(/Seg 18:00 · Qua 18:00 · Sex 07:00/.test(await texto(ev, '[data-testid="rotina-do-aluno"]')), "mostra a rotina (dias e horários)");
    const botao = await texto(ev, '[data-testid="abrir-mensagens"]');
    confere(/Mensagens/.test(botao), "tem o botão Mensagens no perfil");
    confere((await texto(ev, '[data-testid="mensagens-nao-lidas"]')).trim() === "2", "com a contagem de mensagens novas (2)");
    const abas = await ev(`Array.from(document.querySelectorAll('[role="tablist"][aria-label="Seções do aluno"] [role="tab"]')).map((b) => b.innerText.trim()).join('|')`);
    confere(!/Mensagens/.test(abas) && /Resumo/.test(abas), `Mensagens saiu das abas (${abas})`);
    await foto("perfil-mensagens");

    // Editar dados: nascimento, FC medida e rotina.
    await ev(`(() => { const b = Array.from(document.querySelectorAll('button')).find((x) => /editar dados do aluno/i.test(x.innerText)); b && b.click(); return !!b; })()`);
    await dormir(500);
    confere(await ev(`!!document.querySelector('[data-testid="nascimento-fc"]')`), "edição: tem a data de nascimento");
    confere(/34 anos/.test(await texto(ev, '[data-testid="idade-calculada"]')), "edição: idade calculada da data");
    confere(await ev(`!!document.querySelector('input[name="fcMax"]')`), "edição: campo da FC máxima medida (opcional)");
    confere((await ev(`document.querySelector('[data-testid="rotina-dia-1"]')?.getAttribute('aria-pressed')`)) === "true" && (await ev(`document.querySelector('[data-testid="rotina-hora-5"]')?.value`)) === "07:00", "edição: rotina já marcada com os horários");
    await foto("perfil-editar");
  });
  confere(erros.filter(ruido).length === 0, `sem erros de console${erros.filter(ruido).length ? ": " + erros.filter(ruido)[0] : ""}`);
}

console.log("Mensagens em tela própria; avisos antigos (?aba=mensagens) levam para lá");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/alunos/demo-2&tema=escuro`, async ({ ev, esperarTexto, foto }) => {
    await esperarTexto("João Pedro", 12000);
    await clicar(ev, '[data-testid="abrir-mensagens"]');
    await dormir(900);
    confere(/\/treinador\/alunos\/demo-2\/mensagens$/.test(await ev(`location.pathname`)), "o botão abre /mensagens do aluno");
    confere(await ev(`!!document.querySelector('[data-testid="mensagens-aluno"]')`), "tela de mensagens do aluno");
    confere(await ev(`!!document.querySelector('textarea[aria-label="Mensagem"]')`), "com o campo para escrever");
    await foto("mensagens-aluno");
  });
  confere(erros.filter(ruido).length === 0, "sem erros de console");
  const velho = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/alunos/demo-2?aba=mensagens")}&tema=escuro`, async ({ ev, esperarTexto }) => {
    await esperarTexto("Mensagens", 12000);
    await dormir(900);
    confere(/\/treinador\/alunos\/demo-2\/mensagens$/.test(await ev(`location.pathname`)), "aviso antigo (?aba=mensagens) cai na tela de mensagens");
  });
  confere(velho.erros.filter(ruido).length === 0, "sem erros de console");
}

console.log("Check-in de chegada (atendimento): dieta, álcool, hidratação, humor");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/atendimento/demo-2&tema=escuro`, async ({ ev, esperarTexto, temTexto, foto }) => {
    confere(await esperarTexto("chegou hoje", 12000), "abre o check-in");
    confere((await temTexto("Humor")) && (await temTexto("Alimentação e hábitos")), "tem Humor e a seção Alimentação e hábitos");
    confere((await temTexto("Seguiu a dieta?")) && (await temTexto("Comeu antes do treino?")) && (await temTexto("Bebida alcoólica")) && (await temTexto("Hidratação")), "dieta, refeição, álcool e hidratação");
    await clicar(ev, '[data-testid="checkin-dieta-parte"]');
    await clicar(ev, '[data-testid="checkin-alcool-muito"]');
    await clicar(ev, '[data-testid="checkin-agua-pouca"]');
    await dormir(200);
    confere((await ev(`document.querySelector('[data-testid="checkin-alcool-muito"]').getAttribute('aria-checked')`)) === "true", "marca a opção tocada");
    await clicar(ev, '[data-testid="checkin-alcool-muito"]');
    await dormir(150);
    confere((await ev(`document.querySelector('[data-testid="checkin-alcool-muito"]').getAttribute('aria-checked')`)) === "false", "tocar de novo desmarca");
    await clicar(ev, '[data-testid="checkin-alcool-muito"]');
    await foto("checkin-chegada");
    await ev(`(() => { const b = Array.from(document.querySelectorAll('button')).find((x) => /registrar check-in/i.test(x.innerText)); b && b.click(); return !!b; })()`);
    await dormir(1200);
    confere(/\/treinador\/atendimento\/demo-2/.test(await ev(`location.pathname`)) && (await ev(`document.body.innerText`)).toLowerCase().includes('treino'), 'registrou o check-in e seguiu para o treino');
    await foto("checkin-registrado");
  });
  confere(erros.filter(ruido).length === 0, `sem erros de console${erros.filter(ruido).length ? ": " + erros.filter(ruido)[0] : ""}`);
}

console.log("Check-in do mês (aluno): alimentação e bebida alcoólica");
{
  const { erros } = await sessao(`${base}?demo=aluno&ir=/aluno/checkin&tema=escuro`, async ({ ev, esperarTexto, temTexto, foto }) => {
    confere(await esperarTexto("adesão à rotina", 12000), "abre o check-in do mês");
    confere(await temTexto("1 de 6"), "agora são 6 perguntas");
    const nota = async (n) => {
      await ev(`(() => { const b = Array.from(document.querySelectorAll('button.aspect-square')).filter((x) => x.innerText.trim() === '${n}')[0]; b && b.click(); return !!b; })()`);
      await dormir(450);
    };
    await nota(4);
    await nota(3);
    await nota(5);
    confere(await temTexto("alimentação"), "pergunta da alimentação / dieta");
    await foto("checkin-mes-dieta");
    await nota(4);
    confere(await temTexto("bebida alcoólica"), "pergunta sobre bebida alcoólica");
    await foto("checkin-mes-alcool");
    await clicar(ev, '[data-testid="checkin-alcool-pouco"]');
    await dormir(500);
    confere(await temTexto("6 de 6"), "depois vem o campo livre (6 de 6)");
    await ev(`(() => { const b = Array.from(document.querySelectorAll('button')).find((x) => /enviar balanço/i.test(x.innerText)); b && b.click(); return !!b; })()`);
    await dormir(700);
    confere(await temTexto("Balanço do mês enviado"), "envia");
  });
  confere(erros.filter(ruido).length === 0, `sem erros de console${erros.filter(ruido).length ? ": " + erros.filter(ruido)[0] : ""}`);
}

console.log(falhas ? `\n${falhas} verificação(ões) falharam.` : "\nTudo certo.");
process.exit(falhas ? 1 : 0);
