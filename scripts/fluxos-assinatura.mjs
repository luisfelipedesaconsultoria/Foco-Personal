// Assinatura de movimento (modo demonstração): o personal escolhe o jeito do app se mexer, sente na hora (animação e vibração),
// pode abrir exceção por aluno, e quem pede menos movimento no aparelho não vê animação.
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-assinatura.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);

const clicarBotao = (ev, texto) => ev(`(() => { const b = [...document.querySelectorAll('button')].find((x) => x.innerText.trim() === ${JSON.stringify(texto)}); if (!b) return false; b.click(); return true; })()`);
const raiz = (ev) => ev(`({ ass: document.documentElement.dataset.movimento || null, pico: getComputedStyle(document.documentElement).getPropertyValue('--mov-pico').trim(), selo: getComputedStyle(document.documentElement).getPropertyValue('--mov-selo-dur').trim() })`);

console.log("Personal: escolher a assinatura de movimento");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/combinados&tema=escuro`, async ({ ev, esperarTexto, temTexto, clicarTexto, foto }) => {
    confere(await esperarTexto("Movimento do app", 12000), "a opção aparece em Regras e combinados");
    confere((await raiz(ev)).ass === "firme", "começa no movimento de sempre (firme)");
    await clicarTexto("Movimento do app");
    await dormir(400);
    confere(await temTexto("Sentir agora"), "o botão Sentir agora aparece");
    // O clique do roteiro não conta como toque de verdade para o navegador: finge a ativação e anota o que seria vibrado.
    await ev(`window.__vib = null; navigator.vibrate = (p) => { window.__vib = p; return true; }; Object.defineProperty(navigator, "userActivation", { value: { hasBeenActive: true }, configurable: true }); true`);

    const caso = async (nome, esperado) => {
      confere(await clicarBotao(ev, nome), `escolhe ${nome}`);
      await dormir(500);
      const r = await raiz(ev);
      confere(r.ass === esperado.ass, `o app inteiro passa para ${esperado.ass}`);
      confere(r.pico === esperado.pico, `a mola das conquistas fica em ${esperado.pico} (lido ${r.pico})`);
      confere(await temTexto(`Movimento ${nome.toLowerCase()} para os seus alunos`), "o aviso confirma a escolha");
      await ev(`window.__vib = null; document.querySelector('[data-testid="sentir-movimento"]').click()`);
      await dormir(200);
      const sentiu = await ev(`(() => { const s = document.querySelector('[data-testid="sentir-selo"]'); return { selo: !!s, dur: s ? getComputedStyle(s).animationDuration : null, vib: window.__vib }; })()`);
      confere(sentiu.selo, "Sentir agora mostra o selo de sucesso");
      confere(sentiu.dur === esperado.dur, `o selo dura ${esperado.dur} (lido ${sentiu.dur})`);
      confere(JSON.stringify(sentiu.vib) === JSON.stringify(esperado.vib), `a vibração é ${JSON.stringify(esperado.vib)} (lida ${JSON.stringify(sentiu.vib)})`);
    };
    await caso("Suave", { ass: "suave", pico: "1.04", dur: "0.42s", vib: [12] });
    await foto("assinatura-suave");
    await caso("Vibrante", { ass: "vibrante", pico: "1.24", dur: "0.3s", vib: [20, 30, 20, 30, 45] });
    await foto("assinatura-vibrante");
    await caso("Firme", { ass: "firme", pico: "1.12", dur: "0.34s", vib: [15, 40, 25] });

    const cabe = await ev(`document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1`);
    confere(cabe, "sem rolagem lateral");
    const alvos = await ev(`[...document.querySelectorAll('[data-testid="combinados-movimento"] button')].filter((b) => b.getBoundingClientRect().height > 0 && b.getBoundingClientRect().height < 44).map((b) => b.innerText.trim())`);
    confere(alvos.length === 0, `todos os botões da seção têm 44px ou mais${alvos.length ? ` (pequenos: ${alvos.join(", ")})` : ""}`);
  });
  confere(!erros.some(ruido), "sem erros de console");
  if (erros.some(ruido)) console.log(erros.filter(ruido).slice(0, 4));
}

console.log("Personal: menos movimento no aparelho vale mais que qualquer assinatura");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/combinados&tema=claro`, async ({ ev, cmd, esperarTexto, clicarTexto }) => {
    await cmd("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
    await esperarTexto("Movimento do app", 12000);
    await clicarTexto("Movimento do app");
    await dormir(300);
    await clicarBotao(ev, "Vibrante");
    await dormir(400);
    await ev(`document.querySelector('[data-testid="sentir-movimento"]').click()`);
    await dormir(200);
    const nome = await ev(`getComputedStyle(document.querySelector('[data-testid="sentir-selo"]')).animationName`);
    confere(nome === "none", `o selo não anima (${nome})`);
  });
  confere(!erros.some(ruido), "sem erros de console");
  if (erros.some(ruido)) console.log(erros.filter(ruido).slice(0, 4));
}

console.log("Personal: exceção por aluno");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/alunos/demo-1&tema=escuro`, async ({ ev, esperarTexto, temTexto, clicarTexto, foto }) => {
    await esperarTexto("Rebeca", 12000);
    await clicarTexto("Combinados");
    confere(await esperarTexto("Movimento do app", 8000), "a ficha do aluno tem a opção de movimento");
    confere(await temTexto("Como no geral (firme)"), "mostra o que vale no geral");
    await clicarBotao(ev, "Vibrante");
    await dormir(500);
    confere(await temTexto("Movimento vibrante só para ele"), "o aviso confirma a exceção");
    await foto("assinatura-aluno");
  });
  confere(!erros.some(ruido), "sem erros de console");
  if (erros.some(ruido)) console.log(erros.filter(ruido).slice(0, 4));
}

console.log("Aluno: o app liga a assinatura que o servidor mandou");
{
  const { erros } = await sessao(`${base}?demo=aluno&tema=escuro`, async ({ ev, esperarTexto }) => {
    await esperarTexto("Treino", 12000);
    await dormir(500);
    const r = await raiz(ev);
    confere(r.ass === "firme", `o app do aluno traz o movimento (${r.ass})`);
  });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log(falhas ? `\n${falhas} verificação(ões) falharam.` : "\nTudo certo.");
process.exit(falhas ? 1 : 0);
