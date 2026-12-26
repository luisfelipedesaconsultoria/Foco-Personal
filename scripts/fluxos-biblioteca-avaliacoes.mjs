// Fluxos novos em modo demonstração: biblioteca com filtros (treinador e admin), progressão e
// avaliações físicas do aluno, o que o treinador vê e responde, e a caixa de novidades.
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-biblioteca-avaliacoes.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ir = (ev, rota, espera = 2200) => ev(`history.pushState({}, "", ${JSON.stringify(rota)}); window.dispatchEvent(new PopStateEvent("popstate")); window.scrollTo(0, 0)`).then(() => dormir(espera));
const digitar = (ev, rotulo, valor) =>
  ev(`(() => { const i = [...document.querySelectorAll("input, textarea, select")].find((x) => x.getAttribute("aria-label") === ${JSON.stringify(rotulo)}); if (!i) return false; const proto = i.tagName === "SELECT" ? HTMLSelectElement.prototype : i.tagName === "TEXTAREA" ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype; Object.getOwnPropertyDescriptor(proto, "value").set.call(i, ${JSON.stringify(valor)}); i.dispatchEvent(new Event(i.tagName === "SELECT" ? "change" : "input", { bubbles: true })); return true; })()`);
const contagem = (ev) => ev(`(document.body.innerText.match(/(\\d+) exerc[ií]cios?/) || [])[1] || null`);

// ---------- Aluno ----------
{
  console.log("Aluno");
  const { erros } = await sessao(`${base}?demo=aluno&ir=/aluno/avaliacao&tema=claro`, async ({ abrirRecolhidos, ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    confere(await esperarTexto("Evolução"), "tela Evolução abre");
    for (const aba of ["Progresso", "Corpo", "Treinos", "Conquistas"]) confere(await temTexto(aba), `aba ${aba}`);

    await clicarTexto("Treinos", { seletor: "button" });
    await dormir(800);
    confere(await esperarTexto("Supino reto com barra"), "progressão lista os exercícios");
    confere(await temTexto("Recordes nas últimas 2 semanas"), "recordes recentes");
    confere(await temTexto("Volume por semana"), "volume semanal");
    await foto("prog-aluno");
    await clicarTexto("Supino reto com barra", { seletor: "button" });
    await dormir(600);
    confere(await temTexto("Últimos treinos"), "detalhe do exercício abre");
    await ev(`document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }))`);
    await dormir(400);

    await clicarTexto("Corpo", { seletor: "button" });
    await dormir(800);
    await ev(`document.querySelector('[data-testid="evolucao-avaliacoes"] button').click()`);
    await dormir(800);
    confere(await temTexto("Seu treinador comentou"), "comentário do treinador aparece");
    confere(await temTexto("Desde a avaliação anterior"), "mudança desde a anterior");
    await foto("avaliacoes-aluno");
    await clicarTexto("Nova avaliação", { seletor: "button" });
    await dormir(600);
    for (const m of ["Avaliação básica", "Medidas corporais", "Dobras cutâneas", "Bioimpedância", "Testes de desempenho"]) confere(await temTexto(m), `modelo pronto: ${m}`);
    await foto("avaliacoes-modelos");
    await clicarTexto("Avaliação básica", { seletor: "button" });
    await dormir(600);
    await digitar(ev, "Peso em kg", "70");
    await digitar(ev, "Altura em cm", "170");
    await dormir(300);
    confere(await temTexto("24,2"), "prévia do IMC enquanto digita (24,2)");
    await foto("avaliacao-form");
    await digitar(ev, "Peso em kg", "9999");
    await clicarTexto("Salvar avaliação", { seletor: "button" });
    await dormir(500);
    confere(await temTexto("Peso: use um valor entre"), "valor absurdo é recusado na tela");
    await digitar(ev, "Peso em kg", "70");
    await clicarTexto("Salvar avaliação", { seletor: "button" });
    await dormir(1200);
    confere(await temTexto("Avaliação salva"), "salva");
    confere(await temTexto("registrada por você"), "nova avaliação aparece na lista");

    // Dobras: sexo vem do cadastro (feminino), então só os campos dela aparecem.
    await ev(`(() => { const b = document.querySelector('[data-testid="evolucao-avaliacoes"] button'); if (b && b.getAttribute('aria-expanded') === 'false') b.click(); })()`);
    await dormir(500);
    await clicarTexto("Nova avaliação", { seletor: "button" });
    await dormir(500);
    await clicarTexto("Dobras cutâneas", { seletor: "button" });
    await dormir(500);
    // (leitura direta: temTexto abriria os blocos recolhidos da página por trás da folha e a fecharia)
    confere(await ev(`document.body.innerText.includes("TRÍCEPS") && !document.body.innerText.toUpperCase().includes("PEITORAL")`), "dobras mostram só os campos do sexo do cadastro");
    await digitar(ev, "Tríceps em mm", "15");
    await digitar(ev, "Supra-ilíaca em mm", "15");
    await digitar(ev, "Coxa em mm", "25");
    await dormir(800);
    confere(await temTexto("Gordura corporal"), "gordura calculada na prévia");
    await ev(`document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }))`);
  });
  confere(!erros.some((e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg/i.test(e)), "sem erros de console");
}

// Aviso do push chegando no aparelho com outra conta (aluno logado, aviso do treinador).
{
  console.log("Aviso de conta errada");
  await sessao(`${base}?demo=aluno&ir=/aluno&tema=claro`, async ({ abrirRecolhidos, ev, esperarTexto, temTexto }) => {
    await esperarTexto("Olá");
    // No modo demonstração não há login real: o aviso exige perfil carregado, então só confere que a página não quebra com ?para=
    await ev(`history.pushState({}, "", "/aluno?para=treinador"); window.dispatchEvent(new PopStateEvent("popstate"))`);
    await dormir(1200);
    confere(!(await temTexto("Algo deu errado")), "abrir com ?para= não quebra o app");
  });
}

// ---------- Treinador ----------
{
  console.log("Treinador");
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador&tema=claro`, async ({ abrirRecolhidos, ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    await esperarTexto("Ver fila", 12000);
    await ev(`document.querySelector('[data-testid="ver-fila"]').click()`);
    await dormir(800);
    confere(await ev(`/novidades? dos alunos/.test(document.querySelector('[data-testid="fila-novidades"]')?.innerText || '')`), "as novidades dos alunos aparecem em Ver fila");

    await ir(ev, "/treinador/treinos", 2800);
    await clicarTexto("Exercícios", { seletor: "button" });
    await dormir(900);
    const total = Number(await contagem(ev));
    confere(total >= 10, `biblioteca lista ${total} exercícios`);
    confere(await temTexto("Meus exercícios"), "escopo Meus exercícios");
    confere(await temTexto("Da plataforma"), "escopo Da plataforma");
    await foto("biblioteca-treinador");

    await clicarTexto("Meus exercícios (", { seletor: "button" });
    await dormir(500);
    const meus = Number(await contagem(ev));
    confere(meus >= 1 && meus < total, `só os meus: ${meus} de ${total}`);
    await clicarTexto("Todos (", { seletor: "button" });
    await dormir(400);

    await digitar(ev, "Buscar exercício", "supino");
    await dormir(500);
    const buscados = Number(await contagem(ev));
    confere(buscados >= 1 && buscados < total, `busca por "supino": ${buscados}`);
    await digitar(ev, "Buscar exercício", "");
    await dormir(300);

    await clicarTexto("Filtros", { seletor: "button" });
    await dormir(500);
    confere(await temTexto("Equipamento"), "painel de filtros abre");
    await clicarTexto("Halteres", { seletor: "button[aria-pressed]" });
    await foto("filtros-biblioteca");
    await clicarTexto("Ver resultados", { seletor: "button" });
    await dormir(500);
    const hal = Number(await contagem(ev));
    confere(hal >= 1 && hal < total, `filtro Halteres: ${hal}`);
    await clicarTexto("Limpar", { seletor: "button" });
    await dormir(400);

    // Exercício da plataforma: só edita como "minha versão"; não pode excluir.
    await clicarTexto("Puxada frontal", { seletor: "button" });
    await dormir(500);
    confere(await temTexto("Editar (fica como minha versão)"), "plataforma: editar vira minha versão");
    confere(!(await temTexto("Excluir exercício")), "plataforma: sem botão de excluir");
    confere(await temTexto("não podem ser apagados"), "plataforma: avisa que não apaga");
    await ev(`document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }))`);
    await dormir(400);
    // Exercício meu.
    await clicarTexto("Agachamento livre", { seletor: "button" });
    await dormir(500);
    confere(await temTexto("Excluir exercício"), "meu exercício: pode excluir");
    await ev(`document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }))`);
    await dormir(400);
    // Novo exercício: cai em Meus exercícios.
    await clicarTexto("Novo exercício", { seletor: "button" });
    await dormir(500);
    confere(await temTexto("Vai para Meus exercícios"), "novo exercício avisa que vai para Meus exercícios");
    confere(await temTexto("Equipamento"), "formulário tem equipamento");
    await ev(`document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }))`);
    await dormir(300);

    await clicarTexto("Programas e treinos", { seletor: "button" });
    await dormir(700);
    confere(await temTexto("modelos") || (await temTexto("modelo")), "modelos mostram contador");
    await clicarTexto("Filtros", { seletor: "button" });
    await dormir(500);
    confere((await temTexto("Dias por semana")) && (await temTexto("Nível")), "filtros de modelos: nível e dias");
    await clicarTexto("Iniciante", { seletor: "button[aria-pressed]" });
    await clicarTexto("Ver resultados", { seletor: "button" });
    await dormir(500);
    confere(await temTexto("Full body (iniciante)") && !(await temTexto("ABC · Hipertrofia")), "filtro de nível aplica");

    await ir(ev, "/treinador/alunos/demo-1", 3000);
    await clicarTexto("Evolução", { seletor: "[role=tab]" });
    await dormir(700);
    await abrirRecolhidos();
    confere(await temTexto("Progressão de treino") || (await temTexto("dias de treino registrados")), "ficha do aluno: progressão");
    confere(await temTexto("Recordes nas últimas 2 semanas"), "ficha do aluno: recordes");
    await foto("ficha-aluno-progresso");
    await abrirRecolhidos("Avaliações");
    await dormir(700);
    confere(await temTexto("Pedir ao aluno"), "ficha do aluno: pedir avaliação");
    confere(await temTexto("Registrar avaliação"), "ficha do aluno: registrar avaliação");
    confere(await temTexto("registrada pelo aluno"), "mostra quem registrou");
    // Comentar uma avaliação sem comentário.
    await digitar(ev, "Comentário para o aluno", "Muito bem!");
    await dormir(200);
    await clicarTexto("Enviar comentário", { seletor: "button" });
    await dormir(1000);
    confere(await temTexto("Comentário enviado"), "comentário enviado ao aluno");
    await clicarTexto("Pedir ao aluno", { seletor: "button" });
    await dormir(500);
    await clicarTexto("Deixar o aluno escolher", { seletor: "button" });
    await dormir(900);
    confere(await temTexto("Pedido enviado ao aluno"), "pedido de avaliação enviado");
    // Perfil: avisos no celular.
    await ir(ev, "/treinador/automacoes", 2200);
    await abrirRecolhidos("Chegam para você");
    confere(await temTexto("Receber neste aparelho"), "automações: ativar avisos do treinador");
  });
  confere(!erros.some((e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg/i.test(e)), "sem erros de console");
}

// ---------- Admin ----------
{
  console.log("Admin");
  const { erros } = await sessao(`${base}?demo=admin&ir=/admin/biblioteca&tema=claro`, async ({ abrirRecolhidos, ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    confere(await esperarTexto("Biblioteca"), "biblioteca do admin abre");
    confere(await esperarTexto("Supino reto com barra"), "lista os exercícios");
    confere(await temTexto("Filtros"), "admin tem filtros");
    confere(!(await temTexto("Meus exercícios")), "admin não tem 'Meus exercícios'");
    await foto("biblioteca-admin");
    await clicarTexto("Puxada frontal", { seletor: "button" });
    await dormir(500);
    confere(await temTexto("Editar exercício e vídeo"), "admin edita exercício da plataforma");
    confere(await temTexto("Excluir exercício"), "admin pode excluir");
    await ev(`document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }))`);
    await dormir(300);
    await clicarTexto("Modelos de treino", { seletor: "button" });
    await dormir(900);
    confere(await temTexto("ABC · Hipertrofia"), "admin vê os modelos");
    confere(await temTexto("Excluir"), "admin pode excluir modelo");
    await clicarTexto("ABC · Hipertrofia", { seletor: "button" });
    await dormir(900);
    confere(await temTexto("Editar modelo"), "admin abre o editor do modelo");
  });
  confere(!erros.some((e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg/i.test(e)), "sem erros de console");
}

console.log(falhas ? `RESULTADO: ${falhas} falha(s)` : "RESULTADO: tudo ok");
process.exit(falhas ? 1 : 0);
