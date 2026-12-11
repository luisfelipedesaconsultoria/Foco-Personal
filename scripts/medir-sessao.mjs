// Mede se a tela do exercício (aluno, em andamento) cabe na tela sem rolagem, em vários tamanhos de celular.
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/medir-sessao.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
const tamanhos = [
  [360, 640, "pequeno (Galaxy A, iPhone SE antigo)"],
  [375, 667, "iPhone SE / 8"],
  [390, 844, "iPhone 14"],
  [412, 915, "Android grande"],
];
let falhas = 0;
for (const [largura, altura, nome] of tamanhos) {
  await sessao(`${base}?demo=treinador&ir=/treinador/atendimento/demo-1&tema=escuro`, async ({ ev, clicarTexto, esperarTexto, foto }) => {
    await esperarTexto("Atendimento presencial", 12000);
    await ev(`document.querySelector('[role=radiogroup][aria-label="Energia"] [role=radio]:nth-child(4)').click()`);
    await dormir(200);
    await clicarTexto("Registrar check-in");
    await dormir(1200);
    await clicarTexto("o treino do aluno");
    await dormir(2500);
    // A tela do exercício tem altura fixa e corta o excesso: o que importa é o conteúdo não passar da altura do próprio quadro.
    const m = JSON.parse(await ev(`(() => { const r = document.querySelector('[data-tela-exercicio]') || document.body; const ult = [...r.children].map((c) => c.getBoundingClientRect().bottom); return JSON.stringify({ doc: Math.max(r.scrollHeight, Math.round(Math.max(...ult))), vp: window.innerHeight, rolavel: r.scrollHeight > r.clientHeight + 1 || Math.max(...ult) > window.innerHeight + 1 }); })()`));
    const ok = !m.rolavel;
    if (!ok) falhas += 1;
    console.log(`${ok ? "  ok " : "  ROLA"} ${largura}x${altura} ${nome}: conteúdo ${m.doc}px para ${m.vp}px de tela`);
    await foto(`sessao-${largura}x${altura}`);
  }, { largura, altura });
}
// Bloco (bi-set no treino B e circuito de 4 no treino C do aluno demonstração): também tem que caber.
for (const [largura, altura, nome] of tamanhos) {
  for (const letra of ["B", "C"]) {
    await sessao(`${base}?demo=aluno&ir=/aluno/treino&tema=escuro`, async ({ ev, clicarTexto, esperarTexto, foto }) => {
      await esperarTexto("Exercícios de hoje", 12000);
      await ev(`[...document.querySelectorAll('button')].find((b) => b.innerText.split('\\n')[0].trim() === '${letra}' && b.innerText.includes('exercícios')).click()`);
      await dormir(700);
      if (await ev(`document.body.innerText.toLowerCase().includes('trocar de treino?')`)) await clicarTexto("Trocar e começar");
      await dormir(2400);
      await ev(`history.pushState({}, "", "/aluno/treino"); window.dispatchEvent(new PopStateEvent("popstate"))`);
      await dormir(1500);
      await clicarTexto("Começar sessão");
      await dormir(2200);
      const m = JSON.parse(await ev(`(() => { const r = document.querySelector('[data-tela-exercicio]'); if (!r) return JSON.stringify({ doc: 0, vp: 0, rolavel: true }); const ult = [...r.children].map((c) => c.getBoundingClientRect().bottom); return JSON.stringify({ doc: Math.round(Math.max(...ult)), vp: window.innerHeight, rolavel: r.scrollHeight > r.clientHeight + 1 || Math.max(...ult) > window.innerHeight + 1 }); })()`));
      const ok = !m.rolavel;
      if (!ok) falhas += 1;
      console.log(`${ok ? "  ok " : "  ROLA"} bloco ${letra} ${largura}x${altura} ${nome}: conteúdo ${m.doc}px para ${m.vp}px`);
      await foto(`bloco${letra}-${largura}x${altura}`);
    }, { largura, altura });
  }
}
console.log(falhas ? `${falhas} caso(s) com rolagem` : "Tudo cabe");
process.exit(falhas ? 1 : 0);
