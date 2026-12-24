// Aula com vários braceletes de verdade (hook real, Bluetooth falso): quem mede, quem manda zero e quem não manda nada;
// e o telão (lado a lado, fundo claro, aviso de sala de preparação).
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-aula-varios.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);

const BLE_VARIOS = `(() => {
  const bt = (window.__bt = { fila: [], parado: {}, conexoes: {} });
  bt.novo = (id, bpm) => {
    const ouvintes = [];
    const car = { startNotifications: async () => {}, addEventListener: (t, f) => ouvintes.push(f), removeEventListener() {} };
    const dev = { id, name: "Bracelete " + id, gatt: { connected: false, connect: async () => { dev.gatt.connected = true; bt.conexoes[id] = (bt.conexoes[id] || 0) + 1; return { getPrimaryService: async (s) => { if (s === "heart_rate") return { getCharacteristic: async () => car }; throw new Error("sem bateria"); } }; }, disconnect() { if (!dev.gatt.connected) return; dev.gatt.connected = false; (dev._d || []).forEach((f) => f({})); } }, addEventListener(t, f) { if (t === "gattserverdisconnected") (dev._d = dev._d || []).push(f); }, removeEventListener(t, f) { dev._d = (dev._d || []).filter((x) => x !== f); } };
    if (bpm !== null) setInterval(() => dev.gatt.connected && !bt.parado[id] && ouvintes.forEach((f) => f({ target: { value: new DataView(new Uint8Array([0, bpm]).buffer) } })), 500);
    return dev;
  };
  Object.defineProperty(navigator, "bluetooth", { configurable: true, value: { requestDevice: async () => bt.fila.shift() } });
  return "ok";
})()`;

const nomeAvulso = (nome) => `(() => { const i = document.querySelector('input[aria-label="Nome"]'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(i, ${JSON.stringify(nome)}); i.dispatchEvent(new Event("input", { bubbles: true })); const d = document.querySelector('input[aria-label="Idade do participante"]'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(d, "35"); d.dispatchEvent(new Event("input", { bubbles: true })); })()`;

console.log("Aula com vários braceletes e telão");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/cardio&tema=claro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    await ev(BLE_VARIOS);
    await ev(`window.__bt.fila = [window.__bt.novo("a", 120), window.__bt.novo("b", 0), window.__bt.novo("c", null)]`);
    await esperarTexto("Abrir sala da aula", 12000);
    await clicarTexto("Abrir sala da aula");
    await esperarTexto("Iniciar aula agora", 8000);
    for (const nome of ["Visitante A", "Visitante B", "Visitante C"]) {
      await ev(`(document.querySelector('[data-testid="incluir-alunos-preparacao"]') || document.querySelector('[data-testid="incluir-alunos"]'))?.click()`);
      await dormir(500);
      await clicarTexto("Só desta aula");
      await dormir(300);
      await ev(nomeAvulso(nome));
      await dormir(200);
      await ev(`[...document.querySelectorAll("button")].filter((x) => x.innerText.trim().toLowerCase() === "incluir").pop().click()`);
      await dormir(600);
      await clicarTexto("Conectar");
      await dormir(1500);
    }
    await dormir(9500);
    await foto("aula-varios-preparacao");
    confere(await temTexto("Sem contato com a pele"), "o bracelete que manda zero mostra Sem contato com a pele");
    confere(await temTexto("Conectado, mas sem batimento"), "o que não manda nada mostra Conectado, mas sem batimento");
    confere(await ev(`document.body.innerText.includes("120")`), "o outro segue medindo ao lado dos dois");
    confere(await ev(`!!document.querySelector('[data-testid="aviso-nao-comecou"]')`), "avisa que a aula não começou (por isso nada pontua)");
    await clicarTexto("Iniciar aula agora");
    await dormir(5500);
    await foto("aula-varios-iniciada");
    // um bracelete trava sem avisar (continua conectado, mas para de mandar leitura): o app derruba e refaz a conexão sozinho
    await ev('window.__bt.parado.a = true');
    await dormir(17000);
    await ev('window.__bt.parado.a = false');
    await dormir(9000);
    const conexoes = await ev('window.__bt.conexoes.a');
    confere(conexoes >= 2, "o bracelete que travou foi reconectado sozinho (" + conexoes + " conexões)");
    confere(await ev('document.body.innerText.includes("120")'), "e voltou a medir (120)");
    await foto("aula-varios-travou");
    await clicarTexto("Telão");
    await dormir(900);
    await foto("aula-varios-telao");
    confere(await ev(`(() => { const c = [...document.querySelectorAll('[data-testid="telao"] [data-testid="card-aluno"]')]; return c.length >= 2 && Math.abs(c[0].getBoundingClientRect().top - c[1].getBoundingClientRect().top) < 4; })()`), "no telão os cards ficam lado a lado");
    confere(await ev(`(() => { const m = getComputedStyle(document.querySelector('[aria-label="Telão da aula"]')).backgroundColor.match(/[0-9]+/g).map(Number); return m[0] < 60 && m[1] < 60; })()`), "o telão é sempre escuro, mesmo no tema claro (a academia vê de longe)");
    confere(!(await temTexto("SALA DE PREPARAÇÃO")), "depois de iniciar o telão não fala mais em preparação");
  });
  if (erros.some(ruido)) console.log(erros.filter(ruido).slice(0, 4));
  confere(!erros.some(ruido), "sem erros de console");
}

console.log(falhas ? `\n${falhas} verificações falharam` : "\ntudo certo");
process.exit(falhas ? 1 : 0);
