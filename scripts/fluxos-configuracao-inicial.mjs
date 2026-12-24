// Aluno nasce pronto e personal sai do onboarding configurado (A5, modo demonstração):
// alunos sem mensalidade na Atenção (um toque abre a cobrança), sugestões (avisos do aparelho e três ajustes recomendados) e a oferta de faltas e reposição no cadastro.
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-configuracao-inicial.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);
const existe = (id) => `!!document.querySelector('[data-testid="${id}"]')`;

for (const tema of ["escuro", "claro"]) {
  console.log(`Atenção: configuração que falta (${tema}, 390×844)`);
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/atencao&tema=${tema}`, async ({ ev, esperarTexto, temTexto, foto }) => {
    confere(await esperarTexto("sem mensalidade definida", 12000), "a Atenção lista os alunos sem mensalidade");
    const n = await ev(`document.querySelectorAll('[data-testid="sem-mensalidade"] [role=listitem]').length`);
    confere(n === 2, `uma linha por aluno (${n})`);
    const alturas = JSON.parse(await ev(`JSON.stringify([...document.querySelectorAll('[data-testid="sem-mensalidade"] button')].map((b) => Math.round(b.getBoundingClientRect().height)))`));
    confere(alturas.every((h) => h >= 44), `alvos de toque ≥ 44 px (${alturas.join(", ")})`);
    confere(await ev(`document.documentElement.scrollWidth <= innerWidth`), "sem rolagem lateral");
    await ev(`document.querySelector('[data-testid="atencao-sugestoes"]')?.scrollIntoView()`);
    await dormir(400);
    confere(await ev(existe("ativar-avisos-personal")), "sugere ativar os avisos neste aparelho");
    confere(await ev(existe("recomendadas")), "sugere os ajustes recomendados");
    await foto(`configuracao-atencao-${tema}`);
    if (tema === "escuro") {
      await ev(`document.querySelector('[data-testid="recomendadas"]').click()`);
      await dormir(500);
      const ligados = await ev(`[...document.querySelectorAll('[data-testid="recomendadas-lista"] [role=switch]')].map((s) => s.getAttribute('aria-checked')).join(',')`);
      confere(/^true(,true)*$/.test(ligados) && ligados.length >= 4, `os ajustes já vêm marcados para confirmar (${ligados})`);
      await foto("configuracao-recomendadas");
      await ev(`document.querySelector('[data-testid="recomendadas-confirmar"]').click()`);
      await dormir(800);
      confere(!(await ev(existe("recomendadas"))), "confirmar liga e a sugestão some");
      await ev(`document.querySelector('[data-testid="recusar-avisos"]').click()`);
      await dormir(400);
      confere(!(await ev(existe("ativar-avisos-personal"))), "Agora não recusa de propósito e a sugestão some");
      await ev(`document.querySelector('[data-testid="sem-mensalidade"] button').click()`);
      await dormir(1200);
      confere(/\/treinador\/alunos\/demo-/.test(await ev(`location.pathname`)) && /aba=cobranca/.test(await ev(`location.search`)), "um toque abre a cobrança do aluno");
    }
  }, { altura: 844 });
  confere(!erros.some(ruido), `(${tema}) sem erros de console`);
}

console.log("Cadastro de aluno presencial: oferta de faltas e reposição");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/alunos/novo&tema=escuro`, async ({ ev, esperarTexto, temTexto, foto }) => {
    await esperarTexto("Cadastrar aluno", 12000);
    // O treinador de demonstração já usa faltas e reposição: para ver a oferta, desliga a regra neste perfil.
    await ev(`(async () => { const urls = [...new Set(["/src/lib/demoData.js", ...performance.getEntriesByType("resource").map((r) => r.name).filter((n) => /demoData\\.js/.test(n))])]; for (const u of urls) { const d = await import(u); if (d.demoTreinador.regras?.falta) d.demoTreinador.regras.falta.ativo = false; } })()`);
    await ev(`document.querySelector('[data-formato="presencial"]').click()`);
    await dormir(300);
    const set = (nome, v) => ev(`(() => { const i = document.querySelector('input[name="${nome}"]'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(i, ${JSON.stringify(v)}); i.dispatchEvent(new Event("input", { bubbles: true })); })()`);
    await set("nome", "Bruno Teixeira");
    await set("email", "bruno@exemplo.com");
    await ev(`document.querySelector('[data-testid="rotina-semanal"] button')?.click()`);
    await dormir(300);
    const hora = await ev(`!!document.querySelector('[data-testid="rotina-semanal"] input[type="time"]')`);
    if (hora) await ev(`document.querySelectorAll('[data-testid="rotina-semanal"] input[type="time"]').forEach((i) => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(i, "07:00"); i.dispatchEvent(new Event("input", { bubbles: true })); i.dispatchEvent(new Event("change", { bubbles: true })); })`);
    await ev(`document.querySelector('[data-testid="concluir-cadastro"]').click()`);
    await dormir(1200);
    confere(await ev(existe("aluno-cadastrado")), "cadastra o aluno presencial");
    confere(await ev(existe("proximo-passo")), "mostra o próximo passo");
    confere(await ev(existe("oferta-falta")), "oferece ligar faltas e reposição");
    await foto("cadastro-oferta-falta");
    await ev(`document.querySelector('[data-testid="oferta-falta-ligar"]').click()`);
    await dormir(600);
    confere(await temTexto("Ligado."), "ligar confirma na própria tela");
  });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo");
process.exit(falhas ? 1 : 0);
