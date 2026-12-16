// Fluxo de avaliações e fotos de acompanhamento (modo demonstração): cada coisa em um lugar só.
//   - Evolução (ficha do aluno / aba Corpo do aluno): peso e medidas, fotos em linha do tempo e comparativo.
//   - Avaliações: registrar, pedir e o histórico das avaliações (as fotos entram como uma avaliação).
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-avaliacao-fotos.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);
const contar = (ev, texto) => ev(`[...document.querySelectorAll('body *')].filter(e => e.children.length === 0 && e.textContent.trim() === ${JSON.stringify(texto)}).length`);

console.log("Treinador: lista de alunos sem atalhos duplicados");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/alunos&tema=escuro`, async ({ esperarTexto, temTexto }) => {
    confere(await esperarTexto("Cadastrar aluno", 12000), "lista de alunos abre");
    confere(!(await temTexto("Avaliação livre")) && !(await temTexto("Avaliação por fotos")), "sem cartões de avaliação repetidos na lista");
  });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Treinador: ficha do aluno");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/alunos/demo-1&tema=escuro`, async ({ abrirRecolhidos, ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    await esperarTexto("Rebeca", 12000);
    confere(!(await temTexto("Histórico de avaliações")) && !(await temTexto("Registrar medidas")), "Resumo não repete medidas e histórico (ficam em Evolução)");

    await clicarTexto("Evolução", { seletor: "[aria-pressed]" });
    await dormir(1500);
    await abrirRecolhidos();
    confere(await temTexto("Corpo: peso e medidas"), "Evolução tem o corpo (peso, cintura, gordura)");
    confere(await temTexto("Registrar peso e medidas"), "registrar medidas fica na Evolução");
    confere(await temTexto("Fotos de acompanhamento"), "Evolução tem a linha do tempo de fotos");
    confere((await ev(`document.querySelectorAll('img[alt="Frente"]').length`)) >= 2, "as fotos salvas aparecem (duas rodadas)");
    confere(await temTexto("2 rodadas de fotos"), "resumo das rodadas");
    confere((await temTexto("Comparar antes e depois")) && (await temTexto("Pedir ao aluno")) && (await temTexto("Nova rodada")), "comparar, pedir e novas fotos num lugar só");
    await foto("fotos-evolucao-treinador");
    await ev(`document.querySelector('[aria-label^="Ver foto Frente"]').click()`);
    await dormir(500);
    confere(await ev(`!!document.querySelector('[role=dialog] img')`), "toque na miniatura abre a foto em tela cheia");
    await ev(`document.querySelector('[aria-label="Fechar"]').click()`);
    await dormir(300);
    await clicarTexto("Comparar antes e depois");
    await dormir(600);
    confere((await temTexto("Comparar fotos")) && (await temTexto("Antes")) && (await temTexto("Depois")), "comparador abre");
    await foto("fotos-comparar");
    await ev(`document.querySelector('[aria-label="Fechar"]').click()`);
    await dormir(300);
    await clicarTexto("Nova rodada");
    await dormir(900);
    confere((await temTexto("Salvar avaliação")) && (await temTexto("Frente")) && (await temTexto("Costas")), "novas fotos abre o formulário com frente, lado e costas");
    await ev(`[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Cancelar')?.click()`);
    await dormir(300);

    await clicarTexto("Avaliações", { seletor: "[aria-pressed]" });
    await dormir(1200);
    confere(await temTexto("Avaliações registradas"), "aba Avaliações é o registro e o histórico");
    confere(!(await temTexto("Acompanhamento por fotos")) && !(await temTexto("Comparar fotos (antes e depois)")), "sem cartão de fotos repetido nas Avaliações");
    confere((await temTexto("Registrar avaliação")) && (await temTexto("Pedir ao aluno")), "registrar e pedir (uma vez só)");
    await clicarTexto("Registrar avaliação");
    await dormir(700);
    confere((await temTexto("Qual avaliação?")) && (await temTexto("Fotos de acompanhamento")), "fotos entram como uma das avaliações a escolher");
    await foto("fotos-escolher-avaliacao");
  });
  confere(!erros.some(ruido), "sem erros de console");
  if (erros.some(ruido)) console.log(erros.filter(ruido).slice(0, 3));
}

console.log("Aluno");
{
  const { erros } = await sessao(`${base}?demo=aluno&ir=/aluno/avaliacao%3Faba%3Dcorpo&tema=escuro`, async ({ abrirRecolhidos, ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    confere(await esperarTexto("Fotos de acompanhamento", 12000), "aba Corpo mostra as fotos");
    confere((await ev(`document.querySelectorAll('img[alt="Frente"]').length`)) >= 2, "o aluno vê as fotos que enviou e as do treinador");
    confere((await temTexto("Comparar antes e depois")) && (await temTexto("Nova rodada")), "comparar e enviar novas fotos");
    await foto("fotos-evolucao-aluno");
    await clicarTexto("Avaliações", { seletor: "[role=tab]" });
    await dormir(1200);
    confere(!(await temTexto("Comparar antes e depois")), "a aba Avaliações não repete as fotos");
    confere(await temTexto("Nova avaliação"), "a aba Avaliações registra avaliações");
  });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo");
process.exit(falhas ? 1 : 0);
