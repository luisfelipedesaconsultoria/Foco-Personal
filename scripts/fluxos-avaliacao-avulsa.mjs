// Avaliação física avulsa (modo demonstração): avaliar quem não é aluno (ficha nova, autorização, avaliação básica, teste físico, valor cobrado),
// finalizar e gerar o relatório em PDF (o PDF é de verdade: confere o tipo e o tamanho do arquivo gerado), histórico e o atalho no botão +.
// Sem rolagem lateral e nos dois temas.
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-avaliacao-avulsa.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);

console.log("Personal (390×844): avaliação avulsa");
for (const tema of ["escuro", "claro"]) {
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/avaliacao-avulsa&tema=${tema}`, async ({ ev, esperarTexto, foto }) => {
    const digitar = (seletor, valor) => ev(`(() => { const e = document.querySelector(${JSON.stringify(seletor)}); if (!e) return false; const set = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(e), 'value').set; set.call(e, ${JSON.stringify(valor)}); e.dispatchEvent(new Event(e.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); return true; })()`);
    const clicar = (seletor) => ev(`(() => { const e = document.querySelector(${JSON.stringify(seletor)}); if (!e) return false; e.click(); return true; })()`);
    const clicarTexto = (texto, seletor = "button") => ev(`(() => { const b = [...document.querySelectorAll(${JSON.stringify(seletor)})].find((e) => e.innerText.trim().includes(${JSON.stringify(texto)})); if (!b) return false; b.click(); return true; })()`);
    const texto = (id) => ev(`(document.querySelector('[data-testid="${id}"]') || {}).innerText || ''`);
    const semLateral = async (rotulo) => {
      const l = await ev(`({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth })`);
      confere(l.sw <= l.cw + 1, `(${tema}) ${rotulo}: sem rolagem lateral (${l.sw} de ${l.cw})`);
    };
    const alvosPequenos = async (raiz, rotulo) => {
      const p = await ev(`[...document.querySelectorAll('[data-testid="${raiz}"] button, [data-testid="${raiz}"] input, [data-testid="${raiz}"] select')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.height < 40 && !e.classList.contains('f-btn-sm') && e.getAttribute('role') !== 'switch' && e.type !== 'checkbox'; }).map((e) => (e.innerText || e.getAttribute('aria-label') || e.tagName).slice(0, 30))`);
      confere(p.length === 0, `(${tema}) ${rotulo}: todo botão e campo tem ao menos 40 px de altura ${p.length ? JSON.stringify(p) : ""}`);
    };

    confere(await esperarTexto("Avaliação avulsa", 12000), `(${tema}) a tela abre`);
    await dormir(500);
    confere((await ev(`document.querySelector('[data-testid="avulsa-registrar"]').disabled`)) === true, `(${tema}) sem nada preenchido, finalizar fica desligado`);
    confere((await ev(`document.querySelectorAll('[data-testid="avulsa-modelo"]').length`)) === 5, `(${tema}) os cinco modelos de avaliação aparecem`);
    const altura = await ev(`document.documentElement.scrollHeight`);
    confere(altura <= 1.75 * 844, `(${tema}) a tela inicial cabe em até ~1,7 tela de celular (${altura}px)`);
    confere(/Marcos Lima/.test(await ev(`document.querySelector('[data-testid="avulsa-pessoa-select"]').innerText`)), `(${tema}) quem já é avaliado aparece na lista de pessoas`);
    await semLateral("tela inicial");
    await alvosPequenos("avaliacao-avulsa", "tela inicial");
    await foto(`avulsa-inicio-${tema}`);

    // pessoa nova
    await digitar('[data-testid="avulsa-nome"]', "Cliente Avaliado");
    await clicar('[data-testid="avulsa-mais-dados"] button');
    await dormir(300);
    await digitar('[data-testid="avulsa-genero"]', "masculino");
    await dormir(200);
    await clicar('[data-testid="avulsa-autorizou"]');
    await dormir(200);

    // avaliação básica
    const preencher = await ev(`(() => { const b = [...document.querySelectorAll('[data-testid="avulsa-modelo"]')].find((e) => e.innerText.includes('Avaliação básica')).querySelector('button'); b.click(); return true; })()`);
    confere(preencher, `(${tema}) abre o formulário da avaliação básica`);
    await esperarTexto("Salvar avaliação", 6000);
    await digitar('[aria-label="Peso em kg"]', "80");
    await digitar('[aria-label="Altura em cm"]', "180");
    await dormir(300);
    confere(/IMC/.test(await ev(`document.body.innerText`)) && /24,7/.test(await ev(`document.body.innerText`)), `(${tema}) o IMC (24,7) aparece enquanto digita`);
    await clicarTexto("Salvar avaliação");
    await dormir(600);
    confere(/Preenchida/.test(await texto("avulsa-avaliacoes")), `(${tema}) a avaliação fica marcada como preenchida`);

    // teste físico
    await clicar('[data-testid="avulsa-escolher-testes"]');
    await esperarTexto("Escolher testes", 6000);
    await ev(`[...document.querySelectorAll('[role="checkbox"]')].find((e) => e.innerText.includes('Flexão de braço')).click()`);
    await dormir(200);
    await foto(`avulsa-testes-${tema}`);
    await clicarTexto("Pronto");
    await dormir(400);
    confere(/Flexão de braço/.test(await texto("avulsa-testes")), `(${tema}) o teste escolhido aparece para anotar o resultado`);
    confere((await ev(`document.querySelector('[data-testid="avulsa-registrar"]').disabled`)) === false, `(${tema}) com pessoa, autorização e avaliação, finalizar liga`);
    await clicarTexto("Finalizar e gerar relatório");
    await dormir(500);
    confere(/Informe o resultado de "Flexão de braço"/.test(await ev(`document.body.innerText`)), `(${tema}) teste sem resultado não deixa finalizar`);
    await digitar('[aria-label="Resultado de Flexão de braço"]', "32");
    await digitar('[data-testid="avulsa-valor"]', "150,00");
    await dormir(300);
    await ev(`document.querySelector('[data-testid="avulsa-finalizar"] [role="switch"]').click()`);
    await semLateral("tela preenchida");
    await alvosPequenos("avaliacao-avulsa", "tela preenchida");
    await foto(`avulsa-preenchida-${tema}`);
    await clicar('[data-testid="avulsa-registrar"]');
    confere(await esperarTexto("Avaliação registrada", 8000), `(${tema}) finalizar registra a avaliação`);
    await dormir(400);
    const pronta = await texto("avulsa-pronta");
    confere(/Cliente Avaliado/.test(pronta) && /R\$\s150,00 recebido/.test(pronta) && /IMC/.test(pronta), `(${tema}) o resumo mostra a pessoa, o valor recebido e o IMC`);
    await semLateral("tela pronta");
    await foto(`avulsa-pronta-${tema}`);

    // PDF de verdade
    await ev(`window.__pdfs = []; const o = URL.createObjectURL.bind(URL); URL.createObjectURL = (b) => { window.__pdfs.push({ tipo: b.type, tamanho: b.size }); return o(b); }; window.__baixou = 0; HTMLAnchorElement.prototype.click = function () { window.__baixou += 1; };`);
    await clicar('[data-testid="avulsa-gerar-pdf"]');
    let pdf = null;
    for (let i = 0; i < 40 && !pdf; i += 1) {
      await dormir(500);
      pdf = await ev(`window.__pdfs[0] || null`);
    }
    confere(!!pdf && pdf.tipo === "application/pdf" && pdf.tamanho > 3000, `(${tema}) o PDF é gerado (${pdf ? `${pdf.tipo}, ${pdf.tamanho} bytes` : "nada gerado"})`);
    confere((await ev(`window.__baixou`)) >= 1, `(${tema}) e é entregue ao personal (baixado ou compartilhado)`);

    // histórico
    await clicar('[data-testid="avulsa-nova"]');
    await esperarTexto("Quem será avaliado", 6000);
    await ev(`document.querySelector('[data-testid="avulsa-historico"] button')?.click()`);
    await dormir(500);
    const hist = await texto("avulsa-historico");
    confere(/Cliente Avaliado/.test(hist) && /Marcos Lima/.test(hist) && /Relatório em PDF/.test(hist), `(${tema}) o histórico lista as avaliações com o botão do PDF`);
    await foto(`avulsa-historico-${tema}`);
    confere(!/NaN|undefined|Infinity/.test(await ev(`document.body.innerText`)), `(${tema}) nenhum NaN ou undefined na tela`);
  }, { altura: 844 });
  confere(!erros.some(ruido), `(${tema}) sem erros de console`);
}

// o atalho no botão +
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador&tema=escuro`, async ({ ev, esperarTexto }) => {
    await esperarTexto("Hoje", 12000);
    await ev(`document.querySelector('button[aria-label="Ações rápidas"]').click()`);
    confere(await esperarTexto("Avaliação avulsa", 6000), "o botão + tem o atalho Avaliação avulsa");
    await ev(`[...document.querySelectorAll('[data-testid="acoes-treinador"] button')].find((b) => b.innerText.includes('Avaliação avulsa')).click()`);
    confere(await esperarTexto("Quem será avaliado", 6000), "tocar em Avaliação avulsa abre a tela");
  }, { altura: 844 });
  confere(!erros.some(ruido), "(+) sem erros de console");
}

console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo");
process.exit(falhas ? 1 : 0);
