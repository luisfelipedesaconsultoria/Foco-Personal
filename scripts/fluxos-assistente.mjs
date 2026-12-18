// Ações de um toque do diagnóstico para o personal (modo demonstração): Adaptar aos cuidados (trocas sugeridas, uma a uma ou todas),
// triagem de saúde (PAR-Q em alerta) com Pedir a liberação médica e o "porquê" do treino já escrito com as respostas do aluno.
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-assistente.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);
const clicar = (testid) => `document.querySelector('[data-testid="${testid}"]').click()`;
const texto = (testid) => `(document.querySelector('[data-testid="${testid}"]') || {}).innerText || ''`;
const pequenos = (raiz) => `JSON.stringify([...document.querySelectorAll('${raiz} button, ${raiz} a, ${raiz} [role=button]')].filter((b) => { const r = b.getBoundingClientRect(); return r.width > 0 && (r.height < 43.5 || r.width < 43.5); }).map((b) => (b.innerText || b.getAttribute('aria-label') || '').trim().slice(0, 30) + ' ' + Math.round(b.getBoundingClientRect().width) + 'x' + Math.round(b.getBoundingClientRect().height)))`;

for (const tema of ["escuro", "claro"]) {
  console.log(`Personal: adaptar aos cuidados, triagem e porquê pronto (${tema}, 390×844)`);
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/alunos/demo-1/gerar-plano?auto=1")}&tema=${tema}`, async ({ ev, esperarTexto, temTexto, foto }) => {
    confere(await esperarTexto("Adaptar aos cuidados", 15000), "a montagem mostra Adaptar aos cuidados");
    await dormir(1200);
    const resumo = await ev(texto("adaptar-resumo"));
    confere(/\d+ exerc[ií]cios? para trocar/.test(resumo), `o resumo conta o que precisa trocar (“${resumo}”)`);
    confere(await ev(`document.querySelectorAll('[data-testid="troca"]').length`) >= 1, "cada troca vem em uma linha com o motivo");
    confere(await temTexto("cuidado registrado"), "o motivo diz por que o exercício não combina");
    confere(await ev(`document.querySelector('[data-testid="triagem"]')?.dataset.nivel`) === "vermelho" && await temTexto("Pedir a liberação médica ao aluno"), "o PAR-Q com alerta deixa a triagem vermelha, com o botão de pedir o aval");
    confere(/Montei \d treinos por semana/.test(await ev(`document.querySelector('#rec-porque')?.value || ''`)), "o porquê do treino já vem escrito com as respostas");
    const antes = await ev(`document.querySelectorAll('[data-testid="troca"] button[aria-pressed="false"]').length`);
    await ev(`document.querySelector('[data-testid="troca"] button[aria-pressed]').click()`);
    await dormir(300);
    confere(await ev(`document.querySelectorAll('[data-testid="troca"] button[aria-pressed="true"]').length`) === 1 && /trocado/.test(await ev(texto("adaptar-resumo"))), "tocar em Trocar aplica uma troca");
    await ev(`document.querySelector('[data-testid="troca"] button[aria-pressed="true"]').click()`);
    await dormir(300);
    confere(await ev(`document.querySelectorAll('[data-testid="troca"] button[aria-pressed="true"]').length`) === 0, "e tocar de novo desfaz");
    if (antes > 1) {
      await ev(clicar("aplicar-trocas"));
      await dormir(300);
      confere(await ev(`document.querySelectorAll('[data-testid="troca"] button[aria-pressed="false"]').length`) === 0, "Trocar de uma vez aplica todas");
      confere(!(await ev(`!!document.querySelector('[data-testid="aplicar-trocas"]')`)), "e o botão some quando não sobra nenhuma");
    }
    await ev(clicar("pedir-liberacao"));
    await dormir(700);
    confere(await temTexto("Pedido enviado"), "Pedir a liberação médica avisa o aluno");
    await ev(`document.querySelector('[data-testid="adaptar-treino"]').scrollIntoView({ block: "center" })`);
    await dormir(300);
    confere(JSON.parse(await ev(pequenos('[data-testid="adaptar-treino"]'))).length === 0, "os botões da adaptação têm 44px");
    confere(!(await ev(`document.documentElement.scrollWidth > innerWidth + 1`)), "sem rolagem lateral");
    await foto(`assistente-adaptar-${tema}`);
  }, { altura: 844 });
  confere(!erros.some(ruido), `(${tema}) sem erros de console`);
}

console.log("Personal: aviso de perfil atualizado leva à periodização do aluno");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/alunos/demo-1/gerar-plano?editar=1")}&tema=escuro`, async ({ ev, esperarTexto, temTexto }) => {
    confere(await esperarTexto("Adaptar aos cuidados", 15000), "o destino do aviso abre a periodização já com Adaptar aos cuidados");
    confere(await ev(`!!document.querySelector('[data-testid="diagnostico-do-aluno"]')`), "e com o diagnóstico do aluno à mão");
  }, { altura: 844 });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log(falhas ? `\n${falhas} verificação(ões) falharam.` : "\nTudo certo.");
process.exit(falhas ? 1 : 0);
