// Sessão de treino da musculação (modo demonstração): vídeo na tela, séries, método com explicação,
// gravar técnica, encerrar exercício pela metade com feedback, finalizar com esforço, histórico e programas.
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-treino.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ir = (ev, rota, espera = 1800) => ev(`history.pushState({}, "", ${JSON.stringify(rota)}); window.dispatchEvent(new PopStateEvent("popstate")); window.scrollTo(0, 0)`).then(() => dormir(espera));
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);

console.log("Aluno: tela de treino");
{
  const { erros } = await sessao(`${base}?demo=aluno&ir=/aluno/treino&tema=escuro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    confere(await esperarTexto("Começar sessão", 12000) || (await temTexto("Continuar sessão")), "tela Treino abre com o botão da sessão");
    confere((await temTexto("Exercícios de hoje")) && (await temTexto("Drop set")), "lista mostra o método do exercício");
    confere(!(await temTexto("Seus treinos e estatísticas")) && (await temTexto("Histórico e cargas")), "o histórico saiu da tela de treino: fica uma linha que leva à Evolução");
    confere(!(await ev(`!![...document.querySelectorAll('button')].find((b) => b.innerText.includes('Cardio ao vivo'))`)) && !(await ev(`!![...document.querySelectorAll('button')].find((b) => b.innerText.trim() === 'Evolução')`)), "sem os botões repetidos de Cardio e Evolução");
    confere(await temTexto("Mais opções do treino"), "as opções raras ficam atrás de um toque");
    await foto("treino-lista");
    await clicarTexto("Mais opções do treino");
    await dormir(400);
    confere(await temTexto("Recomeçar o treino do zero"), "Mais opções oferece recomeçar");
    await ev(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))`);
    await dormir(300);
    await clicarTexto("Histórico e cargas", { seletor: "button" });
    await dormir(1200);
    confere((await ev(`location.pathname + location.search`)) === "/aluno/avaliacao?aba=treinos", "Histórico e cargas abre Evolução → Treinos");
    confere((await temTexto("treinos em 30 dias")) && (await temTexto("Últimos treinos")), "resumo e histórico das sessões");
    // Detalhe de uma sessão do histórico
    // (a lista "Seus treinos" também tem um "Pernas e ombros": o do histórico é o que não traz a contagem de exercícios)
    await ev(`[...document.querySelectorAll('button')].find((b) => b.innerText.includes('Pernas e ombros') && !b.innerText.includes('exercícios')).click()`);
    await dormir(900);
    confere((await temTexto("Leg press 45°")) && (await temTexto("Encerrado antes")), "detalhe mostra exercício encerrado pela metade");
    confere(await temTexto("Dor: joelho direito"), "detalhe mostra a dor relatada");
    await foto("treino-detalhe-sessao");
    await ev(`document.querySelector('[aria-label="Fechar"]').click()`);
    await dormir(300);
    await ev(`history.pushState({}, "", "/aluno/treino"); window.dispatchEvent(new PopStateEvent("popstate"))`);
    await dormir(1500);

    // Sessão
    await clicarTexto(await temTexto("Continuar sessão") ? "Continuar sessão" : "Começar sessão");
    await dormir(1500);
    confere(await temTexto("EXERCÍCIO"), "sessão abre");
    confere(await ev(`!!document.querySelector('iframe[title^="Vídeo"]')`), "vídeo do exercício já aparece na tela");
    confere((await temTexto("Série")) && (await temTexto("Descanso")), "série, meta e descanso");
    await foto("treino-sessao");
    await clicarTexto("Detalhes");
    await dormir(500);
    confere(await temTexto("Como executar"), "explicação do exercício (em Detalhes)");
    await ev(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))`);
    await dormir(500);
    confere(await ev(`!!document.querySelector('button[aria-label^="Correção de técnica"]')`), "o botão Vídeo (Correção de técnica) está na tela do exercício, fora do Detalhes");
    await ev(`document.querySelector('button[aria-label^="Correção de técnica"]').click()`);
    await dormir(500);
    confere((await temTexto("Gravar agora")) && (await temTexto("Da galeria")), "gravar a técnica abre pelo botão Vídeo");
    confere(await ev(`!!document.querySelector('input[type=file][capture]')`), "entrada da câmera (capture) existe");
    await ev(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))`);
    await dormir(300);

    // Método
    if (await temTexto("Drop set")) {
      await ev(`document.querySelector('[aria-label^="Método Drop set"]').click()`);
      await dormir(500);
      confere((await temTexto("Como fazer")) && (await temTexto("reduza a carga")), "método abre com a explicação pronta");
      await foto("treino-metodo");
      await clicarTexto("Entendi, voltar ao treino");
      await dormir(300);
    }

    // Roteiro: escolher outro exercício
    await ev(`document.querySelector('[aria-label="Ver todos os exercícios do treino"]').click()`);
    await dormir(500);
    confere(await temTexto("Aparelho ocupado?"), "roteiro permite trocar a ordem");
    await ev(`document.querySelector('[aria-label="Fechar"]').click()`);
    await dormir(300);

    // Séries
    await clicarTexto("Série feita");
    await dormir(800);
    confere(await temTexto("Descanse"), "descanso depois da série");
    await clicarTexto("Pular descanso");
    await dormir(400);

    // Encerrar o exercício pela metade
    await ev(`[...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Encerrar').click()`);
    await dormir(600);
    confere((await temTexto("Encerrar este exercício?")) && (await temTexto("Por que parou?")), "pede o motivo ao encerrar pela metade");
    await clicarTexto("Pesado");
    await ev(`[...document.querySelectorAll('button')].find(b => b.textContent.trim().startsWith('Senti dor'))?.click()`);
    await dormir(300);
    confere(await temTexto("Seu treinador será avisado"), "dor avisa o treinador");
    await clicarTexto("Ombro");
    await foto("treino-feedback-parcial");
    await clicarTexto("Encerrar exercício", { ultimo: true });
    await dormir(1200);
    confere(!(await temTexto("Encerrar este exercício?")), "feedback salvo e a tela segue");
    confere(await temTexto("EXERCÍCIO 3 DE"), "vai para o exercício seguinte");

    // Unidades: prancha em segundos
    for (let i = 0; i < 8 && !(await temTexto("Prancha abdominal")); i++) {
      if (await temTexto("Descanse")) await clicarTexto("Pular descanso");
      if (await temTexto("Como foi este exercício?")) await clicarTexto("Pular o feedback");
      else await clicarTexto("Série feita");
      await dormir(700);
    }
    confere(await temTexto("Segundos"), "exercício em segundos mostra a unidade certa");
    confere(await ev(`![...document.querySelectorAll('div')].some(d => d.textContent.trim() === 'Carga')`), "exercício em segundos não pede carga");
    await foto("treino-prancha");

    // Terminar tudo
    for (let i = 0; i < 16 && !(await temTexto("Salvar treino")); i++) {
      if (await temTexto("Descanse")) await clicarTexto("Pular descanso");
      else if (await temTexto("Como foi este exercício?")) await clicarTexto("Pular o feedback");
      else await clicarTexto("Série feita");
      await dormir(650);
    }
    confere((await temTexto("Salvar treino")) && (await temTexto("Como foi o esforço do treino?")), "fim do treino pede o esforço");
    confere(await temTexto("Encerrados antes do fim"), "resume o exercício encerrado antes");
    await foto("treino-fim");
    await ev(`document.querySelector('[aria-label^="Esforço 8"]').click()`);
    await clicarTexto("Salvar treino");
    await dormir(1200);
    confere((await temTexto("XP ganhos")) && ((await temTexto("Treino salvo")) || (await temTexto("Treino concluído"))), "treino salvo com XP");
    await foto("treino-salvo");
  });
  confere(!erros.some(ruido), "sem erros de console");
  if (erros.some(ruido)) console.log(erros.filter(ruido).slice(0, 4));
}

console.log("Aluno: sair e encerrar o treino agora");
{
  const { erros } = await sessao(`${base}?demo=aluno&ir=/sessao&tema=escuro`, async ({ ev, clicarTexto, esperarTexto, temTexto }) => {
    confere(await esperarTexto("EXERCÍCIO", 12000), "sessão abre direto");
    await clicarTexto("Série feita");
    await dormir(700);
    await clicarTexto("Pular descanso");
    await ev(`document.querySelector('[aria-label="Sair ou encerrar o treino"]').click()`);
    await dormir(500);
    confere((await temTexto("Continuar depois")) && (await temTexto("Encerrar o treino agora")), "menu de saída");
    await clicarTexto("Encerrar o treino agora");
    await dormir(600);
    confere((await temTexto("Encerrar o treino?")) && (await temTexto("Voltar ao treino")), "encerrar agora mostra o resumo e deixa voltar");
    await clicarTexto("Voltar ao treino");
    await dormir(500);
    confere(await temTexto("EXERCÍCIO"), "voltar retoma o treino");
  });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Aluno: evolução");
{
  const { erros } = await sessao(`${base}?demo=aluno&ir=/aluno/avaliacao?aba=treinos&tema=escuro`, async ({ esperarTexto, temTexto, foto }) => {
    confere(await esperarTexto("treinos em 30 dias", 12000), "aba Treinos da evolução mostra as sessões");
    confere(await temTexto("Progressão de carga"), "progressão de carga continua");
    await foto("treino-evolucao");
  });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Treinador");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/alunos/demo-1&tema=escuro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    confere(await esperarTexto("Rebeca", 12000), "ficha do aluno abre");
    await clicarTexto("Evolução");
    await dormir(1200);
    confere(await temTexto("Treinos feitos"), "treinador vê os treinos do aluno");
    confere(await temTexto("Dor relatada nos últimos 30 dias"), "treinador vê o alerta de dor");
    confere(await temTexto("Exercícios que ele sente mais pesados"), "treinador vê o que pesa");
    await foto("treino-treinador-aluno");

    await ir(ev, "/treinador/treinos");
    confere(await esperarTexto("Programas e treinos", 8000), "tela de modelos abre");
    await clicarTexto("Filtros", { seletor: "button" });
    await dormir(500);
    confere(await temTexto("Objetivo do programa"), "filtro por objetivo");
  });
  confere(!erros.some(ruido), "sem erros de console");
  if (erros.some(ruido)) console.log(erros.filter(ruido).slice(0, 4));
}

console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo");
process.exit(falhas ? 1 : 0);
