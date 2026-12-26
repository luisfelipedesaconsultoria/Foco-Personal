// Lote 2: pedido de remarcação (aluno sugere, personal aceita), resumo do atendimento, meta de peso com projeção e admin.
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-lote2.mjs [pasta-de-fotos]
import { sessao, dormir, trazerDecisao } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);
const existe = (id) => `!!document.querySelector('[data-testid="${id}"]')`;

console.log("Personal: pedidos de remarcação na fila");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador?fila=1")}&tema=escuro`, async ({ ev, esperarTexto, foto }) => {
    await esperarTexto("Fila de decisões", 12000);
    await dormir(1500);
    confere(await trazerDecisao(ev, "Rebeca Vaz", "Remarcação"), "o pedido de remarcação está na fila");
    await ev(`document.querySelector('[data-testid="decisao-secundario"]').click()`);
    await dormir(800);
    confere(await ev(existe("pedidos-remarcacao")), "o cartão de pedidos aparece");
    const n = await ev(`document.querySelectorAll('[data-testid="aceitar-sugestao"]').length`);
    confere(n === 2, `dois horários sugeridos viram dois botões (${n})`);
    const texto = await ev(`document.querySelector('[data-testid="pedido-remarcacao"]').innerText`);
    confere(/Rebeca Vaz/.test(texto) && /Outro horário/.test(texto), "mostra o aluno e a opção de outro horário");
    await foto("pedido-remarcacao");
    await ev(`document.querySelector('[data-testid="aceitar-sugestao"]').click()`);
    await dormir(1500);
    confere(!(await ev(existe("pedidos-remarcacao"))), "aceitar um horário resolve o pedido");
  });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Aluno: sugerir horários ao avisar que não vai");
{
  const { erros } = await sessao(`${base}?demo=aluno&ir=/aluno/agenda&tema=escuro`, async ({ ev, esperarTexto, foto }) => {
    await dormir(2500);
    // O atendimento do dia no demo já passou: cria um para o fim da noite (em todas as instâncias do módulo de dados).
    await ev(`(async () => {
      const urls = [...new Set(["/src/lib/demoData.js", ...performance.getEntriesByType("resource").map((r) => r.name).filter((n) => /demoData\\.js/.test(n))].map((u) => new URL(u, location.origin).href))];
      const p = (n) => String(n).padStart(2, "0");
      const t = new Date();
      for (const u of urls) {
        const d = await import(u);
        d.demoAgendaCriada.push({ id: "demo-noite", titulo: "Treino noturno", inicio: t.getFullYear() + "-" + p(t.getMonth() + 1) + "-" + p(t.getDate()) + "T23:50", alunoId: "demo-1", duracaoMin: 60, repete: "nenhuma", status: "agendado" });
      }
    })()`);
    await dormir(300);
    await ev(`[...document.querySelectorAll("nav a")].find((a) => a.innerText.trim() === "Treino")?.click()`);
    await dormir(600);
    await ev(`[...document.querySelectorAll("nav a")].find((a) => a.innerText.trim() === "Início")?.click()`);
    await dormir(600);
    await ev(`history.pushState({}, "", "/aluno/agenda"); window.dispatchEvent(new PopStateEvent("popstate"))`);
    await dormir(1500);
    await ev(`[...document.querySelectorAll("button")].find((x) => /Treino noturno/.test(x.innerText) && x.offsetParent)?.click()`);
    await dormir(700);
    const tem = await ev(existe("sugestoes-remarcacao"));
    confere(tem, "o seletor de horários sugeridos aparece num atendimento futuro");
    if (tem) {
      await ev(`document.querySelectorAll('[data-testid="sugestoes-remarcacao"] button')[0].click()`);
      await dormir(200);
      confere(/Pedir para remarcar/i.test(await ev(`document.body.innerText`)), "com horário escolhido, o botão vira Pedir para remarcar");
      await foto("aluno-sugere");
    }
  });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Personal: resumo ao fim do atendimento");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/atendimento/demo-1&tema=escuro`, async ({ ev, esperarTexto, foto }) => {
    await esperarTexto("Atendimento presencial", 12000);
    await dormir(800);
    confere(await ev(existe("encerrar-resumo")), "botão Encerrar e enviar resumo está na central");
    await ev(`document.querySelector('[data-testid="encerrar-resumo"]').click()`);
    await dormir(600);
    const t0 = await ev(`document.querySelector('[data-testid="resumo-texto"]')?.value || ""`);
    confere(/Resumo do seu atendimento/.test(t0), "texto já vem montado");
    await ev(`(() => { const i = document.querySelector('input[aria-label="Próximo dia"]'); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set; set.call(i, "2030-01-10"); i.dispatchEvent(new Event("input", { bubbles: true })); const h = document.querySelector('input[aria-label="Próxima hora"]'); set.call(h, "18:00"); h.dispatchEvent(new Event("input", { bubbles: true })); })()`);
    await dormir(300);
    const t1 = await ev(`document.querySelector('[data-testid="resumo-texto"]').value`);
    confere(/Próximo atendimento: .*18:00/.test(t1), "o próximo horário entra no texto");
    await foto("resumo");
    await ev(`document.querySelector('[data-testid="resumo-enviar"]').click()`);
    await dormir(1500);
    confere(!(await ev(existe("resumo-texto"))), "enviar fecha a folha");
  });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Aluno: meta de peso com projeção na Evolução");
{
  const { erros } = await sessao(`${base}?demo=aluno&ir=/aluno/avaliacao?aba=corpo&tema=escuro`, async ({ ev, esperarTexto, foto }) => {
    await dormir(2500);
    confere(await ev(existe("curva-peso")), "a curva de peso aparece");
    const prev = await ev(`document.querySelector('[data-testid="previsao-peso"]')?.innerText || ""`);
    confere(/Meta de 90 kg/.test(prev), `mostra a meta e a previsão (${prev})`);
    await foto("curva-peso");
  });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Admin: herói do MRR");
{
  const { erros } = await sessao(`${base}?demo=admin&ir=/admin&tema=escuro`, async ({ ev, esperarTexto, foto }) => {
    await dormir(2500);
    confere(await ev(existe("admin-heroi")), "herói do MRR aparece");
    await foto("admin");
  });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log(falhas ? `\n${falhas} FALHA(S)` : "\nTudo certo.");
process.exit(falhas ? 1 : 0);
