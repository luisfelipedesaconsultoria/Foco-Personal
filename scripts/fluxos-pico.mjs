// Pico e fim do treino (modo demonstração): o descanso com bracelete pulsa no ritmo real do coração e mostra a queda de bpm;
// o fim do treino conta os números até o valor; quem pede menos movimento não vê a animação.
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-pico.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);

console.log("Aluno: descanso com o bracelete ligado");
{
  const { erros } = await sessao(`${base}?demo=aluno&ir=/sessao&tema=escuro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    confere(await esperarTexto("EXERCÍCIO", 12000), "sessão abre");
    await ev(`(document.querySelector('[data-testid="conectar-bracelete-faixa"]') || document.querySelector('[data-testid="conectar-bracelete-treino"]'))?.click()`);
    await dormir(2500);
    await clicarTexto("Série feita");
    await dormir(900);
    confere(await temTexto("Descanse"), "descanso depois da série");
    const caixa = () => ev(`(() => { const b = document.querySelector('[data-testid="descanso-bpm"]'); if (!b) return null; const c = b.querySelector('.coracao-bate'); const a = document.querySelector('.anel-bate'); return { texto: b.innerText, aria: b.getAttribute('aria-label'), bpm: Number(b.querySelector('.font-num').innerText), dur: c ? parseFloat(getComputedStyle(c).animationDuration) * 1000 : null, nome: c ? getComputedStyle(c).animationName : null, anel: !!a, anelNome: a ? getComputedStyle(a).animationName : null }; })()`);
    const c1 = await caixa();
    confere(!!c1, "o descanso mostra a frequência do bracelete");
    if (c1) {
      confere(c1.bpm >= 40 && c1.bpm <= 200 && Number.isFinite(c1.bpm), `bpm legível (${c1.bpm})`);
      const esperado = Math.round(60000 / (Math.round(c1.bpm / 4) * 4));
      confere(Math.abs(c1.dur - esperado) <= 80, `o coração bate no ritmo real: ${Math.round(c1.dur)} ms por batida para ${c1.bpm} bpm (esperado ~${esperado})`);
      confere(c1.nome === "coracaoBate" && c1.anel && c1.anelNome === "anelBate", "coração e anel estão animados");
      confere(/batimentos por minuto/.test(c1.aria || ""), "tem descrição para leitor de tela");
    }
    await foto("pico-descanso-bpm");
    // Tema claro, mesma tela: legível
    await ev(`document.documentElement.setAttribute('data-tema', 'claro')`);
    await clicarTexto("Pular descanso");
    await dormir(400);
  });
  confere(!erros.some(ruido), "sem erros de console");
  if (erros.some(ruido)) console.log(erros.filter(ruido).slice(0, 4));
}

console.log("Aluno: descanso sem bracelete (nada muda)");
{
  const { erros } = await sessao(`${base}?demo=aluno&ir=/sessao&tema=escuro`, async ({ ev, clicarTexto, esperarTexto, temTexto }) => {
    await esperarTexto("EXERCÍCIO", 12000);
    await clicarTexto("Série feita");
    await dormir(900);
    confere(await temTexto("Descanse"), "descanso aparece");
    confere(!(await ev(`!!document.querySelector('[data-testid="descanso-bpm"]')`)) && !(await ev(`!!document.querySelector('.anel-bate, .coracao-bate')`)), "sem bracelete, não aparece coração nem pulso");
    await clicarTexto("Pular descanso");
  });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Aluno: menos movimento no aparelho");
{
  const { erros } = await sessao(`${base}?demo=aluno&ir=/sessao&tema=escuro`, async ({ ev, cmd, clicarTexto, esperarTexto, temTexto }) => {
    await cmd("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
    await esperarTexto("EXERCÍCIO", 12000);
    await ev(`(document.querySelector('[data-testid="conectar-bracelete-faixa"]') || document.querySelector('[data-testid="conectar-bracelete-treino"]'))?.click()`);
    await dormir(2500);
    await clicarTexto("Série feita");
    await dormir(900);
    const anim = await ev(`(() => { const c = document.querySelector('.coracao-bate'); const a = document.querySelector('.anel-bate'); return { c: c ? getComputedStyle(c).animationName : 'sem', a: a ? getComputedStyle(a).animationName : 'sem' }; })()`);
    confere(anim.c === "none" && anim.a === "none", "o coração e o anel ficam parados");
    await clicarTexto("Pular descanso");
  });
  confere(!erros.some(ruido), "sem erros de console");
}

// Fim do treino: termina tudo, salva e acompanha os números.
const terminarTudo = async ({ ev, clicarTexto, temTexto }) => {
  for (let i = 0; i < 40 && !(await temTexto("Salvar treino")); i++) {
    if (await temTexto("Descanse")) await clicarTexto("Pular descanso");
    else if (await temTexto("Como foi este exercício?")) await clicarTexto("Pular o feedback");
    else await clicarTexto("Série feita");
    await dormir(650);
  }
  await ev(`document.querySelector('[aria-label^="Esforço 8"]')?.click()`);
};
const numeros = (ev) => ev(`(() => { const t = [...document.querySelectorAll('.font-num')].map((e) => e.innerText.trim()); const xp = t.find((x) => /^\\+\\d+$/.test(x)); return { xp: xp ? Number(xp.slice(1)) : null, todos: t.join('|') }; })()`);

console.log("Aluno: os números do fim do treino contam até o valor");
{
  const { erros } = await sessao(`${base}?demo=aluno&ir=/sessao&tema=escuro`, async ({ ev, clicarTexto, temTexto, esperarTexto, foto }) => {
    await esperarTexto("EXERCÍCIO", 12000);
    await terminarTudo({ ev, clicarTexto, temTexto });
    await ev(`(() => { const b = [...document.querySelectorAll('button')].find((x) => x.innerText.includes('Salvar treino')); window.__amostras = []; b.click(); const ini = performance.now(); const t = setInterval(() => { const x = [...document.querySelectorAll('.font-num')].map((e) => e.innerText.trim()).find((s) => /^\\+\\d+$/.test(s)); window.__amostras.push({ t: Math.round(performance.now() - ini), xp: x ? Number(x.slice(1)) : null }); if (performance.now() - ini > 2500) clearInterval(t); }, 40); })()`);
    await dormir(3200);
    const amostras = (await ev(`window.__amostras`)).filter((a) => a.xp !== null);
    confere(amostras.length > 5, `o XP apareceu na tela (${amostras.length} leituras)`);
    const final = amostras[amostras.length - 1]?.xp;
    const subiu = amostras.every((a, i) => i === 0 || a.xp >= amostras[i - 1].xp);
    confere(subiu, "o XP só sobe durante a contagem");
    if (final > 0) confere(amostras[0].xp < final, `começa abaixo do valor final (${amostras[0].xp} → ${final})`);
    confere(Number.isFinite(final), `termina num valor válido (+${final})`);
    const n = await numeros(ev);
    confere(!/NaN|undefined/.test(n.todos), "nenhum número virou NaN");
    await foto("pico-fim-treino");
  });
  confere(!erros.some(ruido), "sem erros de console");
  if (erros.some(ruido)) console.log(erros.filter(ruido).slice(0, 4));
}

console.log("Aluno: fim do treino com menos movimento mostra o valor direto");
{
  const { erros } = await sessao(`${base}?demo=aluno&ir=/sessao&tema=escuro`, async ({ ev, cmd, clicarTexto, temTexto, esperarTexto }) => {
    await cmd("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
    await esperarTexto("EXERCÍCIO", 12000);
    await terminarTudo({ ev, clicarTexto, temTexto });
    await ev(`[...document.querySelectorAll('button')].find((x) => x.innerText.includes('Salvar treino')).click()`);
    await dormir(150);
    const a = (await numeros(ev)).xp;
    await dormir(1500);
    const b = (await numeros(ev)).xp;
    confere(a !== null && a === b, `o XP já aparece no valor final (+${a})`);
  });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log(falhas ? `\n${falhas} verificação(ões) falharam.` : "\nTudo certo.");
process.exit(falhas ? 1 : 0);
