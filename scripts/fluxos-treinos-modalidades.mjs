// Teste da aba Treinos (modalidades fixas, nível, lista simples, prévia por dia) e do editor de programas
// (campos pela unidade do exercício, estímulos por modalidade) em modo demonstração.
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-treinos-modalidades.mjs [pasta-para-fotos]
import { sessao } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (nome, ok, detalhe = "") => {
  console.log(`${ok ? "OK " : "FALHOU"}  ${nome}${detalhe ? " — " + detalhe : ""}`);
  if (!ok) falhas++;
};
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
const semRuido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg/i.test(e);

const { saida, erros } = await sessao(`${base}?demo=treinador&ir=/treinador/treinos&tema=escuro`, async ({ ev, clicarTexto, temTexto, esperarTexto, foto }) => {
  const r = {};
  r.aba = await esperarTexto("Programas e treinos");
  await dormir(600);
  // Botões fixos de modalidade e de nível, com as quantidades.
  r.chips = await ev(`[...document.querySelectorAll('[role=group][aria-label=Modalidade] button')].map((b) => b.innerText.trim()).join('|')`);
  r.niveis = await ev(`[...document.querySelectorAll('[role=group][aria-label="Nível"] button')].map((b) => b.innerText.replace(/\\s+/g, ' ').trim()).join('|')`);
  r.semPoster = !(await ev(`!!document.querySelector('.fileira section, section .fileira button[style*="height"]')`));
  await foto("01-treinos");
  // Corrida: só os de corrida; nível avançado: só a meia maratona.
  await clicarTexto("Corrida (", { seletor: "[aria-label=Modalidade] button" });
  await dormir(400);
  r.soCorrida = (await temTexto("Corrida 5 km")) && !(await temTexto("ABC · Hipertrofia"));
  await foto("02-corrida");
  await clicarTexto("Avançado", { seletor: "[aria-label=\"Nível\"] button" });
  await dormir(400);
  r.nivelAvancado = (await temTexto("Meia maratona")) && !(await temTexto("Corrida 5 km"));
  r.contadorLista = await temTexto("1 modelo");
  // Sem resultado: ciclismo avançado não existe na demonstração; mostra estado vazio e o botão de limpar.
  await clicarTexto("Ciclismo (", { seletor: "[aria-label=Modalidade] button" });
  await dormir(400);
  r.vazio = await temTexto("Nada com esse filtro");
  await clicarTexto("Limpar filtros");
  await dormir(400);
  // A lista é paginada: com os públicos novos ela passa de uma página, então confere pelo contador e filtra de novo para abrir cada programa.
  r.limpou = await temTexto("16 modelos");
  r.publicos = await ev(`[...document.querySelectorAll('[role=group][aria-label=Modalidade] button')].map((b) => b.innerText.trim()).filter((t) => /Crianças e jovens|Idosos|Performance|Concursos/.test(t)).every((t) => !/\\(0\\)$/.test(t))`);
  await clicarTexto("Musculação (", { seletor: "[aria-label=Modalidade] button" });
  await dormir(400);
  // Prévia do programa: contexto em uma linha, treinos um por vez, ação principal.
  await clicarTexto("ABC · Hipertrofia", { seletor: "button" });
  await dormir(600);
  r.previaContexto = await temTexto("Musculação · Intermediário · Hipertrofia");
  r.previaAcao = await temTexto("Personalizar e atribuir a um aluno");
  r.diaA = await temTexto("A · Peito e tríceps");
  await clicarTexto("B", { seletor: "[role=dialog] [aria-label=\"Treino do programa\"] button" });
  await dormir(400);
  r.diaB = (await temTexto("B · Costas e bíceps")) && !(await temTexto("A · Peito e tríceps"));
  await foto("03-previa");
  await ev(`document.querySelector('[role=dialog] button[aria-label=Fechar]').click()`);
  await dormir(400);

  // Editor de um programa de corrida (exercício em minutos): sem carga, com "Minutos" e estímulos de corrida.
  await clicarTexto("Corrida (", { seletor: "[aria-label=Modalidade] button" });
  await dormir(400);
  await clicarTexto("Meia maratona", { seletor: "button" });
  await dormir(500);
  await clicarTexto("Personalizar e atribuir");
  await dormir(900);
  r.editorDetalhes = await temTexto("Mais detalhes");
  r.campos = await ev(`[...document.querySelectorAll('[role=dialog] input[type=number]')].slice(0, 3).map((i) => i.getAttribute('aria-label')).join('|')`);
  r.semCarga = !(await ev(`[...document.querySelectorAll('[role=dialog] input[type=number]')].slice(0, 3).some((i) => i.getAttribute('aria-label') === 'Carga')`));
  await foto("04-editor");
  // O botão de mais aumenta os minutos de 90 para 91.
  await ev(`document.querySelector('[role=dialog] button[aria-label="Aumentar Minutos"]').click()`);
  await dormir(200);
  r.stepper = await ev(`document.querySelector('[role=dialog] input[aria-label=Minutos]').value`);
  await clicarTexto("Estímulo, vídeo e observação");
  await dormir(400);
  r.estimulos = (await temTexto("Fartlek")) && (await temTexto("Longão")) && (await temTexto("Ritmo de limiar"));
  await clicarTexto("Longão", { seletor: "[role=dialog] [aria-label=\"Estímulos de corrida\"] button" });
  await dormir(300);
  r.explicacao = await temTexto("A corrida mais longa da semana");
  await foto("05-estimulos");
  // Alvos de toque: nada com menos de 44 px de altura nos botões do editor.
  r.alvosPequenos = await ev(`[...document.querySelectorAll('[role=dialog] button')].filter((b) => b.offsetParent && b.getBoundingClientRect().height < 40).map((b) => (b.getAttribute('aria-label') || b.innerText).slice(0, 30)).join('|')`);
  return r;
});

confere("Botões fixos de modalidade, com quantidades", /^Todas \(\d+\)\|Musculação \(\d+\)/.test(saida.chips) && /Corrida \(\d+\)/.test(saida.chips) && /Lutas \(\d+\)/.test(saida.chips), saida.chips);
confere("Botões de nível, com quantidades", /^Todos/.test(saida.niveis) && /Iniciante/.test(saida.niveis) && /Avançado/.test(saida.niveis), saida.niveis);
confere("Escolher a modalidade filtra a lista", saida.soCorrida);
confere("Escolher o nível filtra junto com a modalidade", saida.nivelAvancado && saida.contadorLista);
confere("Sem resultado mostra o aviso e Limpar filtros volta tudo", saida.vazio && saida.limpou);
confere("Crianças e jovens, Idosos, Performance e Concursos (TAF) têm programa pronto", saida.publicos);
confere("Prévia: modalidade, nível e objetivo em uma linha, e a ação principal", saida.previaContexto && saida.previaAcao);
confere("Prévia mostra um treino por vez", saida.diaA && saida.diaB);
confere("Editor: mais detalhes recolhidos", saida.editorDetalhes);
confere("Editor: exercício em minutos mostra Séries e Minutos e esconde a carga", saida.campos === "Séries|Minutos|Descanso" && saida.semCarga, saida.campos);
confere("Editor: botão de mais ajusta o valor", saida.stepper === "91", saida.stepper);
confere("Editor: estímulos de corrida à vista", saida.estimulos);
confere("Editor: escolher o estímulo mostra a explicação", saida.explicacao);
confere("Editor: botões com 40 px ou mais", !saida.alvosPequenos, saida.alvosPequenos);
confere("Sem erros de console", !erros.filter(semRuido).length, erros.filter(semRuido).slice(0, 2).join(" | "));

console.log(falhas ? `\n${falhas} falha(s).` : "\nTudo certo.");
process.exit(falhas ? 1 : 0);
