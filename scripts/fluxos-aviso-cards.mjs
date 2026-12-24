// Aviso opcional da aula, cardio individual lado a lado e cards de resultado (modo demonstração, Bluetooth de mentira).
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-aviso-cards.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);

const BLE = `(() => {
  const bt = (window.__bt = { fila: [] });
  bt.novo = (id, bpm) => {
    const ouvintes = [];
    const car = { startNotifications: async () => {}, addEventListener: (t, f) => ouvintes.push(f), removeEventListener() {} };
    const dev = { id, name: "Bracelete " + id, gatt: { connected: false, connect: async () => { dev.gatt.connected = true; return { getPrimaryService: async (s) => { if (s === "heart_rate") return { getCharacteristic: async () => car }; throw new Error("sem bateria"); } }; }, disconnect() { dev.gatt.connected = false; } }, addEventListener() {}, removeEventListener() {} };
    setInterval(() => dev.gatt.connected && ouvintes.forEach((f) => f({ target: { value: new DataView(new Uint8Array([0, bpm]).buffer) } })), 500);
    return dev;
  };
  Object.defineProperty(navigator, "bluetooth", { configurable: true, value: { requestDevice: async () => bt.fila.shift() } });
  return "ok";
})()`;

console.log("Aviso da aula: opcional, com texto e escolha de alunos");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/cardio&tema=claro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    await esperarTexto("Abrir sala da aula", 12000);
    confere(await temTexto("Avisar os alunos agora?"), "o formulário da aula pergunta Avisar os alunos agora?");
    confere(await ev(`!!document.querySelector('[data-testid="texto-do-aviso"]')`), "começa ligado (padrão da pergunta): aparece o campo de texto do aviso");
    await ev(`document.querySelector('[data-testid="aviso-da-aula"] [role="switch"]').click()`);
    await dormir(400);
    confere(!(await ev(`!!document.querySelector('[data-testid="texto-do-aviso"]')`)), "desligado, some o texto e a lista (a sala abre em silêncio, bom para testar)");
    await ev(`document.querySelector('[data-testid="aviso-da-aula"] [role="switch"]').click()`);
    await dormir(400);
    confere(await ev(`!!document.querySelector('[data-testid="texto-do-aviso"]')`), "ligado de novo, volta o campo de texto do aviso");
    await ev(`(() => { const t = document.querySelector('[data-testid="texto-do-aviso"]'); Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set.call(t, "Traga uma toalha"); t.dispatchEvent(new Event("input", { bubbles: true })); })()`);
    await ev(`document.querySelector('[data-testid="aviso-escolher"]').click()`);
    await dormir(800);
    confere(await ev(`!!document.querySelector('[data-testid="lista-aviso"]')`), "escolher alunos mostra a lista dos alunos");
    confere(await ev(`document.querySelector('button[type="submit"]').disabled`), "sem nenhum aluno marcado o botão de abrir a sala fica bloqueado");
    await ev(`document.querySelector('[data-testid="lista-aviso"] button').click()`);
    await dormir(300);
    confere(!(await ev(`document.querySelector('button[type="submit"]').disabled`)), "com um aluno marcado o botão libera");
    await foto("aviso-aula");
    await clicarTexto("Abrir sala da aula");
    await esperarTexto("Iniciar aula agora", 8000);
    confere(await ev(`!!document.querySelector('[data-testid="avisar-que-comecou"]')`), "na sala há a opção de avisar que a aula começou (opcional)");
  });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Cardio individual: braceletes lado a lado e card do resultado");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/atendimento/demo-1?aba=cardio")}&tema=claro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    await esperarTexto("Conectar", 12000);
    await ev(BLE);
    await ev(`window.__bt.fila = [window.__bt.novo("A", 120), window.__bt.novo("B", 135), window.__bt.novo("C", 150)]`);
    const comecar = () => ev(`document.querySelector('[data-testid="comecar-slot"]')?.click()`);
    await clicarTexto("Conectar", { seletor: "button" });
    await dormir(2500);
    await comecar();
    for (const nome of ["João Pedro", "Marina Costa"]) {
      await clicarTexto("Adicionar outro aluno", { seletor: "button" });
      await dormir(500);
      await ev(`(() => { const s = document.querySelector('select[aria-label="Aluno"]'); const o = [...s.options].find((x) => x.text.includes(${JSON.stringify(nome)})); Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value").set.call(s, o.value); s.dispatchEvent(new Event("change", { bubbles: true })); })()`);
      await dormir(300);
      await clicarTexto("Adicionar", { seletor: "button", ultimo: true });
      await dormir(600);
      await clicarTexto("Conectar", { seletor: "button" });
      await dormir(2500);
      await comecar();
    }
    await dormir(2500);
    const grade = await ev(`(() => { const c = [...document.querySelectorAll('[data-testid="grade-cardio"] > *')]; return { n: c.length, mesmaLinha: c.length > 1 && Math.abs(c[0].getBoundingClientRect().top - c[1].getBoundingClientRect().top) < 4 }; })()`);
    confere(grade && grade.n === 3, `os três braceletes aparecem na grade (${grade && grade.n})`);
    confere(grade && grade.mesmaLinha, "os cards ficam lado a lado, sem precisar rolar a tela");
    confere(await ev(`(() => { const e = document.querySelector('[data-testid="calorias-totais"]'); return !!e && e.innerText.includes("3 alunos") && Number(e.querySelector('[data-testid="calorias-total-valor"]').innerText) >= 0; })()`), "as calorias de todos aparecem somadas (3 alunos)");
    await foto("cardio-lado-a-lado");
    // finalizar o primeiro e ver o card de resultado
    await ev(`document.querySelector('[data-testid="finalizar-slot"]').click()`);
    await dormir(500);
    await clicarTexto("Finalizar e salvar", { seletor: "button", ultimo: true });
    await esperarTexto("Cardio salvo", 6000);
    confere(await ev(`!!document.querySelector('[data-testid="resultado-cardio"]')`), "ao finalizar abre o resultado com o card para compartilhar");
    confere(await temTexto("Gerar card do resultado"), "tem o botão de gerar o card");
    await clicarTexto("Gerar card do resultado", { seletor: "button" });
    await dormir(2500);
    confere(await ev(`!!document.querySelector('img[src^="blob:"]')`), "o card é gerado e aparece na prévia");
    await foto("cardio-card-previa");
  });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Aula ao vivo: card do resultado com todos os participantes");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/cardio&tema=claro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    await esperarTexto("Abrir sala da aula", 12000);
    await clicarTexto("Abrir sala da aula");
    await esperarTexto("Iniciar aula agora", 8000);
    await clicarTexto("Iniciar aula agora");
    await dormir(4000);
    await clicarTexto("Finalizar e salvar a aula completa");
    await dormir(600);
    await clicarTexto("Sim, finalizar e salvar tudo", { seletor: "button" });
    await esperarTexto("Aula finalizada", 8000);
    await foto("aula-resultado");
    confere(await temTexto("Gerar card da aula"), "o resultado da aula tem o botão de gerar o card");
    await clicarTexto("Gerar card da aula", { seletor: "button" });
    await dormir(3000);
    confere(await ev(`!!document.querySelector('img[src^="blob:"]')`), "o card da aula é gerado");
    await foto("aula-card-previa");
  });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log(falhas ? `\n${falhas} verificações falharam` : "\ntudo certo");
process.exit(falhas ? 1 : 0);
