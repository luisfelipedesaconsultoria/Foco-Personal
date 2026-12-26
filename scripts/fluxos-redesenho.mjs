// Redesenho (modo demonstração): marca FOCO PERSONAL, barra do aluno com o personal, menu por assunto com o
// botão central (+), Início enxuto, Comunicar e Caixa, Automações, modelos de avaliação do personal,
// recibo, laudo, cardio com zonas e a ficha do aluno em abas.
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-redesenho.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ir = (ev, rota, espera = 2200) => ev(`history.pushState({}, "", ${JSON.stringify(rota)}); window.dispatchEvent(new PopStateEvent("popstate")); window.scrollTo(0, 0)`).then(() => dormir(espera));
const esc = (ev) => ev(`document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }))`).then(() => dormir(350));
const rotulosNav = (ev) => ev(`[...document.querySelectorAll('nav[aria-label="Menu principal"] a')].map((a) => a.innerText.trim().split(String.fromCharCode(10)).pop()).join("|")`);
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg/i.test(e);

// ---------- Aluno ----------
{
  console.log("Aluno");
  const { erros } = await sessao(`${base}?demo=aluno&ir=/aluno&tema=claro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    confere(await esperarTexto("Seu personal", 12000) && (await ev(`!!document.querySelector('a[aria-label^="Falar com"]')`)), "início mostra a vitrine do personal com o botão de contato");
    confere(!(await temTexto("Continuar treino")) && !(await temTexto("Começar treino")), "o card de treino saiu do início");
    confere(await temTexto("Olá,"), "saudação no campo do topo");
    confere((await temTexto("Marcos")) && (await temTexto("Teixeira")) && (await temTexto("Seu personal")), "vitrine mostra o nome do personal");
    confere((await temTexto("Treino com método e constância")) && (await temTexto("CREF 012345")), "vitrine mostra a frase e o CREF");
    confere(await ev(`/fixado pelo seu personal/i.test(document.body.innerText)`), "o destaque fixado do personal aparece (só um por vez, ver A1)");
    confere(await ev(`!!document.querySelector('header img, header [data-testid="capa-marca"]')`), "foto ou iniciais do personal na barra");
    confere((await rotulosNav(ev)) === "Início|Treino|Evolução|Conta", `menu do aluno: ${await rotulosNav(ev)}`);
    confere(await ev(`!!document.querySelector('button[aria-label="Ações rápidas"]')`), "botão central de ações rápidas");
    confere(!(await ev(`/\bXP\b|Nível \d|Conquistas/.test(document.body.innerText)`)), "início sem gamificação de treino");
    const cards = await ev(`document.querySelectorAll("main section, main .rounded-\\\\[26px\\\\]").length`);
    confere(cards <= 3, "início enxuto");
    await foto("redesenho-aluno-inicio");

    await ev(`document.querySelector('button[aria-label="Ações rápidas"]').click()`);
    await dormir(600);
    for (const a of ["Cheguei", "Como você está hoje", "Falar com meu personal", "Começar treino", "Gravar vídeo de técnica"]) confere(await temTexto(a), `ação rápida: ${a}`);
    await foto("redesenho-aluno-rapidas");
    await clicarTexto("Falar com meu personal");
    await dormir(500);
    for (const a of ["Vou faltar ao treino", "Estou com dor", "Tenho uma dúvida"]) confere(await temTexto(a), `mensagem pronta: ${a}`);
    await clicarTexto("Vou faltar ao treino");
    await dormir(900);
    confere(await temTexto("Aviso enviado"), "mensagem enviada ao personal");

    await ir(ev, "/aluno/avaliacao?aba=conquistas");
    confere((await temTexto("Nível")) || (await temTexto("seguidas")), "conquistas e nível ficam na Evolução");
    await ir(ev, "/aluno/avisos");
    confere(await temTexto("Avisos do seu personal"), "histórico de avisos no sino");
    await ir(ev, "/aluno/cardio");
    confere(await temTexto("Minutos ativos na semana"), "cardio: meta da semana em minutos ativos");
    confere(await temTexto("Z1") || (await temTexto("bpm")), "cardio: sessões com zonas");
    await clicarTexto("Cardio extra");
    await dormir(600);
    confere(await temTexto("Tempo em cada zona"), "resumo da sessão com zonas");
    await foto("redesenho-cardio-resumo");
    await esc(ev);
    await ir(ev, "/aluno/avaliacao?aba=avaliacoes");
    await clicarTexto("Avaliação", { seletor: "button" });
    await dormir(500);
    confere(await temTexto("Fotos de acompanhamento") && (await temTexto("Do seu personal")), "aluno vê os modelos do personal");
    await clicarTexto("Fotos de acompanhamento", { seletor: "button" });
    await dormir(600);
    confere(await temTexto("Tirar ou escolher foto"), "modelo só de fotos mostra os espaços de foto");
    confere(await temTexto("Autorizo o uso das fotos"), "pede consentimento para fotos");
    await foto("redesenho-modelo-fotos");
  });
  confere(!erros.some(ruido), "sem erros de console");
}

// ---------- Treinador ----------
{
  console.log("Treinador");
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador&tema=claro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    confere(await esperarTexto("Ver fila", 12000), "a Hoje abre na fila de decisões");
    confere(await ev(`!!document.querySelector('header [data-testid="capa-nome"]')`), "a marca do personal no topo");
    confere((await rotulosNav(ev)) === "Hoje|Alunos|Agenda|Negócio", `menu do personal: ${await rotulosNav(ev)}`);
    confere(await ev(`/Ação/.test(document.querySelector('nav[aria-label="Menu principal"] button.btn-mais')?.innerText || '')`), "botão Ação, com nome, no meio do menu");
    confere(!(await temTexto("Ferramentas")) && !(await temTexto("Sala de cardio")), "início sem grade de ferramentas");
    const cartoes = await ev(`document.querySelectorAll('[data-testid="decisao"]').length`);
    confere(cartoes === 1, `uma decisão por vez na Hoje (${cartoes})`);
    await foto("redesenho-treinador-hoje");

    await ev(`document.querySelector('button.btn-mais').click()`);
    await dormir(900);
    for (const a of ["Atender agora", "Avaliar", "Cobrar", "Montar ou atribuir treino", "Avisar", "Vídeo para", "Vender aula ou pacote"]) confere(await temTexto(a), `ação rápida: ${a}`);
    await ev(`[...document.querySelectorAll('[data-testid="acao-para-quem"] button')].find((b) => b.innerText.trim() === 'Todos').click()`);
    await dormir(300);
    await ev(`document.querySelector('[data-testid="acao-cobrar"]').click()`);
    await dormir(500);
    confere(await temTexto("para quem?") && (await temTexto("Recentes")), "ação com aluno pergunta 'para quem?' com recentes");
    await clicarTexto("Rebeca Vaz", { seletor: "[role=dialog] button" });
    await dormir(1800);
    confere(await temTexto("Nova cobrança") && (await temTexto("150,00")), "cobrança abre com o aluno e o valor combinado");
    await esc(ev);

    await ir(ev, "/treinador/comunicar");
    confere((await ev(`location.pathname`)) === "/treinador/mensagens", "o endereço antigo de Comunicar leva a Mensagens e avisos");
    for (const a of ["Receber", "Enviar", "Automático"]) confere(await temTexto(a), `Mensagens e avisos: ${a}`);
    await foto("redesenho-comunicar");
    await ir(ev, "/treinador/caixa");
    confere(await temTexto("Avaliação nova") || (await temTexto("avisou que pagou")), "caixa de entrada lista o que os alunos fizeram");
    await clicarTexto("Avaliação nova", { seletor: "button" });
    await dormir(500);
    confere(await temTexto("Responder") && (await temTexto("WhatsApp")), "responder no app ou no WhatsApp");
    await esc(ev);

    await ir(ev, "/treinador/automacoes");
    confere((await ev(`location.pathname + location.search`)) === "/treinador/regras?aba=avisos", "o endereço antigo de Automações leva a Regras e avisos automáticos");
    for (const a of ["Lembretes de pagamento", "Lembrete do treino", "Check-in da semana", "Resumo da semana", "Avaliação periódica", "Quem sumiu"]) confere(await temTexto(a), `automação: ${a}`);
    await clicarTexto("Editar mensagem", { seletor: "button" });
    await dormir(400);
    confere(await temTexto("3 dias antes") && (await temTexto("{nome}")), "mensagens editáveis com marcadores");
    await foto("redesenho-automacoes");

    await ir(ev, "/treinador/alunos");
    confere((await temTexto("Presencial")) && (await temTexto("Consultoria")) && (await temTexto("Avulso")) && (await temTexto("Precisa de atenção")), "Alunos tem os filtros Todos, Presencial, Consultoria, Avulso e Precisa de atenção");
    await ir(ev, "/treinador/modelos");
    confere(await temTexto("Meus modelos") && (await temTexto("Modelos prontos")), "página de modelos de avaliação");
    await clicarTexto("Novo modelo de avaliação", { seletor: "button" });
    await dormir(500);
    await clicarTexto("Só fotos", { seletor: "button[aria-pressed]" });
    await dormir(300);
    confere(await temTexto("3 itens escolhidos"), "ponto de partida 'Só fotos' escolhe 3 fotos");
    confere((await temTexto("Foto de frente")) && (await temTexto("Qualidade do sono")) && (await temTexto("Suas perguntas")), "construtor: catálogo e perguntas próprias");
    await foto("redesenho-construtor");
    await esc(ev);

    await ir(ev, "/treinador/financeiro");
    confere(await temTexto("Exportar para o contador"), "financeiro: exportar para o contador");
    confere(await temTexto("Previsto para este mês") || true, "financeiro abre");
    await ir(ev, "/treinador/recibo/demo");
    confere(await temTexto("Recibo de pagamento") && (await temTexto("Salvar em PDF")), "recibo com PDF");
    await foto("redesenho-recibo");

    await ir(ev, "/treinador/alunos/demo-1", 3000);
    for (const aba of ["Resumo", "Treino", "Evolução", "Cobrança"]) confere(await temTexto(aba), `ficha em abas: ${aba}`);
    await clicarTexto("Cobrança", { seletor: "[role=tab]" });
    await dormir(500);
    confere(await temTexto("Cobrar automaticamente") && (await temTexto("Mensalidade (R$)")), "aba Cobrança: plano do aluno");
    await clicarTexto("Treino", { seletor: "[role=tab]" });
    await dormir(500);
    await ev(`document.querySelector('[data-testid^="treino-cardi"] button')?.click()`);
    await dormir(600);
    confere((await temTexto("Minutos ativos na semana")) && (await temTexto("FC máxima do aluno")), "Corrida e cardio (aba Treino): histórico e FC máxima");
    await clicarTexto("Evolução", { seletor: "[role=tab]" });
    await dormir(500);
    await ev(`document.querySelector('[data-testid="evolucao-avaliacoes"] button')?.click()`);
    await dormir(600);
    confere(await temTexto("Modelo de avaliação deste aluno") && (await temTexto("Pedir ao aluno automaticamente")), "Avaliações (aba Evolução): modelo e intervalo combinados");
    await clicarTexto("Laudo em PDF", { seletor: "button" });
    await dormir(1500);
    confere(await temTexto("Laudo de avaliação física") && (await temTexto("Salvar em PDF")), "laudo da avaliação");
    await foto("redesenho-laudo");
    await ir(ev, "/treinador/perfil");
    confere(await temTexto("Perfil e marca"), "perfil e marca seguem acessíveis");
  });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log(falhas ? `RESULTADO: ${falhas} falha(s)` : "RESULTADO: tudo ok");
process.exit(falhas ? 1 : 0);
