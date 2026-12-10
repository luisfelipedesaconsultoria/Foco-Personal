// Tira fotos dos popups de formulário para conferir o visual (celular, modo demonstração).
//   node scripts/capturas-popups.mjs <pasta-das-fotos>
import { sessao, dormir } from "./edge.mjs";
const base = "http://localhost:5199/";
const alvos = [
  ["/treinador/financeiro", 'button[aria-label="Nova cobrança"]', "popup-cobranca", "Financeiro"],
  ["/treinador/agenda", null, "popup-agenda", "Marcar atendimento"],
  ["/treinador/recados", 'button[aria-label="Novo recado em vídeo"]', "popup-recado", "Recados"],
  ["/treinador/avaliacoes", 'button[aria-label="Novo modelo de avaliação"]', "popup-modelo", "Modelos"],
];
for (const [rota, seletor, nome, espera] of alvos) {
  await sessao(`${base}?demo=treinador&ir=${rota}&tema=claro`, async ({ ev, esperarTexto, clicarTexto, foto }) => {
    await esperarTexto(espera, 12000).catch(() => {});
    await dormir(800);
    if (seletor) await ev(`document.querySelector('${seletor}')?.click()`);
    else await clicarTexto(espera);
    await dormir(1200);
    await foto(nome);
  });
}
