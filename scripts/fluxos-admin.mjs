// Administração (pacote dinheiro e segurança): Faturamento (recebido, atrasos, vencimentos, planilha), pagamentos e estorno na ficha do
// treinador, regras do plano em Configurações, Registro de ações e Tutorial (modo demonstração).
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-admin.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
// SECAO=faturamento|planilha|estorno|config|registro roda só um trecho (a máquina é pequena: um navegador por vez).
const SECAO = process.env.SECAO || "";
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg/i.test(e);
const semErros = (erros) => {
  const ruins = erros.filter(ruido);
  confere(!ruins.length, "sem erros de console");
  ruins.slice(0, 3).forEach((e) => console.log("    " + String(e).slice(0, 240)));
};
const ir = (ev, rota, espera = 2200) => ev(`history.pushState({}, "", ${JSON.stringify(rota)}); window.dispatchEvent(new PopStateEvent("popstate")); window.scrollTo(0, 0)`).then(() => dormir(espera));
const digitar = (ev, rotulo, valor) =>
  ev(`(() => { const i = [...document.querySelectorAll("input")].find((x) => x.getAttribute("aria-label") === ${JSON.stringify(rotulo)}); if (!i) return false; Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(i, ${JSON.stringify(valor)}); i.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);

if (!SECAO || SECAO === "faturamento") {
  console.log("Admin: faturamento");
  const { erros } = await sessao(`${base}?demo=admin&ir=/admin/faturamento&tema=claro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    confere(await esperarTexto("Recebido em", 12000), "mostra quanto foi recebido no mês");
    confere(await temTexto("MRR esperado"), "compara com o MRR esperado");
    confere(await ev(`!!document.querySelector('[data-testid="admin-grafico-meses"][role="img"][aria-label*="Recebido por mês"]')`), "gráfico dos 6 meses tem descrição");
    confere(await ev(`document.querySelectorAll('[data-testid="admin-grafico-meses"] > div').length === 6`), "gráfico tem 6 barras");
    confere((await temTexto("Em atraso")) && (await temTexto("Studio Dani")) && (await temTexto("em aberto")), "lista quem está em atraso com o total em aberto");
    confere((await temTexto("Vencem em 30 dias")) && (await temTexto("a receber")), "mostra o que vence nos próximos 30 dias");
    confere((await temTexto("Pagamentos recentes")) && (await temTexto("Estornado")), "pagamentos recentes marcam o estorno");
    confere(await temTexto("Baixar planilha"), "botão da planilha de pagamentos");
    const altura = await ev(`Math.round(document.documentElement.scrollHeight / window.innerHeight * 10) / 10`);
    console.log(`  (altura da tela: ${altura} telas)`);
    await foto("admin-faturamento");
    await clicarTexto("Studio Dani", { seletor: "[data-testid='admin-atrasados'] button" });
    await dormir(1500);
    confere(await ev(`location.pathname === "/admin/treinadores"`), "toque no atrasado abre a lista de treinadores");
    confere(await temTexto("Registrar pagamento: +1 mês"), "e já abre a ficha dele");
  });
  semErros(erros);
}

if (!SECAO || SECAO === "planilha") {
  console.log("Admin: planilha");
  // A planilha é texto puro: confere direto, sem abrir o navegador.
  const { csvPagamentos } = await import("../src/lib/relatorioAdmin.js");
  const csv = csvPagamentos([
    { pagoEm: "2026-12-02T15:00:00Z", treinador: 'Studio "Dani"; Fit', referencia: "dez/2026", valor: 2990, periodoAte: "2027-01-02T15:00:00Z", estornado: false },
    { pagoEm: "2026-11-02T15:00:00Z", treinador: "Ana", referencia: "nov/2026", valor: 35880, periodoAte: "2026-12-02T15:00:00Z", estornado: true, estornoMotivo: "engano" },
  ]);
  confere(csv.charCodeAt(0) === 0xfeff, "a planilha começa com a marca que o Excel precisa");
  confere(csv.includes("Data;Treinador;Referência;Valor (R$);Vale até;Situação;Motivo do estorno"), "cabeçalho em português");
  confere(csv.includes('"Studio ""Dani""; Fit"'), "aspas e ponto e vírgula do nome ficam protegidos");
  confere(csv.includes(";29,90;") && csv.includes(";358,80;") && csv.includes(";Estornado;engano"), "valores com vírgula e o estorno com o motivo");
  confere(csvPagamentos([]).trim().split("\r\n").length === 1, "sem pagamentos, só o cabeçalho");
}

if (!SECAO || SECAO === "estorno") {
  console.log("Admin: ficha do treinador e estorno");
  const { erros } = await sessao(`${base}?demo=admin&ir=/admin/treinadores&tema=claro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    confere(await esperarTexto("Treinadores", 12000), "lista abre");
    await clicarTexto("Studio Vértice");
    await dormir(800);
    confere(await temTexto("plano padrão R$ 29,90"), "mostra o preço padrão vindo das configurações");
    confere(await temTexto("Pagamentos deste treinador"), "ficha leva aos pagamentos");
    await clicarTexto("Pagamentos deste treinador");
    await dormir(1000);
    confere(await esperarTexto("Estornar este pagamento", 8000), "o mais recente pode ser estornado");
    await clicarTexto("Estornar este pagamento");
    await dormir(400);
    await clicarTexto("Confirmar estorno");
    await dormir(500);
    confere(await temTexto("Conte o motivo do estorno"), "exige o motivo");
    await digitar(ev, "Motivo do estorno", "Digitei meses a mais");
    await foto("admin-estorno");
    await clicarTexto("Confirmar estorno");
    await dormir(900);
    confere(await temTexto("Pagamento estornado"), "confirma o estorno");
  });
  semErros(erros);
}

if (!SECAO || SECAO === "config") {
  console.log("Admin: configurações do plano");
  const { erros } = await sessao(`${base}?demo=admin&ir=/admin/configuracoes&tema=claro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    confere(await esperarTexto("Plano dos treinadores", 12000), "configurações abrem");
    confere((await temTexto("R$ 29,90 por mês")) && (await temTexto("Teste grátis de 7 dias")) && (await temTexto("5 dias de carência")), "mostra as regras atuais");
    confere(await ev(`[...document.querySelectorAll("label")].some((l) => l.textContent.includes("Preço (R$)") && l.querySelector("input")?.value === "29,90")`), "preço vem preenchido");
    confere(await temTexto("Salvar regras do plano"), "botão salvar");
    // valor inválido não grava
    await ev(`(() => { const i = [...document.querySelectorAll("label")].find((l) => l.textContent.includes("Teste (dias)")).querySelector("input"); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(i, "200"); i.dispatchEvent(new Event("input", { bubbles: true })); })()`);
    await clicarTexto("Salvar regras do plano");
    await dormir(600);
    confere(await temTexto("Os dias de teste ficam entre 1 e 90"), "recusa teste fora do limite");
    await foto("admin-config");
    await clicarTexto("Voltar ao padrão");
    await dormir(700);
    confere(await temTexto("Voltou ao padrão da plataforma"), "voltar ao padrão funciona");
  });
  semErros(erros);
}

if (!SECAO || SECAO === "registro") {
  console.log("Admin: registro de ações e tutorial");
  const { erros } = await sessao(`${base}?demo=admin&ir=/admin/mais&tema=escuro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    confere((await esperarTexto("Registro de ações", 12000)) && (await temTexto("Como usar")), "Mais tem o registro e o tutorial");
    await clicarTexto("Registro de ações");
    await dormir(1200);
    confere(await ev(`location.pathname === "/admin/registro"`), "abre o registro");
    confere((await temTexto("Pagamento de R$ 29,90")) && (await temTexto("carência 3 → 5 dias")), "lista as ações, da mais nova para a mais antiga");
    await clicarTexto("Dinheiro", { seletor: "button[aria-pressed]" });
    await dormir(400);
    confere((await temTexto("Estorno de R$ 358,80")) && !(await ev(`document.body.innerText.includes("carência 3 → 5 dias")`)), "filtro Dinheiro esconde as regras");
    await clicarTexto("Regras", { seletor: "button[aria-pressed]" });
    await dormir(400);
    confere(await temTexto("carência 3 → 5 dias"), "filtro Regras mostra a mudança");
    await foto("admin-registro");
    await ir(ev, "/admin/tutorial", 1800);
    confere(await esperarTexto("Como usar a administração", 8000), "tutorial da administração abre");
    confere(await temTexto("Estornar um pagamento"), "explica o estorno");
    const rotas = await ev(`(async () => { const m = await import('/src/lib/tutorial.js'); return [...new Set(m.TUTORIAL_ADMIN.grupos.flatMap((g) => g.itens.map((i) => i.rota).filter(Boolean)))]; })()`);
    let todas = true;
    for (const r of rotas) {
      await ir(ev, r, 1500);
      const caminho = await ev(`location.pathname`);
      if (caminho !== r) {
        todas = false;
        console.log(`    rota sem tela: ${r} -> ${caminho}`);
      }
    }
    confere(todas, `as ${rotas.length} rotas do tutorial existem`);
  });
  semErros(erros);
}

console.log(falhas ? `\n${falhas} FALHA(S)` : "\nTudo certo.");
process.exit(falhas ? 1 : 0);
