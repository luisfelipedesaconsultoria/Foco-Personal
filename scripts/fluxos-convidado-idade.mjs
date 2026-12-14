// Participante "só desta aula" (sem cadastro): a idade é obrigatória, mostra a FC máxima calculada e é ela que decide as zonas.
// O mesmo formulário vale na aula ao vivo (Incluir alunos) e no cardio individual (Adicionar outro aluno).
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-convidado-idade.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);
const digitar = (rotulo, valor) => `(() => { const i = document.querySelector('input[aria-label="${rotulo}"]'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(i, ${JSON.stringify(valor)}); i.dispatchEvent(new Event("input", { bubbles: true })); })()`;
const botaoDesligado = (rotulo) => `[...document.querySelectorAll('button')].filter((b) => b.innerText.trim().toLowerCase() === ${JSON.stringify(rotulo)}).pop()?.disabled`;

const BLE_FALSO = `(() => {
  const ouvintes = [];
  const caracteristica = { startNotifications: async () => {}, addEventListener: (t, f) => ouvintes.push(f), removeEventListener() {} };
  const servidor = { getPrimaryService: async (s) => { if (s === 'heart_rate' || String(s).includes('180d')) return { getCharacteristic: async () => caracteristica }; throw new Error('sem bateria'); } };
  const aparelho = { id: 'falso-1', name: 'Bracelete falso', gatt: { connected: false, connect: async () => { aparelho.gatt.connected = true; return servidor; }, disconnect() { aparelho.gatt.connected = false; } }, addEventListener() {}, removeEventListener() {} };
  Object.defineProperty(navigator, 'bluetooth', { configurable: true, value: { requestDevice: async () => aparelho } });
  setInterval(() => ouvintes.forEach((f) => f({ target: { value: new DataView(new Uint8Array([0, 150]).buffer) } })), 500);
  return 'ok';
})()`;

console.log("Aula ao vivo: incluir um participante sem cadastro, com a idade");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/cardio&tema=escuro`, async ({ ev, clicarTexto, esperarTexto, foto }) => {
    await ev(BLE_FALSO);
    await esperarTexto("Abrir sala da aula", 12000);
    await clicarTexto("Abrir sala da aula");
    await esperarTexto("Iniciar aula agora", 8000);
    await clicarTexto("Iniciar aula agora");
    await dormir(2000);
    await ev(`document.querySelector('[data-testid="incluir-alunos"]').click()`);
    await dormir(500);
    await clicarTexto("Só desta aula");
    await dormir(300);
    confere(await ev(`!!document.querySelector('[data-testid="avulso-idade"]')`), "o formulário pede a idade");
    await ev(digitar("Nome", "Visitante Teste"));
    await dormir(200);
    confere((await ev(botaoDesligado("incluir"))) === true, "sem a idade, o botão Incluir fica desligado");
    await ev(digitar("Idade do participante", "40"));
    await dormir(300);
    const txt = await ev(`document.querySelector('[data-testid="avulso-fcmax"]').innerText`);
    confere(/180/.test(txt), `mostra a FC máxima calculada pela idade: 208 - 0,7 x 40 = 180 (${txt.replace(/\s+/g, " ")})`);
    await ev(digitar("FC máxima medida em bpm", "175"));
    await dormir(200);
    confere(/175/.test(await ev(`document.querySelector('[data-testid="avulso-fcmax"]').innerText`)), "a FC máxima medida, quando digitada, vale no lugar da calculada");
    await ev(digitar("FC máxima medida em bpm", ""));
    await dormir(200);
    await ev(digitar("Idade do participante", "5"));
    await dormir(200);
    confere((await ev(botaoDesligado("incluir"))) === true, "idade fora de 10 a 100 não deixa incluir");
    await ev(digitar("Idade do participante", "40"));
    await dormir(200);
    confere((await ev(botaoDesligado("incluir"))) === false, "com nome e idade válidos, libera");
    if (process.argv[2]) await foto("convidado-formulario");
    await ev(`[...document.querySelectorAll('button')].filter((b) => b.innerText.trim().toLowerCase() === 'incluir').pop().click()`);
    await dormir(700);
    await clicarTexto("Conectar");
    await dormir(4000);
    // 150 bpm com FC máxima 180 = 83% da máxima: zona 4. Com a idade padrão antiga (30 anos, 187) seria 80%, na fronteira.
    const cartao = await ev(`[...document.querySelectorAll('[data-testid="card-aluno"]')].map((c) => c.innerText).find((x) => x.includes('Visitante Teste')) || ''`);
    confere(/83\s*%/.test(cartao.replace(/\s+/g, " ")), `o cartão usa a FC máxima dele: 150 bpm = 83% (${cartao.replace(/\s+/g, " ").slice(0, 90)})`);
    confere(/Z4|Intensa/.test(cartao), "e cai na zona 4 (Intensa)");
  });
  confere(erros.filter(ruido).length === 0, `sem erros de console${erros.filter(ruido).length ? ": " + erros.filter(ruido)[0] : ""}`);
}

console.log("Cardio individual: o mesmo formulário");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/atendimento/demo-1?aba=cardio")}&tema=escuro`, async ({ ev, clicarTexto, esperarTexto }) => {
    await ev(BLE_FALSO);
    await dormir(1200);
    await esperarTexto("Adicionar outro aluno com bracelete", 12000);
    await clicarTexto("Adicionar outro aluno com bracelete");
    await dormir(400);
    await clicarTexto("Só desta aula");
    await dormir(300);
    confere(await ev(`!!document.querySelector('[data-testid="avulso-idade"]')`), "também pede a idade");
    await ev(digitar("Nome", "Visitante Individual"));
    await ev(digitar("Idade do participante", "28"));
    await dormir(300);
    confere(/188/.test(await ev(`document.querySelector('[data-testid="avulso-fcmax"]').innerText`)), "e calcula a FC máxima (208 - 0,7 x 28 = 188)");
    confere((await ev(botaoDesligado("adicionar"))) === false, "libera o Adicionar");
  });
  confere(erros.filter(ruido).length === 0, `sem erros de console${erros.filter(ruido).length ? ": " + erros.filter(ruido)[0] : ""}`);
}

console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo");
process.exit(falhas ? 1 : 0);
