// Finalizar sem registrar: treino de musculação, cardio do aluno e aula ao vivo (modo demonstração).
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-descartar.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);
const caminho = (ev) => ev(`location.pathname + location.search`);

console.log("Aluno: treino, sair sem registrar");
{
  const { erros } = await sessao(`${base}?demo=aluno&ir=/aluno/treino&tema=escuro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    await esperarTexto("Exercícios de hoje", 12000);
    // o treino é uma linha da lista "Seus treinos": tocar nela já começa a sessão
    await ev(`[...document.querySelectorAll('button')].find((b) => b.innerText.split('\\n')[0].trim() === 'B' && b.innerText.includes('exercícios')).click()`);
    await dormir(700);
    if (await ev(`document.body.innerText.toLowerCase().includes('trocar de treino?')`)) await clicarTexto('Trocar e começar');
    await dormir(2400);
    await clicarTexto("Feito: Puxada frontal");
    await dormir(500);
    await ev(`document.querySelector('button[aria-label="Sair ou encerrar o treino"]').click()`);
    await dormir(500);
    confere(await temTexto("Sair sem registrar nada"), "sair do treino oferece sair sem registrar");
    await clicarTexto("Sair sem registrar nada");
    await dormir(500);
    confere((await temTexto("Descartar sem registrar?")) && (await temTexto("Sim, descartar")), "pede confirmação antes de apagar");
    await foto("treino-descartar");
    await clicarTexto("Sim, descartar");
    await dormir(1500);
    confere((await caminho(ev)).startsWith("/aluno"), "volta para o início do aluno");
    confere(await temTexto("Treino descartado"), "avisa que nada foi registrado");
  });
  if (erros.some(ruido)) console.log(erros.filter(ruido).slice(0, 4));
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Aluno: treino, desfazer depois de salvar");
{
  const { erros } = await sessao(`${base}?demo=aluno&ir=/aluno/treino&tema=escuro`, async ({ ev, clicarTexto, esperarTexto, temTexto }) => {
    await esperarTexto("Exercícios de hoje", 12000);
    // o treino é uma linha da lista "Seus treinos": tocar nela já começa a sessão
    await ev(`[...document.querySelectorAll('button')].find((b) => b.innerText.split('\\n')[0].trim() === 'B' && b.innerText.includes('exercícios')).click()`);
    await dormir(700);
    if (await ev(`document.body.innerText.toLowerCase().includes('trocar de treino?')`)) await clicarTexto('Trocar e começar');
    await dormir(2400);
    await clicarTexto("Feito: Puxada frontal");
    await dormir(500);
    await ev(`document.querySelector('button[aria-label="Sair ou encerrar o treino"]').click()`);
    await dormir(500);
    await clicarTexto("Encerrar o treino agora");
    await dormir(600);
    confere(await temTexto("Foi sem querer? Descartar sem registrar"), "tela de encerrar tem o descarte");
    await clicarTexto("Salvar treino");
    await dormir(1500);
    confere(await temTexto("Foi sem querer? Desfazer o registro"), "depois de salvar dá para desfazer");
    await clicarTexto("Foi sem querer? Desfazer o registro");
    await dormir(500);
    confere(await temTexto("Desfazer este registro?"), "pede confirmação");
    await clicarTexto("Sim, descartar");
    await dormir(1500);
    confere((await caminho(ev)).startsWith("/aluno") && (await temTexto("Treino descartado")), "registro desfeito e volta ao início");
  });
  if (erros.some(ruido)) console.log(erros.filter(ruido).slice(0, 4));
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Aluno: cardio, finalizar sem registrar");
{
  const { erros } = await sessao(`${base}?demo=aluno&ir=/aluno/cardio&tema=escuro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    await esperarTexto("Treino ao vivo", 12000);
    await clicarTexto("Entrar na aula");
    await dormir(500);
    await ev(`document.querySelector('input[type=checkbox]').click()`);
    await dormir(200);
    await clicarTexto("Entrar e conectar bracelete");
    await esperarTexto("Entrar na aula agora", 5000);
    await clicarTexto("Entrar na aula agora");
    await dormir(3500);
    await clicarTexto("Finalizar e sair da aula");
    await dormir(600);
    confere(await temTexto("Foi sem querer? Finalizar sem registrar"), "confirmação do cardio tem o descarte");
    await foto("cardio-descartar");
    await clicarTexto("Foi sem querer? Finalizar sem registrar");
    await dormir(1500);
    confere(await temTexto("Treino descartado"), "avisa que nada foi registrado");
    confere(!(await temTexto("XP ganhos")) && !(await temTexto("Treino concluído")), "não mostra resultado nem XP");
  });
  if (erros.some(ruido)) console.log(erros.filter(ruido).slice(0, 4));
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Personal: aula ao vivo, finalizar sem registrar");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/cardio&tema=escuro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    await esperarTexto("Vamos montar a sala?", 12000);
    await clicarTexto("Abrir sala da aula");
    await esperarTexto("Iniciar aula agora", 6000);
    await clicarTexto("Iniciar aula agora");
    confere(await esperarTexto("AO VIVO", 6000), "aula iniciada");
    await dormir(2000);
    await clicarTexto("Finalizar e salvar a aula completa", { ultimo: true });
    await dormir(600);
    confere(await temTexto("Foi sem querer? Finalizar sem registrar"), "confirmação da aula tem o descarte");
    await clicarTexto("Foi sem querer? Finalizar sem registrar");
    await dormir(400);
    confere(await temTexto("Toque de novo: apagar a aula"), "pede um segundo toque");
    await foto("aula-descartar");
    await clicarTexto("Toque de novo: apagar a aula");
    await dormir(1500);
    confere(await temTexto("Vamos montar a sala?"), "volta ao convite para iniciar");
    confere(!(await temTexto("Aula finalizada")), "não mostra resultado da aula");
    confere(await ev(`!document.querySelector('[aria-label^="Aula ao vivo em andamento"]')`), "faixa da aula some");
  });
  if (erros.some(ruido)) console.log(erros.filter(ruido).slice(0, 4));
  confere(!erros.some(ruido), "sem erros de console");
}

console.log(falhas ? `${falhas} falha(s)` : "Tudo certo");
process.exit(falhas ? 1 : 0);
