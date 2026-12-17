// Travas do aumento de carga (modo demonstração): o personal escolhe quantos treinos o exercício precisa ter e o teto do salto,
// e os Ajustes da semana mostram só carga, dor e ritmo (o fim do ciclo é o sinal "Ciclo terminou" da lista Atenção).
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-carga.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);
const ligado = (ev, rotulo) => ev(`[...document.querySelectorAll('button[aria-pressed]')].find((x) => x.innerText.trim() === '${rotulo}')?.getAttribute('aria-pressed') === 'true'`);
const clicar = (ev, rotulo) => ev(`(() => { const b = [...document.querySelectorAll('button[aria-pressed]')].find((x) => x.innerText.trim() === '${rotulo}'); if (!b) return false; b.click(); return true; })()`);

console.log("Personal (390×844): travas do aumento de carga em Regras e combinados");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/combinados")}&tema=escuro`, async ({ ev, esperarTexto, temTexto, foto }) => {
    await esperarTexto("Treino, aula e eventos", 12000);
    await ev(`document.querySelector('[data-testid="combinados-treino"] button')?.click()`);
    await dormir(500);
    confere(await temTexto("Aumento de carga"), "a seção Aumento de carga aparece em Treino, aula e eventos");
    confere(await ligado(ev, "1 treino"), "o padrão é como sempre foi: 1 treino");
    confere(await ligado(ev, "Sem teto"), "e sem teto de salto");
    await foto("carga-regras");
    confere(await clicar(ev, "2 treinos"), "escolhe 2 treinos");
    await dormir(600);
    confere(await ligado(ev, "2 treinos") && !(await ligado(ev, "1 treino")), "a escolha fica marcada");
    confere(await clicar(ev, "10%"), "escolhe o teto de 10%");
    await dormir(600);
    confere(await ligado(ev, "10%") && !(await ligado(ev, "Sem teto")), "o teto fica marcado");
  }, { altura: 844 });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Personal (390×844): Ajustes da semana só tem carga, dor e ritmo");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/ajustes")}&tema=claro`, async ({ ev, esperarTexto, temTexto }) => {
    await esperarTexto("Ajustes da semana", 12000);
    await dormir(500);
    confere(await temTexto("Subir carga"), "mostra os aumentos de carga");
    confere(await temTexto("Voltando de pausa"), "mostra o ritmo do aluno (volta de pausa)");
    confere(!(await temTexto("Ciclo terminou")), "o fim do ciclo não aparece aqui: é o sinal da lista Atenção");
    confere(!(await temTexto("Renovar periodização")), "e não há um segundo botão de renovar");
  }, { altura: 844 });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo");
process.exit(falhas ? 1 : 0);
