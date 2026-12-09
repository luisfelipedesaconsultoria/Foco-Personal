// Aula ao vivo (modo demonstração): iniciar, a aula segue ligada ao trocar de tela, ranking, finalizar com resultado,
// e o lado do aluno (entrar na aula, treino no ar em segundo plano, finalizar com XP).
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-aula.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ir = (ev, rota, espera = 1800) => ev(`history.pushState({}, "", ${JSON.stringify(rota)}); window.dispatchEvent(new PopStateEvent("popstate")); window.scrollTo(0, 0)`).then(() => dormir(espera));
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg/i.test(e);

console.log("Treinador");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/cardio&tema=escuro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    confere(await esperarTexto("Vamos montar a sala?", 12000), "sem aula: convite para iniciar");
    confere(await temTexto("Histórico de aulas") && (await temTexto("Funcional das 18h")), "histórico de aulas aparece");
    await foto("aula-treinador-inicio");
    await clicarTexto("Abrir sala da aula");
    confere(await esperarTexto("SALA DE PREPARAÇÃO", 6000), "a sala abre em preparação");
    await dormir(2600);
    confere((await ev(`document.querySelector('[data-testid="relogio-aula"]')?.innerText`)) === "--:--", "o relógio NÃO corre na preparação");
    confere(await temTexto("Confira antes de começar") && (await temTexto("ainda não está correndo")), "mostra o que conferir antes de começar");
    confere(await ev(`document.querySelector('[data-testid="preparacao"]')?.innerText.includes('sem leitura') || document.querySelector('[data-testid="preparacao"]')?.innerText.includes('lendo o batimento')`), "mostra quantos estão lendo o batimento");
    await foto("aula-treinador-preparacao");
    await clicarTexto("Iniciar aula agora");
    confere(await esperarTexto("AO VIVO", 6000), "aula iniciada pelo comando");
    await dormir(2200);
    confere((await ev(`document.querySelector('[data-testid="relogio-aula"]')?.innerText`)) !== "--:--", "depois do comando o relógio corre");
    confere(!(await temTexto("Confira antes de começar")), "a preparação some depois de iniciar");
    await dormir(2500);
    confere((await temTexto("Ranking ao vivo")) && (await temTexto("Ana Souza")), "ranking com os alunos");
    confere((await temTexto("Energia da turma")) && (await temTexto("pontos de esforço")), "energia da turma");
    confere((await temTexto("XP")) && (await temTexto("Finalizar e salvar a aula completa")), "XP e botão de finalizar a aula completa");
    await foto("aula-treinador-ao-vivo");
    // Aula segue ligada em outras telas
    await ir(ev, "/treinador/financeiro");
    confere(await temTexto("AO VIVO"), "faixa da aula aparece em outra tela");
    await foto("aula-treinador-faixa");
    await ir(ev, "/treinador");
    confere(await temTexto("AO VIVO"), "faixa continua no início");
    await ev(`document.querySelector('[aria-label^="Aula ao vivo em andamento"]').click()`);
    await dormir(1200);
    confere(await temTexto("Ranking ao vivo"), "voltar pela faixa mostra a aula com tudo");
    // Telão
    await clicarTexto("Telão");
    await dormir(800);
    confere(await ev(`!!document.querySelector('[aria-label="Telão da aula"]')`), "telão abre");
    await foto("aula-treinador-telao");
    await clicarTexto("Sair do telão");
    await dormir(400);
    // Finalizar
    confere((await ev(`document.querySelectorAll('[data-testid="grade-alunos"] [data-testid="card-aluno"]').length`)) >= 2, "os cards dos alunos aparecem em grade, lado a lado");
    confere(await ev(`(() => { const c = [...document.querySelectorAll('[data-testid="grade-alunos"] [data-testid="card-aluno"]')]; return c.length >= 2 && Math.abs(c[0].getBoundingClientRect().top - c[1].getBoundingClientRect().top) < 4; })()`), "o segundo card fica ao lado do primeiro, na mesma linha");
    confere(await temTexto("Finalizar e salvar"), "cada aluno tem o botão de finalizar e salvar");
    await foto("aula-treinador-grade");
    await clicarTexto("Finalizar e salvar a aula completa", { ultimo: true });
    await dormir(600);
    confere(await temTexto("Finalizar a aula?"), "pede confirmação");
    await foto("aula-treinador-confirmar");
    await clicarTexto("Sim, finalizar e salvar tudo");
    await dormir(900);
    confere(await temTexto("Aula finalizada"), "mostra o resultado");
    confere(await ev(`!!document.querySelector('[data-testid="apurando"]')`), "o ranking começa apurando, com suspense");
    await foto("aula-treinador-apurando");
    await dormir(2200);
    await foto("aula-treinador-revelando");
    confere(await esperarTexto("foi o destaque da aula", 12000), "o campeão da aula é anunciado no fim da animação");
    await dormir(900);
    confere((await ev(`document.querySelectorAll('[data-testid="linha-ranking"]').length`)) >= 2, "o ranking completo aparece, linha por linha");
    confere(await temTexto("Pódio da aula") || (await ev(`!!document.querySelector('[aria-label="Pódio da aula"]')`)), "o pódio sobe no final");
    confere((await temTexto("kcal da turma")) && (await temTexto("XP gerado")), "totais da aula");
    await foto("aula-treinador-resultado");
    await clicarTexto("Fechar", { ultimo: true });
    await dormir(800);
    confere(await temTexto("Vamos montar a sala?"), "volta ao convite para iniciar");
    confere(await ev(`!document.querySelector('[aria-label^="Aula ao vivo em andamento"]')`), "faixa some depois de finalizar");
  });
  confere(!erros.some(ruido), "sem erros de console");
  if (erros.some(ruido)) console.log(erros.filter(ruido).slice(0, 3));
}

console.log("Aluno");
{
  const { erros } = await sessao(`${base}?demo=aluno&ir=/aluno/cardio&tema=escuro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    confere(await esperarTexto("Treino ao vivo", 12000), "tela do aluno abre");
    confere((await temTexto("Nível")) && (await temTexto("XP")), "nível e XP");
    confere((await temTexto("AULA AO VIVO")) && (await temTexto("Entrar na aula")), "aula aberta pelo personal aparece");
    confere(await temTexto("Suas aulas"), "histórico de aulas do aluno");
    await foto("aula-aluno-inicio");
    await clicarTexto("Entrar na aula");
    await dormir(500);
    confere(await temTexto("Concordo em compartilhar"), "pede consentimento");
    await ev(`document.querySelector('input[type=checkbox]').click()`);
    await dormir(200);
    await clicarTexto("Entrar e conectar bracelete");
    confere(await esperarTexto("PREPARAÇÃO", 5000), "o aluno entra primeiro na preparação (confere bracelete e login)");
    confere(await temTexto("Você está logado"), "mostra que o aluno está logado");
    await foto("aula-aluno-preparo");
    await clicarTexto("Entrar na aula agora");
    await dormir(3500);
    confere(await temTexto("Finalizar e sair da aula"), "treino no ar dentro da aula");
    confere((await temTexto("pontos de esforço")) && (await temTexto("XP deste treino")), "pontos e XP ao vivo");
    await foto("aula-aluno-ao-vivo");
    // Treino segue no ar em outra tela
    await ir(ev, "/aluno/treino");
    confere(await temTexto("NO AR"), "faixa do treino aparece em outra tela");
    await foto("aula-aluno-faixa");
    await ir(ev, "/aluno");
    confere(await temTexto("NO AR"), "faixa continua no início");
    await ev(`document.querySelector('[aria-label^="Treino em andamento"]').click()`);
    await dormir(1200);
    confere(await temTexto("Finalizar e sair da aula"), "voltar pela faixa mostra o treino com os dados");
    await clicarTexto("Finalizar e sair da aula");
    await dormir(500);
    await clicarTexto("Finalizar e salvar");
    await dormir(1800);
    confere((await temTexto("Aula concluída")) && (await temTexto("XP")), "resultado com XP");
    confere(await temTexto("Salvo no seu histórico"), "avisa que foi salvo");
    await dormir(800);
    confere(await ev(`!!document.querySelector('[data-testid="posicao-na-aula"]')`), "o aluno vê a própria posição com a medalha");
    confere(await ev(`!!document.querySelector('[data-testid="podio-da-turma"]')`), "com o pódio liberado pelo personal, o aluno vê o pódio da turma");
    await foto("aula-aluno-resultado");
    await clicarTexto("Fechar", { ultimo: true });
    await dormir(600);
    confere(!(await temTexto("NO AR")), "faixa some depois de finalizar");
  });
  confere(!erros.some(ruido), "sem erros de console");
  if (erros.some(ruido)) console.log(erros.filter(ruido).slice(0, 3));
}

console.log(falhas ? `RESULTADO: ${falhas} falha(s)` : "RESULTADO: tudo ok");
process.exit(falhas ? 1 : 0);
