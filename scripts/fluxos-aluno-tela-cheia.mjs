// Tela cheia no cardio do aluno (modo demonstração): abre, mantém a tela acesa (Wake Lock), mostra FC/kcal/tempo/meta
// em tamanho grande, acompanha o treino por baixo e sai pelo X e pelo Esc.
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-aluno-tela-cheia.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);

// Wake Lock de mentira: conta pedidos e liberações, para provar que a tela cheia mantém a tela acesa.
const FALSO_WAKE = `(() => {
  window.__wake = { pedidos: 0, ativos: 0 };
  Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: { request: async () => {
    window.__wake.pedidos += 1; window.__wake.ativos += 1;
    const l = { released: false, addEventListener() {}, release: async () => { if (!l.released) { l.released = true; window.__wake.ativos -= 1; } } };
    return l;
  } } });
})()`;

for (const [nome, largura, altura] of [["em pé", 390, 844], ["em pé (tela baixa)", 390, 650], ["deitado", 844, 390], ["deitado (tela baixa)", 844, 340]]) {
  console.log(`Aluno: tela cheia no cardio (${nome})`);
  const { erros } = await sessao(`${base}?demo=aluno&ir=/aluno/cardio&tema=escuro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    await ev(FALSO_WAKE);
    confere(await esperarTexto("Cardio extra com bracelete", 12000), "tela do cardio do aluno");
    confere(!(await ev(`!!document.querySelector('[data-testid="abrir-tela-cheia"]')`)), "antes de começar não há botão de tela cheia");
    await clicarTexto("Calorias", { seletor: "button", ultimo: true });
    await dormir(300);
    await clicarTexto("150 kcal", { seletor: "button" });
    await clicarTexto("Conectar bracelete");
    await esperarTexto("PREPARAÇÃO", 4000);
    await dormir(1500);
    await clicarTexto("Começar treino");
    await dormir(3500);
    confere(await ev(`!!document.querySelector('[data-testid="abrir-tela-cheia"]')`), "no treino aparece o botão Tela cheia");

    const antes = await ev(`window.__wake.pedidos`);
    await ev(`document.querySelector('[data-testid="abrir-tela-cheia"]').click()`);
    await dormir(1200);
    confere(await ev(`!!document.querySelector('[data-testid="tela-cheia-treino"]')`), "a tela cheia abre");
    confere(await ev(`(() => { const e = document.querySelector('[data-testid="tela-cheia-treino"]'); return e.scrollHeight <= e.clientHeight + 1; })()`), "tudo cabe na tela, sem rolagem");
    confere((await ev(`window.__wake.ativos`)) >= 1, "a tela fica acesa (Wake Lock ativo)");
    const m = await ev(`(() => {
      const r = document.querySelector('[data-testid="tela-cheia-treino"]').getBoundingClientRect();
      const bpm = document.querySelector('[data-testid="tela-cheia-treino"] [data-testid="destaque-fc"] .font-num');
      return { cobre: r.width >= document.documentElement.clientWidth - 1 && r.height >= innerHeight - 1, bpm: Number(bpm.innerText), tam: parseFloat(getComputedStyle(bpm).fontSize), lateral: document.documentElement.scrollWidth > innerWidth + 1 };
    })()`);
    confere(m.cobre, "cobre a tela toda");
    confere(await ev(`(() => { const c = getComputedStyle(document.querySelector('[data-testid="tela-cheia-treino"]')).backgroundColor; return /^rgb\\(/.test(c); })()`), "fundo totalmente opaco: o app não aparece por baixo");
    confere(m.bpm > 0 && m.tam >= 64, `batimento em tamanho grande (${m.bpm} bpm, ${Math.round(m.tam)}px)`);
    confere(!m.lateral, "sem rolagem horizontal");
    confere(/^\d+/.test(await ev(`document.querySelector('[data-testid="tela-cheia-treino"] [data-testid="meta-destaque"] .font-num').innerText`)) && /^\d+:\d{2}$/.test(await ev(`document.querySelector('[data-testid="tela-cheia-tempo"]').innerText`)), "calorias e tempo à vista");
    confere(await ev(`document.querySelector('[data-testid="tela-cheia-treino"] [data-testid="meta-destaque"]')?.innerText.includes('150 kcal')`), "a meta escolhida aparece em destaque");
    const t1 = await ev(`document.querySelector('[data-testid="tela-cheia-tempo"]').innerText`);
    await dormir(2500);
    const t2 = await ev(`document.querySelector('[data-testid="tela-cheia-tempo"]').innerText`);
    confere(t1 !== t2, `o tempo continua andando por baixo (${t1} → ${t2})`);
    await foto(`aluno-tela-cheia-${largura}`);

    // sai pelo X: o treino continua e a tela acesa continua (o treino em si a mantém)
    await ev(`document.querySelector('[data-testid="sair-tela-cheia"]').click()`);
    await dormir(600);
    confere(!(await ev(`!!document.querySelector('[data-testid="tela-cheia-treino"]')`)), "o X fecha a tela cheia");
    confere(await temTexto("Finalizar treino"), "o treino continua no ar");
    confere((await ev(`window.__wake.ativos`)) >= 1, "a tela continua acesa com o treino no ar");

    // abre de novo e sai pelo Esc
    await ev(`document.querySelector('[data-testid="abrir-tela-cheia"]').click()`);
    await dormir(600);
    await ev(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))`);
    await dormir(500);
    confere(!(await ev(`!!document.querySelector('[data-testid="tela-cheia-treino"]')`)), "a tecla Esc também fecha");
    confere((await ev(`window.__wake.ativos`)) >= 1 && (await ev(`window.__wake.pedidos`)) >= antes, "depois de sair pelo Esc a tela segue acesa com o treino");

    // finaliza: a tela acesa é solta no fim
    await clicarTexto("Finalizar treino", { seletor: "button" });
    await dormir(600);
    await clicarTexto("Finalizar e salvar", { seletor: "button", ultimo: true });
    await dormir(1800);
    confere(await temTexto("Treino concluído"), "resultado do treino");
    confere((await ev(`window.__wake.ativos`)) === 0, "ao terminar, a tela acesa é liberada");
  }, { largura, altura });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log(falhas ? `\n${falhas} verificação(ões) falharam` : "\nTudo certo");
process.exit(falhas ? 1 : 0);
