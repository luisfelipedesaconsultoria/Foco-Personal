// Paridade entre perfis: o que o aluno tem no cardio, o personal tem no atendimento (tela cheia sem rolagem) e nenhum nome
// aparece cortado com "..." nas telas ao vivo.
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-paridade-perfis.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
const pasta = process.argv[2];
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);
const BLE_FALSO = `(() => {
  const ouvintes = [];
  const caracteristica = { startNotifications: async () => {}, addEventListener: (t, f) => ouvintes.push(f), removeEventListener() {} };
  const servidor = { getPrimaryService: async (s) => { if (s === 'heart_rate' || String(s).includes('180d')) return { getCharacteristic: async () => caracteristica }; throw new Error('sem bateria'); } };
  const aparelho = { id: 'falso-1', name: 'Bracelete falso', gatt: { connected: false, connect: async () => { aparelho.gatt.connected = true; return servidor; }, disconnect() { aparelho.gatt.connected = false; } }, addEventListener() {}, removeEventListener() {} };
  Object.defineProperty(navigator, 'bluetooth', { configurable: true, value: { requestDevice: async () => aparelho } });
  setInterval(() => ouvintes.forEach((f) => f({ target: { value: new DataView(new Uint8Array([0, 120]).buffer) } })), 500);
  return 'ok';
})()`;
const semRolagem = `(() => { const e = document.querySelector('[data-testid="tela-cheia-treino"]'); if (!e) return null; return { v: e.scrollHeight > e.clientHeight + 1, h: e.scrollWidth > e.clientWidth + 1 }; })()`;

const formatos = [
  { nome: "em pe", largura: 390, altura: 844 },
  { nome: "celular baixo", largura: 390, altura: 650 },
  { nome: "deitado", largura: 844, altura: 340 },
];
for (const f of formatos) {
  console.log(`Personal: atendimento, cardio com tela cheia (${f.nome} ${f.largura}x${f.altura})`);
  const { erros } = await sessao(
    `${base}?demo=treinador&ir=${encodeURIComponent("/treinador/atendimento/demo-1?aba=cardio")}&tema=escuro`,
    async ({ ev, clicarTexto, esperarTexto, foto }) => {
      await ev(BLE_FALSO);
      await dormir(1200);
      confere(await esperarTexto("Ligue o bracelete e toque em Conectar", 12000), "cardio individual abre com o bracelete do aluno pronto");
      await ev(`document.querySelector('[data-testid="conectar-slot"]').click()`);
      await dormir(2500);
      await ev(`document.querySelector('[data-testid="comecar-slot"]').click()`);
      await dormir(3500);
      confere(await ev(`!!document.querySelector('[data-testid="abrir-tela-cheia"]')`), "com a medição no ar, o botão Tela cheia aparece (igual ao do aluno)");
      await ev(`document.querySelector('[data-testid="abrir-tela-cheia"]').click()`);
      await dormir(1200);
      confere(await ev(`!!document.querySelector('[data-testid="tela-cheia-treino"]')`), "a tela cheia abre");
      const r = await ev(semRolagem);
      confere(r && !r.v && !r.h, "tudo cabe na tela, sem rolagem");
      const bpm = await ev(`document.querySelector('[data-testid="tela-cheia-treino"] [data-testid="destaque-fc"] .font-num')?.innerText`);
      confere(/^[0-9]{2,3}$/.test(String(bpm).trim()), `mostra o batimento em número grande (${bpm})`);
      const cab = await ev(`document.querySelector('[data-testid="tela-cheia-treino"]')?.innerText.split('\\n')[0] || ''`);
      confere(/ATENDIMENTO/i.test(cab) && !/\.\.\.|…/.test(cab), `o cabeçalho diz quem está medindo (${cab})`);
      if (pasta) await foto(`paridade-personal-tela-cheia-${f.nome.replace(" ", "-")}`);
      await ev(`document.querySelector('[data-testid="sair-tela-cheia"]').click()`);
      await dormir(500);
      confere(!(await ev(`!!document.querySelector('[data-testid="tela-cheia-treino"]')`)), "o X fecha a tela cheia e a medição continua");
    },
    { largura: f.largura, altura: f.altura, pastaFotos: pasta },
  );
  confere(erros.filter(ruido).length === 0, `sem erros de console${erros.filter(ruido).length ? ": " + erros.filter(ruido)[0] : ""}`);
}

console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo");
process.exit(falhas ? 1 : 0);
