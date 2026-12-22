// Contabilidade do personal (modo demonstração): a entrada no Perfil, a simulação com a renda do app, a barra de renda, a leitura dos gráficos
// ao toque, as premissas, o guia por situação e as fontes oficiais; sem rolagem lateral, nos dois temas.
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-contabilidade.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);

console.log("Personal (390×844): Contabilidade");
for (const tema of ["escuro", "claro"]) {
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/perfil&tema=${tema}`, async ({ ev, esperarTexto, foto }) => {
    confere(await esperarTexto("Plano e assinatura", 12000), `(${tema}) o Perfil abre`);
    confere(await ev(`!!document.querySelector('[data-testid="perfil-contabilidade"]')`), `(${tema}) o Perfil tem a entrada Contabilidade`);
    await ev(`document.querySelector('[data-testid="perfil-contabilidade"]').click()`);
    confere(await esperarTexto("Quanto sobra da sua renda", 12000), `(${tema}) tocar em Contabilidade abre a tela`);
    await esperarTexto("Minha renda no app", 10000);
    await dormir(500);

    const topo = await ev(`document.querySelector('[data-testid="contab-simulador"]').innerText`);
    confere(/a opção que mais deixa no bolso deve ser a empresa no Simples Nacional/i.test(topo), `(${tema}) a frase diz a melhor opção para a renda do app`);
    confere(/R\$\s6\.000 por mês/.test(topo), `(${tema}) a simulação começa com a média do app (R$ 6.000)`);
    confere(/a mais por mês do que a pessoa física/.test(topo) && /a partir de cerca de R\$/.test(topo), `(${tema}) diz quanto sobra a mais e a partir de quando a empresa compensa`);
    confere(!/NaN|undefined|Infinity/.test(await ev(`document.body.innerText`)), `(${tema}) nenhum NaN ou undefined na tela`);

    // Barra de renda: arrastar muda os números e o gráfico
    const antes = await ev(`document.querySelector('[data-testid="contab-renda"]').innerText`);
    await ev(`(() => { const s = document.querySelector('[data-testid="contab-slider"]'); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(s, '0'); s.dispatchEvent(new Event('input', { bubbles: true })); s.dispatchEvent(new Event('change', { bubbles: true })); })()`);
    await dormir(900);
    const menor = await ev(`document.querySelector('[data-testid="contab-renda"]').innerText`);
    const fraseMenor = await ev(`document.querySelector('[data-testid="contab-simulador"]').innerText`);
    confere(menor !== antes && /R\$\s1\.500/.test(menor), `(${tema}) a barra de renda muda o valor simulado (${antes} para ${menor})`);
    confere(/continuar como pessoa física ainda deve ser o que mais deixa/.test(fraseMenor), `(${tema}) com renda baixa a frase mostra que a pessoa física ainda compensa`);
    await ev(`document.querySelector('[data-testid="contab-minha-renda"]').click()`);
    await dormir(400);
    confere((await ev(`document.querySelector('[data-testid="contab-renda"]').innerText`)) === antes, `(${tema}) "Minha renda no app" volta para a média do app`);

    // Leitura ao toque no gráfico de sobra
    await ev(`(() => { const g = document.querySelector('[data-testid="contab-simulador"] [data-testid="grafico-barras"]'); const r = g.getBoundingClientRect(); g.dispatchEvent(new PointerEvent('pointerdown', { clientX: r.left + r.width * 0.15, clientY: r.top + 80, bubbles: true, pointerType: 'touch' })); })()`);
    await dormir(300);
    const leitura = await ev(`document.querySelector('[data-testid="contab-simulador"] [data-testid="grafico-leitura"]').innerText`);
    confere(/Pessoa física/.test(leitura) && /Imposto e encargos R\$/.test(leitura.replace(/\s+/g, " ")) && /Sobra no bolso R\$/.test(leitura.replace(/\s+/g, " ")), `(${tema}) tocar numa coluna mostra o que ela é e os valores ("${leitura.replace(/\s+/g, " ").slice(0, 80)}")`);

    // Gráfico de peso por renda
    const carga = await ev(`document.querySelector('[data-testid="contab-carga"] [data-testid="grafico-leitura"]').innerText.replace(/\\s+/g, ' ')`);
    confere(/Renda de R\$\s6\.000 por mês/.test(carga) && /Pessoa física [\d,]+%/.test(carga), `(${tema}) o gráfico de peso por renda abre na renda simulada ("${carga.slice(0, 70)}")`);
    await foto(`contabilidade-topo-${tema}`);

    // Premissas
    await ev(`[...document.querySelectorAll('[data-testid="contab-premissas"] button')][0].click()`);
    await dormir(400);
    confere(await ev(`!!document.querySelector('[data-testid="contab-despesas"]') && !!document.querySelector('[data-testid="contab-aplicar"]')`), `(${tema}) Ajustar premissas abre os campos e o botão Recalcular`);
    await ev(`document.querySelector('[data-testid="contab-premissas"] button').click()`);

    // Guia: cada situação abre com texto, gráfico (quando há) e pontos
    for (const [id, trecho, comGrafico] of [["pf", "Trabalhar como autônomo", true], ["riscos", "multa de ofício de 75%", true], ["tecnico", "CNPJ de Pessoa Física com Atividade Econômica", true], ["mei", "lista oficial do MEI", true], ["simples", "fator R|Anexo III", true], ["presumido", "32% da receita", true], ["reforma", "10,5%", false], ["dicas", "carnê-leão vence", false]]) {
      await ev(`document.querySelector('[data-testid="contab-${id}"] button').click()`);
      await dormir(350);
      const t = await ev(`document.querySelector('[data-testid="contab-${id}"]').innerText`);
      const nGraf = await ev(`document.querySelectorAll('[data-testid="contab-${id}"] [data-testid="grafico-barras"]').length`);
      const rotulado = await ev(`[...document.querySelectorAll('[data-testid="contab-${id}"] [data-testid="grafico-barras"]')].every((g) => g.getAttribute('aria-label') || g.closest('[aria-label]'))`);
      confere(new RegExp(trecho).test(t) && (!comGrafico || nGraf >= 1) && rotulado, `(${tema}) "${id}" abre com o texto${comGrafico ? " e o gráfico com descrição" : ""}`);
      await ev(`document.querySelector('[data-testid="contab-${id}"] button').click()`);
    }

    // Fontes
    await ev(`document.querySelector('[data-testid="contab-fontes"] button').click()`);
    await dormir(300);
    const fontes = await ev(`[...document.querySelectorAll('[data-testid="contab-fontes"] a')].map((a) => a.href)`);
    confere(fontes.length >= 6 && fontes.every((h) => /^https:\/\//.test(h)), `(${tema}) a lista tem ${fontes.length} fontes oficiais com link`);
    confere(/substitui a consulta a um contador/.test(await ev(`document.querySelector('[data-testid="contab-aviso-curto"]').innerText`)), `(${tema}) o aviso curto, no simulador, diz que não substitui o contador`);
    confere(/aproximados/.test(await ev(`document.querySelector('[data-testid="contab-aviso"]').innerText`)) && /substitui a consulta a um contador/.test(await ev(`document.querySelector('[data-testid="contab-aviso"]').innerText`)), `(${tema}) o aviso completo, no fim, diz que os valores são aproximados e não substituem o contador`);

    const larg = await ev(`({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth })`);
    confere(larg.sw <= larg.cw + 1, `(${tema}) sem rolagem lateral (${larg.sw} de ${larg.cw})`);
    const pequenos = await ev(`[...document.querySelectorAll('[data-testid="contabilidade"] button, [data-testid="contabilidade"] a, [data-testid="contabilidade"] input')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.height < 40) && !e.closest('[data-testid="grafico-barras"]'); }).map((e) => e.innerText || e.getAttribute('aria-label')).slice(0, 5)`);
    confere(pequenos.length === 0, `(${tema}) todo botão e campo tem ao menos 40 px de altura ${pequenos.length ? JSON.stringify(pequenos) : ""}`);
    await ev(`document.querySelector('[data-testid="contab-fontes"]').scrollIntoView()`);
    await foto(`contabilidade-fontes-${tema}`);
  }, { altura: 844 });
  confere(!erros.some(ruido), `(${tema}) sem erros de console`);
}

console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo");
process.exit(falhas ? 1 : 0);
