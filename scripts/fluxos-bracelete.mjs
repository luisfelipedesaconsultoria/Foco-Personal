// Várias braceletes ao mesmo tempo, queda e reconexão (modo demonstração, com um Bluetooth de mentira no navegador).
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-bracelete.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);

// Bluetooth de mentira: cada bracelete manda uma leitura por segundo enquanto estiver conectada.
const FALSO = `(() => {
  const bt = (window.__bt = { fila: [], pedidos: 0, fora: {}, aparelhos: {} });
  const criar = (id, nome, bpm) => {
    const ouv = {};
    const car = { _l: {}, startNotifications: async () => car, addEventListener(t, f) { (car._l[t] = car._l[t] || []).push(f); }, removeEventListener(t, f) { car._l[t] = (car._l[t] || []).filter((x) => x !== f); } };
    const dev = {
      id, name: nome, bpm,
      addEventListener(t, f) { (ouv[t] = ouv[t] || []).push(f); },
      removeEventListener(t, f) { ouv[t] = (ouv[t] || []).filter((x) => x !== f); },
      gatt: {
        connected: false,
        connect: async () => {
          if (bt.fora[id]) throw new Error("fora de alcance");
          dev.gatt.connected = true;
          return { getPrimaryService: async (n) => { if (n !== "heart_rate") throw new Error("sem serviço"); return { getCharacteristic: async () => car }; } };
        },
        disconnect() { if (!dev.gatt.connected) return; dev.gatt.connected = false; (ouv.gattserverdisconnected || []).forEach((f) => f({})); },
      },
    };
    setInterval(() => {
      if (!dev.gatt.connected) return;
      const dv = new DataView(new ArrayBuffer(2));
      dv.setUint8(0, 0);
      dv.setUint8(1, dev.bpm);
      (car._l.characteristicvaluechanged || []).forEach((f) => f({ target: { value: dv } }));
    }, 1000);
    bt.aparelhos[id] = dev;
    return dev;
  };
  bt.novo = criar;
  Object.defineProperty(navigator, "bluetooth", { configurable: true, value: { requestDevice: async () => { bt.pedidos += 1; const d = bt.fila.shift(); if (!d) { const e = new Error("sem escolha"); e.name = "NotFoundError"; throw e; } return d; } } });
})()`;

const bpmsNaTela = (ev) => ev(`[...document.querySelectorAll('.font-num.batida')].map((e) => e.innerText.trim()).join(',')`);

console.log("Personal: atendimento individual com três braceletes");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/atendimento/demo-1?aba=cardio")}&tema=escuro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    await esperarTexto("Conectar", 12000);
    await ev(FALSO);
    await ev(`window.__bt.fila = [window.__bt.novo('A','Pulseira A',120), window.__bt.novo('B','Pulseira B',135), window.__bt.novo('C','Pulseira C',150)]`);
    await dormir(1200);
    // liga o primeiro (Rebeca), adiciona e liga mais dois
    await clicarTexto("Conectar", { seletor: "button" });
    await dormir(2500);
    await ev(`document.querySelector('[data-testid="comecar-slot"]')?.click()`);
    for (const nome of ["João Pedro", "Marina Costa"]) {
      await clicarTexto("Adicionar outro aluno", { seletor: "button" });
      await dormir(500);
      await ev(`(() => { const s = document.querySelector('select[aria-label="Aluno"]'); const o = [...s.options].find((x) => x.text.includes(${JSON.stringify(nome)})); const set = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set; set.call(s, o.value); s.dispatchEvent(new Event('change', { bubbles: true })); })()`);
      await dormir(300);
      await clicarTexto("Adicionar", { seletor: "button", ultimo: true });
      await dormir(600);
      await clicarTexto("Conectar", { seletor: "button" });
      await dormir(2500);
      await ev(`document.querySelector('[data-testid="comecar-slot"]')?.click()`);
    }
    const tres = await bpmsNaTela(ev);
    confere(tres.split(",").length === 3 && ["120", "135", "150"].every((v) => tres.split(",").includes(v)), `as três braceletes medem ao mesmo tempo (${tres})`);
    await foto("bracelete-tres");

    // a mesma bracelete escolhida de novo é recusada e não derruba a primeira
    await ev(`window.__bt.fila = [window.__bt.aparelhos.A]`);
    await clicarTexto("Adicionar outro aluno", { seletor: "button" });
    await dormir(400);
    await ev(`document.querySelector('[role="dialog"] button, .fixed button') && 0`);
    await ev(`(() => { const x = [...document.querySelectorAll('button')].find((b) => b.innerText.includes('Só desta aula') || b.innerText.includes('Aluno cadastrado')); return !!x; })()`);
    await clicarTexto("Só desta aula", { seletor: "button" });
    await dormir(300);
    await ev(`(() => { const i = document.querySelector('input[aria-label="Nome"]'); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(i, 'Visitante'); i.dispatchEvent(new Event('input', { bubbles: true })); const d = document.querySelector('input[aria-label="Idade do participante"]'); set.call(d, '35'); d.dispatchEvent(new Event('input', { bubbles: true })); })()`);
    await dormir(300);
    await clicarTexto("Adicionar", { seletor: "button", ultimo: true });
    await dormir(600);
    const antes = await ev(`window.__bt.pedidos`);
    await clicarTexto("Conectar", { seletor: "button" });
    await dormir(2200);
    confere(await temTexto("já está ligado a outra pessoa"), "escolher uma bracelete que já está em uso é recusado com aviso");
    confere((await bpmsNaTela(ev)).split(",").length === 3, "as outras três continuam medindo");
    await ev(`(() => { const b = [...document.querySelectorAll('button')].filter((x) => x.getAttribute('aria-label') && x.getAttribute('aria-label').startsWith('Remover Visitante')); b.forEach((x) => x.click()); })()`);
    await dormir(400);

    // uma cai: aparece Reconectar, e voltar não abre a lista do Bluetooth
    await ev(`window.__bt.fora.B = true; window.__bt.aparelhos.B.gatt.disconnect()`);
    await dormir(1500);
    confere(await temTexto("Reconectar agora"), "a bracelete que caiu oferece Reconectar agora");
    confere((await bpmsNaTela(ev)).split(",").length >= 2, "as outras continuam medindo enquanto uma reconecta");
    await foto("bracelete-caiu");
    const pedidos = await ev(`window.__bt.pedidos`);
    await ev(`window.__bt.fora.B = false`);
    await clicarTexto("Reconectar agora", { seletor: "button" });
    await dormir(2500);
    const depois = await bpmsNaTela(ev);
    confere(depois.split(",").length === 3 && depois.split(",").includes("135"), `a bracelete voltou sem abrir a lista (${depois})`);
    confere((await ev(`window.__bt.pedidos`)) === pedidos, "a reconexão não pediu o Bluetooth de novo");
    void antes;
  });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Personal: aula ao vivo com duas braceletes");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/cardio&tema=escuro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    await esperarTexto("Abrir sala da aula", 12000);
    await ev(FALSO);
    await clicarTexto("Abrir sala da aula", { seletor: "button" });
    await esperarTexto("Finalizar e salvar a aula completa", 8000);
    await clicarTexto("Iniciar aula agora");
    await dormir(500);
    await ev(`window.__bt.fila = [window.__bt.novo('P','Pulseira P',128), window.__bt.novo('Q','Pulseira Q',142)]`);
    for (const nome of ["Visitante um", "Visitante dois"]) {
      await clicarTexto("Incluir alunos", { seletor: "button" });
      await dormir(400);
      await clicarTexto("Só desta aula", { seletor: "button" });
      await dormir(300);
      await ev(`(() => { const i = document.querySelector('input[aria-label="Nome"]'); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(i, ${JSON.stringify(nome)}); i.dispatchEvent(new Event('input', { bubbles: true })); const d = document.querySelector('input[aria-label="Idade do participante"]'); set.call(d, '35'); d.dispatchEvent(new Event('input', { bubbles: true })); })()`);
      await dormir(300);
      await ev(`[...document.querySelectorAll('button')].filter((x) => x.innerText.trim().toLowerCase() === 'incluir').pop().click()`);
      await dormir(600);
      await clicarTexto("Conectar", { seletor: "button" });
      await dormir(2500);
    }
    const lista = await ev(`[...document.querySelectorAll('[role=list] , .space-y-2\\\\.5')].map((e) => e.innerText).join('|')`);
    confere((await temTexto("Visitante um")) && (await temTexto("Visitante dois")), "as duas braceletes aparecem na aula");
    confere((await ev(`document.body.innerText.includes('128') && document.body.innerText.includes('142')`)), "as duas medem ao mesmo tempo (128 e 142)");
    await foto("aula-duas-bracelete");
    await ev(`window.__bt.fora.P = true; window.__bt.aparelhos.P.gatt.disconnect()`);
    await dormir(1500);
    confere(await temTexto("Reconectar agora"), "na aula, quem caiu tem Reconectar agora");
    confere(await temTexto("142"), "a outra bracelete segue medindo");
    await ev(`window.__bt.fora.P = false`);
    await clicarTexto("Reconectar agora", { seletor: "button" });
    await dormir(2500);
    confere((await ev(`document.body.innerText.includes('128')`)) && !(await temTexto("Reconectar agora")), "a bracelete voltou na aula");
    void lista;
  });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Personal: bracelete conectado na sala de preparação NÃO conta tempo até o comando de iniciar");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/cardio&tema=escuro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    await esperarTexto("Abrir sala da aula", 12000);
    await ev(FALSO);
    await clicarTexto("Abrir sala da aula", { seletor: "button" });
    await esperarTexto("Iniciar aula agora", 8000);
    await ev(`window.__bt.fila = [window.__bt.novo('P','Pulseira P',131)]`);
    await clicarTexto("Incluir alunos", { seletor: "button" });
    await dormir(400);
    await clicarTexto("Só desta aula", { seletor: "button" });
    await dormir(300);
    await ev(`(() => { const i = document.querySelector('input[aria-label="Nome"]'); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(i, 'Visitante preparo'); i.dispatchEvent(new Event('input', { bubbles: true })); const d = document.querySelector('input[aria-label="Idade do participante"]'); set.call(d, '35'); d.dispatchEvent(new Event('input', { bubbles: true })); })()`);
    await dormir(300);
    await ev(`[...document.querySelectorAll('button')].filter((x) => x.innerText.trim().toLowerCase() === 'incluir').pop().click()`);
    await dormir(600);
    await clicarTexto("Conectar", { seletor: "button" });
    await dormir(3800);
    const tempo = () => ev(`(() => { const m = document.body.innerText.match(/Visitante preparo[\\s\\S]{0,700}?(\\d\\d:\\d\\d)/); return m ? m[1] : null; })()`);
    confere(await ev(`document.body.innerText.includes('131')`), "na preparação o batimento aparece (131)");
    confere((await tempo()) === "00:00", `na preparação o tempo do bracelete NÃO corre (${await tempo()})`);
    await foto("bracelete-preparacao");
    await clicarTexto("Iniciar aula agora");
    await dormir(4200);
    const depois = await tempo();
    confere(depois && depois !== "00:00", `depois do comando o tempo corre (${depois})`);
  });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo");
process.exit(falhas ? 1 : 0);
