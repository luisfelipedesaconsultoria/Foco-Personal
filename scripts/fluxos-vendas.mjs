// Vendas avulsas do personal (modo demonstração): a aba Vendas do Financeiro (resumo, lista, saldo do pacote, receber, dar baixa), a venda de um
// pacote para um aluno e de uma aula avulsa para quem não é aluno, o catálogo de planos com os novos tipos, o atalho no botão + e o interruptor.
// Sem rolagem lateral e nos dois temas.
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-vendas.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);

console.log("Personal (390×844): vendas avulsas");
for (const tema of ["escuro", "claro"]) {
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/financeiro&tema=${tema}`, async ({ ev, esperarTexto, foto }) => {
    const clicar = (texto, seletor = "button") => ev(`(() => { const b = [...document.querySelectorAll(${JSON.stringify(seletor)})].find((e) => e.innerText.trim().includes(${JSON.stringify(texto)})); if (!b) return false; b.click(); return true; })()`);
    const digitar = (id, valor) => ev(`(() => { const e = document.querySelector('[data-testid="${id}"]'); const set = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(e), 'value').set; set.call(e, ${JSON.stringify(valor)}); e.dispatchEvent(new Event(e.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); return true; })()`);
    const texto = (id) => ev(`(document.querySelector('[data-testid="${id}"]') || {}).innerText || ''`);
    const semLateral = async (rotulo) => {
      const l = await ev(`({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth })`);
      confere(l.sw <= l.cw + 1, `(${tema}) ${rotulo}: sem rolagem lateral (${l.sw} de ${l.cw})`);
    };
    const alvosPequenos = async (raiz, rotulo) => {
      const p = await ev(`[...document.querySelectorAll('[data-testid="${raiz}"] button, [data-testid="${raiz}"] input, [data-testid="${raiz}"] select')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.height < 40 && !e.classList.contains('f-btn-sm') && e.getAttribute('role') !== 'switch'; }).map((e) => (e.innerText || e.getAttribute('aria-label') || e.tagName).slice(0, 30))`);
      confere(p.length === 0, `(${tema}) ${rotulo}: todo botão e campo tem ao menos 40 px de altura ${p.length ? JSON.stringify(p) : ""}`);
    };

    // ---- a aba Vendas ----
    confere(await esperarTexto("Financeiro", 12000), `(${tema}) o Financeiro abre`);
    confere(await clicar("Vendas", '[role="tab"]'), `(${tema}) a aba Vendas existe`);
    confere(await esperarTexto("Aulas avulsas e pacotes", 8000), `(${tema}) a aba Vendas abre`);
    await dormir(400);
    confere(/R\$\s520,00/.test(await texto("vendas-a-receber")), `(${tema}) A receber soma a venda pendente (R$ 520,00)`);
    confere(/R\$\s1\.230,00/.test(await texto("vendas-recebido")), `(${tema}) Recebido no mês soma as vendas recebidas`);
    confere((await texto("vendas-aulas-restantes")).trim() === "9", `(${tema}) Aulas restantes soma o saldo dos pacotes abertos (6 + 3)`);
    confere((await ev(`document.querySelectorAll('[data-testid="venda-linha"]').length`)) === 3, `(${tema}) as três vendas de exemplo aparecem`);
    const lista = await texto("vendas-lista");
    confere(/4 de 10 aulas|6 de 10 aulas/.test(lista) && /Marcos Lima/.test(lista) && /Aula avulsa/.test(lista), `(${tema}) cada venda mostra quem comprou, o pacote e o saldo`);
    confere(!/NaN|undefined|Infinity/.test(await ev(`document.body.innerText`)), `(${tema}) nenhum NaN ou undefined na tela`);
    await semLateral("aba Vendas");
    await alvosPequenos("vendas-avulsas", "aba Vendas");
    await foto(`vendas-aba-${tema}`);

    // ---- dar baixa em uma aula e desfazer ----
    await ev(`document.querySelectorAll('[data-testid="venda-linha"]')[0].click()`);
    confere(await esperarTexto("Dei uma aula", 6000), `(${tema}) tocar numa venda abre o detalhe com as ações`);
    const antes = await texto("venda-detalhe");
    confere(/6 de 10 aulas/.test(antes), `(${tema}) o pacote do João Pedro tem 6 aulas restantes`);
    await ev(`document.querySelector('[data-testid="venda-baixa"]').click()`);
    await dormir(700);
    confere(/5 de 10 aulas/.test(await texto("venda-detalhe")), `(${tema}) "Dei uma aula" desconta uma (5 de 10)`);
    await ev(`document.querySelector('[data-testid="venda-desfazer"]').click()`);
    await dormir(700);
    confere(/6 de 10 aulas/.test(await texto("venda-detalhe")), `(${tema}) "Desfazer uma baixa" devolve a aula (6 de 10)`);
    await foto(`vendas-detalhe-${tema}`);
    await ev(`document.querySelector('[aria-label="Fechar"], button[aria-label*="echar"]')?.click()`);
    await dormir(400);

    // ---- receber a venda pendente ----
    await ev(`[...document.querySelectorAll('[data-testid="venda-linha"]')].find((e) => e.innerText.includes('Marcos Lima')).click()`);
    confere(await esperarTexto("Marcar como recebida", 6000), `(${tema}) a venda pendente oferece "Marcar como recebida"`);
    await ev(`document.querySelector('[data-testid="venda-pagar"]').click()`);
    await dormir(800);
    confere(/R\$\s0,00/.test(await texto("vendas-a-receber")), `(${tema}) depois de receber, A receber fica zerado`);

    // ---- vender um pacote a um aluno ----
    await ev(`document.querySelector('[data-testid="vendas-nova"]').click()`);
    confere(await esperarTexto("Vender aulas", 8000), `(${tema}) "Nova venda" abre a tela de vender`);
    await dormir(500);
    confere(/Informe o valor da hora/.test(await texto("vender-total")), `(${tema}) sem valor da hora o total pede para informar`);
    await digitar("vender-plano", "pacote-aulas");
    await dormir(300);
    confere((await ev(`document.querySelector('[data-testid="vender-valor-hora"]').value`)) === "120,00", `(${tema}) escolher o plano preenche o valor da hora (120,00)`);
    await ev(`document.querySelector('[data-testid="vender-extras"] button')?.click()`);
    await dormir(300);
    confere((await ev(`document.querySelector('[data-testid="vender-validade"]')?.value || ''`)) === "90", `(${tema}) e a validade padrão do plano (90 dias)`);
    await digitar("vender-quantidade", "10");
    await dormir(300);
    confere(/R\$\s1\.200,00/.test(await texto("vender-total-valor")), `(${tema}) 10 aulas de R$ 120,00 dão R$ 1.200,00`);
    await digitar("vender-desconto", "10");
    await dormir(300);
    confere(/R\$\s1\.080,00/.test(await texto("vender-total-valor")), `(${tema}) 10% de desconto dão R$ 1.080,00`);
    confere(/menos R\$\s120,00 de desconto/.test(await texto("vender-total")), `(${tema}) a conta mostra o desconto separado`);
    confere((await ev(`document.querySelector('[data-testid="vender-registrar"]').disabled`)) === true, `(${tema}) sem escolher o aluno, o botão de registrar fica desligado`);
    await digitar("vender-aluno", "demo-1");
    await dormir(300);
    confere((await ev(`document.querySelector('[data-testid="vender-registrar"]').disabled`)) === false, `(${tema}) com aluno e valor, o botão liga`);
    await ev(`document.querySelector('[data-testid="vender"] [role="switch"]').click()`);
    await semLateral("tela Vender");
    await alvosPequenos("vender", "tela Vender");
    await foto(`vender-${tema}`);
    await ev(`document.querySelector('[data-testid="vender-registrar"]').click()`);
    confere(await esperarTexto("Aulas avulsas e pacotes", 8000), `(${tema}) registrar volta para a aba Vendas`);
    await dormir(500);
    const aposPacote = await texto("vendas-lista");
    confere(/Rebeca Vaz/.test(aposPacote) && /Pacote de 10 aulas/.test(aposPacote), `(${tema}) a venda nova aparece na lista`);
    confere(/R\$\s2\.830,00/.test(await texto("vendas-recebido")), `(${tema}) e entra em Recebido no mês (1.230 + 520 + 1.080)`);

    // ---- vender uma aula avulsa a quem não é aluno ----
    await ev(`document.querySelector('[data-testid="vendas-nova"]').click()`);
    await esperarTexto("Vender aulas", 8000);
    await ev(`document.querySelector('[data-testid="vender-tipo-aula"]').click()`);
    await dormir(300);
    await ev(`document.querySelector('[data-testid="vender-pessoa-avaliado"]').click()`);
    await dormir(300);
    await digitar("vender-novo-nome", "Cliente Teste");
    await digitar("vender-plano", "aula-avulsa");
    await dormir(300);
    confere(/R\$\s150,00/.test(await texto("vender-total-valor")), `(${tema}) aula avulsa de R$ 150,00`);
    await ev(`document.querySelector('[data-testid="vender-registrar"]').click()`);
    await esperarTexto("Aulas avulsas e pacotes", 8000);
    await dormir(500);
    confere(/Cliente Teste/.test(await texto("vendas-lista")), `(${tema}) a venda para quem não é aluno aparece na lista`);
    await ev(`document.querySelector('[data-testid="vendas-avaliados"] button')?.click()`);
    await dormir(400);
    confere(/Cliente Teste/.test(await texto("vendas-avaliados")), `(${tema}) a pessoa nova ganha uma ficha em "Quem ainda não é aluno"`);
    await foto(`vendas-avaliados-${tema}`);

    // ---- planos: os novos tipos e o interruptor ----
    await clicar("Planos", '[role="tab"]');
    await esperarTexto("Vender aulas avulsas e pacotes", 6000);
    const tipos = await ev(`[...document.querySelectorAll('[data-testid="plano-tipo"]')].map((s) => s.value)`);
    confere(tipos.includes("aula") && tipos.includes("pacote") && tipos.includes(""), `(${tema}) o catálogo tem plano recorrente, aula avulsa e pacote (${tipos.join(", ") || "vazio"})`);
    confere(!(await ev(`!![...document.querySelectorAll('[data-testid="plano-linha"]')].find((c) => c.querySelector('[data-testid="plano-tipo"]').value === 'aula' && c.innerText.includes('Cobrar'))`)), `(${tema}) aula avulsa não tem periodicidade de cobrança`);
    confere(await ev(`!!document.querySelector('[data-testid="planos-vendas-regra"] [role="switch"]')`), `(${tema}) o personal tem o interruptor para ligar e desligar as vendas`);
    await semLateral("aba Planos");
    await foto(`vendas-planos-${tema}`);
  }, { altura: 844 });
  confere(!erros.some(ruido), `(${tema}) sem erros de console`);
}

// ---- o atalho no botão + ----
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador&tema=escuro`, async ({ ev, esperarTexto, foto }) => {
    await esperarTexto("Hoje", 12000);
    await ev(`document.querySelector('button[aria-label="Ações rápidas"]').click()`);
    await dormir(500);
    const t = await ev(`document.querySelector('[data-testid="acoes-treinador"]').innerText`);
    confere(/Vender/.test(t) && !/Vender aulas/.test(t), "o botão + tem o verbo Vender (ligado por padrão), e a Nova venda continua no Financeiro");
    await ev(`document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }))`);
    await dormir(400);
    await ev(`history.pushState({}, "", "/treinador/financeiro#vendas"); window.dispatchEvent(new PopStateEvent("popstate"))`);
    await dormir(1500);
    confere(await esperarTexto("Nova venda", 6000), "a Nova venda mora nas Vendas avulsas do Financeiro");
    await foto("vendas-financeiro");
    await ev(`document.querySelector('[data-testid="vendas-nova"]').click()`);
    confere(await esperarTexto("Vender aulas", 6000), "Nova venda abre a tela de vender");
  }, { altura: 844 });
  confere(!erros.some(ruido), "(+) sem erros de console");
}

console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo");
process.exit(falhas ? 1 : 0);
