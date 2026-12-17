// Atenção em ciclo fechado (modo demonstração): quem o personal chama espera a resposta em "Já chamados", quem voltou depois
// do contato aparece em "Voltaram depois do seu contato", e o prazo de espera é escolha do personal.
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-retorno.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);
const texto = (ev, testid) => ev(`document.querySelector('[data-testid="${testid}"]')?.innerText || ''`);
const ligado = (ev, rotulo) => ev(`[...document.querySelectorAll('button[aria-pressed]')].find((x) => x.innerText.trim() === '${rotulo}')?.getAttribute('aria-pressed') === 'true'`);
const clicar = (ev, rotulo) => ev(`(() => { const b = [...document.querySelectorAll('button[aria-pressed]')].find((x) => x.innerText.trim() === '${rotulo}'); if (!b) return false; b.click(); return true; })()`);

console.log("Personal (390×844): chamar o aluno o move para Já chamados; quem voltou aparece à parte");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/atencao")}&tema=escuro`, async ({ ev, esperarTexto, foto }) => {
    await esperarTexto("Alunos para chamar", 12000);
    await dormir(500);
    const lista = () => ev(`document.querySelector('[aria-label="Alunos para chamar"]')?.innerText || ''`);
    confere(/Paulo Rocha/.test(await lista()), "Paulo Rocha está na lista de quem precisa de você");
    confere(/Voltaram depois do seu contato/.test(await ev(`document.body.innerText`)), "a seção de quem voltou aparece");
    confere(/Rebeca Vaz/.test(await texto(ev, "atencao-retornos")) && /voltou ontem/.test(await texto(ev, "atencao-retornos")), "mostra a Rebeca: chamada há 3 dias, voltou ontem");
    confere(!(await ev(`!!document.querySelector('[data-testid="atencao-chamados"]')`)), "ainda não há ninguém em Já chamados");
    await foto("retorno-antes");
    // Enviar aviso (o link do WhatsApp não abre outra aba no teste).
    await ev(`(() => { const a = document.querySelector('a[aria-label="Enviar aviso para Paulo Rocha"]'); a.addEventListener('click', (e) => e.preventDefault()); a.click(); })()`);
    await dormir(900);
    confere(!/Paulo Rocha/.test(await lista()), "depois do aviso, Paulo sai da lista de quem precisa de você");
    confere(await ev(`!!document.querySelector('[data-testid="atencao-chamados"]')`), "e entra em Já chamados");
    await ev(`document.querySelector('[data-testid="atencao-chamados"] > button').click()`);
    await dormir(400);
    const chamados = await texto(ev, "atencao-chamados");
    confere(/Paulo Rocha/.test(chamados) && /Chamado hoje/.test(chamados), "Já chamados mostra Paulo: chamado hoje");
    confere(/Treinou 2 dias nas últimas 2 semanas, contra 6 nas 2 anteriores/.test(chamados), "com o motivo original");
    await foto("retorno-depois");
  }, { altura: 844 });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Personal (390×844): o prazo de espera é escolha do personal");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/combinados")}&tema=claro`, async ({ ev, esperarTexto, temTexto }) => {
    await esperarTexto("Treino, aula e eventos", 12000);
    await ev(`document.querySelector('[data-testid="combinados-atencao"] button')?.click()`);
    await dormir(500);
    confere(await temTexto("Depois de chamar o aluno, esperar a resposta por"), "a regra aparece em Quem aparece em Atenção");
    confere(await ligado(ev, "3 dias"), "o padrão é 3 dias");
    confere(await clicar(ev, "Não separar"), "o personal pode desligar a separação");
    await dormir(600);
    confere(await ligado(ev, "Não separar") && !(await ligado(ev, "3 dias")), "a escolha fica marcada");
  }, { altura: 844 });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo");
process.exit(falhas ? 1 : 0);
