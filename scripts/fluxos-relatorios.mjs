// Relatórios com dados reais: o semanal (treinos, volume, cargas) e o de avaliações (medidas, o que mudou, comentário do personal).
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-relatorios.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);

console.log("Aluno: relatório semanal");
{
  const { erros } = await sessao(`${base}?demo=aluno&ir=${encodeURIComponent("/aluno/avaliacao?aba=relatorios")}&tema=escuro`, async ({ ev, esperarTexto, temTexto, foto }) => {
    confere(await esperarTexto("dias de treino na meta", 12000), "o semanal mostra os dias de treino na meta");
    confere(await temTexto("volume levantado"), "mostra o volume levantado");
    confere(await temTexto("Compartilhar minha semana"), "tem o card para compartilhar a semana");
    await foto("relatorio-semanal-aluno");
    await ev(`[...document.querySelectorAll('[data-testid="relatorios-aluno"] [role=tab]')].find((b) => b.textContent.trim() === 'Avaliações').click()`);
    await dormir(600);
    confere(await temTexto("Última avaliação"), "a aba de avaliações traz a leitura da última avaliação");
    confere(await temTexto("Cintura") || (await temTexto("Peso")), "mostra as medidas coletadas");
    confere(await temTexto("Compartilhar o resumo"), "tem o card do resumo das avaliações");
    await foto("relatorio-avaliacoes-aluno");
  });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Personal: relatório do aluno (impressão)");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/alunos/demo-1/relatorio")}&tema=claro`, async ({ esperarTexto, temTexto, foto }) => {
    confere(await esperarTexto("Relatório semanal", 12000), "traz a parte semanal");
    confere(await temTexto("Relatório de avaliações"), "traz a parte de avaliações");
    confere(await temTexto("Histórico por período"), "mantém o histórico por período");
    await foto("relatorio-treinador");
  });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Personal: publicar relatório");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/publicar-relatorio")}&tema=escuro`, async ({ ev, esperarTexto, temTexto }) => {
    confere(await esperarTexto("Qual relatório", 12000), "pergunta qual relatório enviar");
    confere(await temTexto("Seu relatório da semana está pronto"), "semanal é o padrão");
    await ev(`document.querySelector('[data-testid="publicar-avaliacoes"]').click()`);
    await dormir(400);
    confere(await temTexto("Seu relatório de avaliações está pronto"), "troca para o de avaliações");
  });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo");
process.exit(falhas ? 1 : 0);
