// Atalhos da avaliação livre e do acompanhamento por fotos (modo demonstração).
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

console.log("Treinador: atalhos na lista de alunos");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/alunos&tema=escuro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    confere(await esperarTexto("Avaliação livre", 12000), "atalho da avaliação livre aparece em Alunos");
    confere(await temTexto("Avaliação por fotos"), "atalho da avaliação por fotos aparece em Alunos");
    await foto("avaliacao-atalhos-alunos");
    await clicarTexto("Avaliação por fotos");
    await dormir(1200);
    confere((await temTexto("Salvar modelo")) && (await temTexto("Foto de frente")) && (await temTexto("3 itens escolhidos")), "construtor abre já com frente, lado e costas");
    await foto("avaliacao-construtor-fotos");
  });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Treinador: avaliação livre");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/alunos&tema=escuro`, async ({ clicarTexto, esperarTexto, temTexto }) => {
    await esperarTexto("Avaliação livre", 12000);
    await clicarTexto("Avaliação livre");
    await dormir(1200);
    confere((await temTexto("Salvar modelo")) && (await temTexto("0 itens escolhidos")), "construtor abre em branco");
  });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Treinador: ficha do aluno");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/alunos/demo-1&tema=escuro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    await esperarTexto("Rebeca", 12000);
    confere(await temTexto("Fotos de acompanhamento"), "aba Resumo da ficha tem o atalho de fotos");
    await clicarTexto("Fotos de acompanhamento");
    await dormir(1200);
    confere(await temTexto("Acompanhamento por fotos"), "ficha mostra o cartão de acompanhamento por fotos");
    confere((await temTexto("Registrar fotos agora")) && (await temTexto("Pedir fotos ao aluno")) && (await temTexto("Comparar fotos (antes e depois)")), "botões de registrar, pedir e comparar");
    confere(await temTexto("Montar uma avaliação livre"), "atalho para montar avaliação livre na ficha");
    await foto("avaliacao-ficha-fotos");
    await clicarTexto("Registrar fotos agora");
    await dormir(1000);
    confere(await temTexto("Foto de frente") || (await temTexto("Frente")), "registrar abre o formulário com as fotos");
  });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Aluno: aba Corpo (a primeira)");
{
  const { erros } = await sessao(`${base}?demo=aluno&ir=/aluno/avaliacao&tema=escuro`, async ({ clicarTexto, esperarTexto, temTexto, foto }) => {
    confere(await esperarTexto("Fotos de acompanhamento", 12000), "aba Corpo mostra o atalho das fotos");
    await foto("avaliacao-aluno-corpo-fotos");
    await clicarTexto("Fotos de acompanhamento");
    await dormir(1200);
    confere(await temTexto("Enviar minhas fotos"), "o atalho leva ao cartão com o botão de enviar");
  });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Aluno");
{
  const { erros } = await sessao(`${base}?demo=aluno&ir=/aluno/avaliacao?aba=avaliacoes&tema=escuro`, async ({ esperarTexto, temTexto, foto }) => {
    confere(await esperarTexto("Acompanhamento por fotos", 12000), "aluno vê o cartão de fotos em Evolução");
    confere(await temTexto("Enviar minhas fotos"), "aluno pode enviar as fotos");
    await foto("avaliacao-aluno-fotos");
  });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo");
process.exit(falhas ? 1 : 0);
