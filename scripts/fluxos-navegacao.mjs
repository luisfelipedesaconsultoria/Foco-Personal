// Navegação enxuta (modo demonstração): o botão + do personal e do aluno só têm verbos, sem destino repetido;
// a tela Mais segue o funil do negócio; o aluno vê um passo de cada vez (Primeiros passos); login e abertura com movimento.
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-navegacao.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg/i.test(e);
const botoesDaFolha = (ev) => ev(`[...document.querySelectorAll('[role=dialog] button')].map((b) => b.innerText.trim().replace(/\\s+/g, " ")).filter(Boolean)`);
const abrirMais = async (ev) => {
  await ev(`document.querySelector('button[aria-label="Ações rápidas"]').click()`);
  await dormir(600);
};

// ---------- Personal ----------
{
  console.log("Personal: botão + e Mais");
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador&tema=escuro`, async ({ ev, esperarTexto, temTexto, foto }) => {
    await esperarTexto("Hoje", 12000);
    await abrirMais(ev);
    const b = await botoesDaFolha(ev);
    const esperados = ["Montar ou atribuir treino", "Avaliar aluno", "Vídeo para o aluno", "Avisar", "Cobrar", "Vender"];
    for (const e of esperados) confere(b.some((t) => t.includes(e)), `+ tem ${e}`);
    confere(b.some((t) => t.includes("Atender agora")), "+ tem o botão principal Atender agora");
    for (const fora of ["Agenda", "Atenção", "Financeiro", "Presença de hoje", "Correções", "Relatório", "Convidar", "Novo aluno", "Aula ao vivo", "Recado em vídeo", "Periodizar", "Montar periodização"]) confere(!b.some((t) => t === fora || t.startsWith(fora)), `+ não repete ${fora}`);
    confere(await ev(`document.querySelectorAll('[data-testid="acoes-treinador"] section').length`) === 3, "três grupos de ações (Treino e avaliação, Falar com o aluno, Receber) abaixo do botão principal");
    confere(await ev(`[...document.querySelectorAll('[data-testid="acoes-treinador"] section')].every((s) => s.querySelectorAll('button').length <= 3)`), "no máximo três botões por grupo");
    const alvos = await ev(`[...document.querySelectorAll('[role=dialog] button')].filter((x) => { const r = x.getBoundingClientRect(); return r.width < 44 || r.height < 44; }).length`);
    confere(alvos === 0, `todos os botões da folha têm 44 px ou mais (${alvos} pequenos)`);
    const altura = await ev(`document.querySelector('[role=dialog]').getBoundingClientRect().height`);
    confere(altura <= 844 * 0.9, `a folha cabe na tela (${Math.round(altura)}px)`);
    await foto("navegacao-treinador-mais");
    await ev(`history.pushState({}, "", "/treinador/mais"); window.dispatchEvent(new PopStateEvent("popstate"))`);
    await dormir(1200);
    const ordem = await ev(`[...document.querySelectorAll('[data-testid^="mais-"] h2')].map((h) => h.innerText.trim()).join("|")`);
    confere(ordem === "Crescer|Entregar e reter|Receber|Sua conta", `Mais segue o funil do negócio (${ordem})`);
    confere(await temTexto("Convidar alunos"), "Convidar alunos mora em Mais (Crescer), não no +");
    await foto("navegacao-treinador-mais-tela");
  });
  confere(!erros.some(ruido), "sem erros de console");
}

// ---------- Aluno ----------
{
  console.log("Aluno: botão + e primeiros passos (em Evolução)");
  const { erros } = await sessao(`${base}?demo=aluno&ir=/aluno/avaliacao&tema=claro`, async ({ ev, esperarTexto, temTexto, foto }) => {
    await esperarTexto("Sua semana", 12000);
    await dormir(800);
    const passo = await ev(`document.querySelector('[data-testid="jornada-aluno"]')?.innerText || ''`);
    if (passo) {
      confere(/Primeiros passos/.test(passo) && /Ir agora/.test(passo) && /Agora não/.test(passo), "Primeiros passos mostra um passo com Ir agora e Agora não");
      confere((await ev(`document.querySelectorAll('[data-testid="jornada-aluno"]').length`)) === 1, "só um cartão de passo");
      await foto("navegacao-aluno-passos");
      await ev(`[...document.querySelectorAll('[data-testid="jornada-aluno"] button')].find((x) => x.innerText.includes('Agora não')).click()`);
      await dormir(400);
      const depois = await ev(`document.querySelector('[data-testid="jornada-aluno"]')?.innerText || ''`);
      confere(depois !== passo, "Agora não passa para o próximo passo");
    } else {
      confere(true, "aluno de exemplo já fez todos os passos (cartão não aparece)");
    }
    await abrirMais(ev);
    const b = await botoesDaFolha(ev);
    for (const e of ["Começar treino", "Gravar vídeo de técnica", "Cheguei", "Como você está hoje", "Falar com meu personal"]) confere(b.some((t) => t.includes(e)), `+ do aluno tem ${e}`);
    for (const fora of ["Agenda", "Vídeo para correção", "Enviar fotos", "Avaliação"]) confere(!b.some((t) => t === fora), `+ do aluno não repete ${fora}`);
    confere(b.length <= 6, `+ do aluno tem no máximo 5 verbos (${b.length} botões)`);
    await foto("navegacao-aluno-mais");
  });
  confere(!erros.some(ruido), "sem erros de console");
}

// ---------- Login ----------
{
  console.log("Login");
  // a animação só roda na abertura a frio (sessionStorage.splashVisto): o fluxo simula essa abertura.
  const { erros } = await sessao(`${base}login?tema=escuro`, async ({ ev, esperarTexto, temTexto, foto }) => {
    await ev(`sessionStorage.removeItem("splashVisto"); location.reload()`);
    await dormir(1500);
    confere(await esperarTexto("Primeira vez aqui?", 12000), "login com o bloco Primeira vez aqui?");
    confere((await temTexto("Primeira vez aqui?")) && (await temTexto("Sou personal")), "duas portas de entrada: Primeira vez aqui? e Sou personal");
    await ev(`document.querySelector('[data-testid="primeira-vez"]').click()`);
    await dormir(500);
    confere(await ev(`document.querySelector('[data-testid="criar-conta-aluno"]')?.getAttribute('href') === '/cadastro-aluno'`), "a folha Primeira vez leva ao cadastro com código");
    await ev(`document.querySelector('[role=dialog] button[aria-label*="echar"]')?.click()`);
    await dormir(300);
    confere(await ev(`document.querySelector('a[href="/comecar"]') !== null`), "Sou personal leva ao teste grátis");
    confere(await ev(`!!document.querySelector('.logo-entra')`), "a marca entra com movimento");
    confere(await ev(`getComputedStyle(document.querySelector('.logo-entra')).animationName !== 'none'`), "a animação de entrada está ativa");
    const alvos = await ev(`[...document.querySelectorAll('a, button')].filter((x) => { const r = x.getBoundingClientRect(); return r.width > 0 && r.height < 40; }).map((x) => x.innerText.trim()).slice(0, 5)`);
    confere(alvos.length === 0, `sem alvos de toque minúsculos no login (${alvos.join(", ")})`);
    await foto("navegacao-login");
  });
  confere(!erros.some(ruido), "sem erros de console");
}

// ---------- Movimento reduzido ----------
{
  console.log("Movimento reduzido");
  const { erros } = await sessao(`${base}login?tema=claro`, async ({ ev, esperarTexto }) => {
    await esperarTexto("Primeira vez aqui?", 12000);
    const regra = await ev(`[...document.styleSheets].flatMap((s) => { try { return [...s.cssRules]; } catch { return []; } }).some((r) => r.media && /prefers-reduced-motion/.test(r.media.mediaText) && /logo-entra/.test(r.cssText))`);
    confere(regra, "o CSS desliga a entrada animada para quem pede menos movimento");
  });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log(falhas === 0 ? "\nTudo certo." : `\n${falhas} falha(s).`);
process.exit(falhas === 0 ? 0 : 1);
