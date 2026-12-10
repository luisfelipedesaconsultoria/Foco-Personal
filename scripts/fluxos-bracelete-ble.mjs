// Bracelete de verdade (hook real, com um Bluetooth falso no navegador): conectar ANTES de começar no cardio individual
// do atendimento e incluir alunos com bracelete na aula. O modo demonstração não passa por aqui; este passa.
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-bracelete-ble.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);

// Um bracelete falso: aceita a conexão e manda 120 bpm a cada meio segundo.
const BLE_FALSO = `(() => {
  const ouvintes = [];
  const caracteristica = { startNotifications: async () => {}, addEventListener: (t, f) => ouvintes.push(f), removeEventListener() {} };
  const servidor = { getPrimaryService: async (s) => { if (s === 'heart_rate' || String(s).includes('180d')) return { getCharacteristic: async () => caracteristica }; throw new Error('sem bateria'); } };
  const aparelho = { id: 'falso-1', name: 'Bracelete falso', gatt: { connected: false, connect: async () => { aparelho.gatt.connected = true; return servidor; }, disconnect() { aparelho.gatt.connected = false; } }, addEventListener() {}, removeEventListener() {} };
  Object.defineProperty(navigator, 'bluetooth', { configurable: true, value: { requestDevice: async () => aparelho } });
  setInterval(() => ouvintes.forEach((f) => f({ target: { value: new DataView(new Uint8Array([0, 120]).buffer) } })), 500);
  return 'ok';
})()`;

console.log("Atendimento: cardio individual, conectar antes de começar");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/atendimento/demo-1?aba=cardio&tema=escuro`, async ({ ev, esperarTexto, temTexto, foto }) => {
    await ev(BLE_FALSO);
    await dormir(1200); // a tela relê o suporte a Bluetooth a cada atualização
    confere(await esperarTexto("Ligue o bracelete e toque em Conectar", 8000), "o aluno aparece pronto para conectar");
    await ev(`document.querySelector('[data-testid="conectar-slot"]').click()`);
    await dormir(2500);
    confere(await ev(`!!document.querySelector('[data-testid="slot-preparacao"]')`), "conectou em preparação (mostra o batimento)");
    confere(await temTexto("120 bpm"), "lendo o batimento do bracelete");
    await dormir(2500);
    confere(!(await ev(`!!document.querySelector('button[aria-label^="Finalizar"]')`)) || (await temTexto("Começar")), "ainda não está medindo: espera o Começar");
    await foto("ble-preparacao");
    await ev(`document.querySelector('[data-testid="comecar-slot"]').click()`);
    await dormir(3500);
    confere(!(await ev(`!!document.querySelector('[data-testid="slot-preparacao"]')`)), "depois do Começar sai da preparação");
    confere(await temTexto("Finalizar e salvar"), "passa a medir, com o botão de finalizar e salvar");
    await foto("ble-medindo");
  });
  if (erros.some(ruido)) console.log(erros.filter(ruido).slice(0, 4));
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Aula: incluir aluno com bracelete neste celular");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/cardio&tema=escuro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    await ev(BLE_FALSO);
    await esperarTexto("Vamos montar a sala?", 12000);
    await clicarTexto("Abrir sala da aula");
    await esperarTexto("SALA DE PREPARAÇÃO", 6000);
    await ev(`document.querySelector('[data-testid="incluir-alunos-preparacao"]').click()`);
    await dormir(700);
    confere(await ev(`!!document.querySelector('[data-testid="modo-aqui"]')`), "com Bluetooth há a opção No meu celular");
    await ev(`document.querySelector('[data-testid="modo-aqui"]').click()`);
    await ev(`[...document.querySelectorAll('[data-testid="lista-incluir"] button')].find((b) => /Rebeca/.test(b.innerText)).click()`);
    await dormir(300);
    await ev(`document.querySelector('[data-testid="confirmar-incluir"]').click()`);
    await dormir(900);
    confere(await temTexto("Braceletes para conectar") && (await temTexto("Rebeca Vaz")), "o aluno entra na lista de braceletes para conectar");
    await clicarTexto("Conectar", { ultimo: true });
    await dormir(2500);
    confere(await temTexto("120"), "o bracelete conecta e o batimento aparece na sala de preparação");
    await foto("ble-aula");
  });
  if (erros.some(ruido)) console.log(erros.filter(ruido).slice(0, 4));
  confere(!erros.some(ruido), "sem erros de console");
}

console.log(falhas ? `\n${falhas} verificações falharam` : "\ntudo certo");
process.exit(falhas ? 1 : 0);
