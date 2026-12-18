// Teste do bloco "Antes de atribuir" ao enviar um programa a um aluno (modo demonstração): aviso do programa que o aluno já tem,
// encaixe com o que ele contou no diagnóstico, trocas pelos cuidados e atalho para a periodização.
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-antes-de-atribuir.mjs [pasta-para-fotos]
import { sessao } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (nome, ok, detalhe = "") => {
  console.log(`${ok ? "OK " : "FALHOU"}  ${nome}${detalhe ? " — " + detalhe : ""}`);
  if (!ok) falhas++;
};
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
const semRuido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg/i.test(e);

// Rebeca (demo-1): iniciante, quer emagrecer, tem cuidado com o joelho e já treina um programa em andamento.
const { saida, erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/alunos/demo-1?aba=treino")}&tema=escuro`, async ({ ev, clicarTexto, temTexto, esperarTexto, foto }) => {
  const r = {};
  r.aba = await esperarTexto("Atribuir um modelo de treino");
  await clicarTexto("Atribuir um modelo de treino");
  await dormir(1500);
  // Modelos indicados pelo diagnóstico ficam no topo, com o porquê; o primeiro é o de iniciante.
  r.indicados = await temTexto("Indicados para Rebeca");
  r.indicadoCerto = await ev(`(document.querySelector('[data-testid=indicado]')||{innerText:''}).innerText.includes('Full body (iniciante)')`);
  await clicarTexto("Personalizar e atribuir");
  await dormir(1200);
  r.bloco = await temTexto("Antes de atribuir a Rebeca");
  // Com avisos de atenção (aluna iniciante, programa intermediário) o bloco já vem aberto.
  r.abertoSozinho = await temTexto("Adaptar aos cuidados");
  r.jaTreina = await temTexto("já treina");
  r.adaptar = await temTexto("Adaptar aos cuidados");
  r.periodizar = await temTexto("Monte o ciclo completo com o assistente");
  await foto("01-antes-de-atribuir");
  // Troca pelos cuidados: ao aceitar, o exercício novo vai no lugar quando o programa é enviado.
  r.trocaOferecida = await ev(`!!document.querySelector('[data-testid=troca] button')`);
  await ev(`document.querySelector('[data-testid=troca] button').click()`);
  await dormir(400);
  r.trocaAplicada = await temTexto("Trocado");
  await foto("02-troca");
  // Mobilidade, alongamento, cardio e métodos: começam desligados; a sugestão do sistema entra com um toque.
  r.extras = await ev(`!!document.querySelector('[data-testid=extras-do-sistema]')`);
  r.extrasDesligados = (await temTexto("Só o treino")) && (await temTexto("Sem métodos avançados"));
  await clicarTexto("Mobilidade, alongamento e cardio", { seletor: "[data-testid=extras-do-sistema] button" });
  await dormir(700);
  await clicarTexto("Usar a sugestão");
  await dormir(500);
  r.sugestaoAceita = !(await temTexto("Só o treino"));
  await foto("03-extras");
  // Atribui: o aviso do programa atual não bloqueia nada.
  await clicarTexto("Atribuir ao aluno");
  await dormir(1200);
  r.atribuiu = await temTexto("Treino atribuído a Rebeca");
  return r;
});

confere("Aba do aluno com a lista de modelos", saida.aba);
confere("Modelos indicados para a aluna aparecem no topo", saida.indicados && saida.indicadoCerto);
confere("Bloco “Antes de atribuir a Rebeca” aparece no editor", saida.bloco);
confere("Bloco abre sozinho quando há aviso de atenção", saida.abertoSozinho);
confere("Avisa que a aluna já treina um programa", saida.jaTreina);
confere("Mostra a adaptação aos cuidados", saida.adaptar);
confere("Atalho para montar o ciclo com o assistente", saida.periodizar);
confere("Troca pelos cuidados é oferecida e pode ser aceita", saida.trocaOferecida && saida.trocaAplicada);
confere("Mobilidade, alongamento, cardio e métodos aparecem desligados", saida.extras && saida.extrasDesligados);
confere("Aceitar a sugestão liga mobilidade, alongamento e cardio", saida.sugestaoAceita);
confere("Atribui o programa", saida.atribuiu);
const errosReais = erros.filter(semRuido);
confere("Sem erros de console", errosReais.length === 0, errosReais.slice(0, 2).join(" | "));

console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo");
process.exit(falhas ? 1 : 0);
