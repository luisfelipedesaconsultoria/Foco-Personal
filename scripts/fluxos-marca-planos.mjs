// Marca do personal, planos de pagamento com centavos e cartão de atleta sem o desenho de "carta" (modo demonstração).
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-marca-planos.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);
// O formato de moeda usa espaço sem quebra (U+00A0): troca por espaço comum antes de comparar.
const tem = (ev, texto) => ev(`document.body.innerText.split(String.fromCharCode(160)).join(' ').includes(${JSON.stringify(texto)})`);
// Preenche um campo controlado pelo React (input ou select) escolhendo pelo aria-label.
const preencher = (ev, aria, valor) =>
  ev(`(() => { const e = document.querySelector('[aria-label=' + JSON.stringify(${JSON.stringify(aria)}) + ']'); if (!e) return false; const set = Object.getOwnPropertyDescriptor(e.constructor.prototype, 'value').set; set.call(e, ${JSON.stringify(valor)}); e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`);

console.log("Personal: nome, empresa e logo no perfil (planos e Pix agora ficam no Financeiro)");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/perfil&tema=escuro`, async ({ ev, clicarTexto, abrirRecolhidos, esperarTexto, temTexto, foto }) => {
    await esperarTexto("Seus dados e marca", 12000);
    await abrirRecolhidos("Seus dados");
    confere(await esperarTexto("Logo da sua marca", 12000), "o perfil tem a logo da marca");
    confere(await ev(`document.querySelector('[aria-label="Seu nome"]')?.value === 'Marcos Teixeira'`), "o nome do personal aparece num campo editável");
    confere(await ev(`document.querySelector('[aria-label="Nome da empresa ou marca"]')?.value === 'Studio Vértice'`), "a empresa também");
    confere(!(await temTexto("Salvar perfil e marca")), "sem mudança, não há botão de salvar");
    await preencher(ev, "Seu nome", "Marcos Teixeira Sá");
    await dormir(200);
    confere(await temTexto("Salvar perfil e marca"), "mudando o nome, o botão de salvar aparece");
    await clicarTexto("Salvar perfil e marca");
    await dormir(500);
    confere(await temTexto("Seus alunos já veem o novo nome"), "salva e avisa que os cartões usam o nome novo");
    confere(!(await temTexto("Planos de pagamento")) && !(await temTexto("Recebimento por Pix")), "o perfil não tem mais planos de pagamento nem Pix (foram para o Financeiro)");
  });
  confere(erros.filter(ruido).length === 0, "sem erros de console");
}

console.log("Personal: planos de pagamento e Pix no Financeiro");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/financeiro%23planos&tema=escuro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    confere(await esperarTexto("Nome do plano", 12000), "o Financeiro tem os planos de pagamento (aba Planos)");
    confere((await ev(`document.querySelectorAll('[role="tablist"][aria-label="Seções do financeiro"] [role="tab"]').length`)) === 4, "e as abas Vendas e Pix ao lado");
    confere((await ev(`document.querySelectorAll('[data-testid="plano-linha"]').length`)) === 4, "lista os 4 planos já criados (2 recorrentes, aula avulsa e pacote)");
    await clicarTexto("+ Novo plano");
    await dormir(200);
    confere((await ev(`document.querySelectorAll('[data-testid="plano-linha"]').length`)) === 5, "adiciona um plano novo");
    await preencher(ev, "Nome do plano 5", "Semestral");
    await preencher(ev, "Valor do plano 5 em reais", "149.90");
    await preencher(ev, "Periodicidade do plano 5", "6");
    await dormir(200);
    confere(await tem(ev, "R$ 149,90 · semestral"), "valor quebrado com ponto vira R$ 149,90 (não R$ 14.990)");
    await preencher(ev, "Valor do plano 5 em reais", "1.299,50");
    await dormir(200);
    confere(await tem(ev, "R$ 1.299,50"), "aceita milhar e vírgula");
    await preencher(ev, "Valor do plano 5 em reais", "149,90");
    await clicarTexto("Salvar planos");
    await dormir(500);
    confere(await temTexto("Planos salvos"), "salva os planos");
    await foto("financeiro-planos");
    await preencher(ev, "Valor do plano 5 em reais", "abc");
    await dormir(200);
    await clicarTexto("Salvar planos");
    await dormir(400);
    confere(await temTexto("Valor inválido"), "valor que não é número é recusado com aviso");
  });
  confere(erros.filter(ruido).length === 0, "sem erros de console");
}

console.log("Personal: escolhe o plano na ficha do aluno");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/alunos/demo-1?aba=cobranca&tema=escuro`, async ({ ev, esperarTexto, temTexto, foto }) => {
    confere(await esperarTexto("Plano de cobrança", 12000), "abre a aba de cobrança");
    confere(await ev(`!!document.querySelector('[aria-label="Plano de pagamento do aluno"]')`), "há o seletor de plano de pagamento");
    await preencher(ev, "Plano de pagamento do aluno", "trimestral");
    await dormir(250);
    confere(await ev(`document.querySelector('[aria-label="Valor da mensalidade em reais"]')?.value === '399,00'`), "escolher o trimestral já preenche R$ 399,00");
    confere(await ev(`document.querySelector('[aria-label="Periodicidade da cobrança"]')?.value === '3'`), "e a cobrança a cada 3 meses");
    await preencher(ev, "Valor da mensalidade em reais", "149.90");
    await dormir(200);
    confere(await tem(ev, "R$ 149,90 a cada 3 meses"), "valor com ponto decimal não vira R$ 14.990");
    await foto("cobranca-plano");
  });
  confere(erros.filter(ruido).length === 0, "sem erros de console");
}

console.log("Aluno: o cartão de atleta não tem mais o desenho de carta e leva a marca do personal");
{
  const { erros } = await sessao(`${base}?demo=aluno&ir=/aluno/avaliacao?aba=conquistas&tema=escuro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    confere(await esperarTexto("Gerar meu card de atleta", 12000), "o botão do card está lá");
    await clicarTexto("Gerar meu card de atleta");
    confere(await esperarTexto("Meu card de atleta", 6000), "abre a prévia");
    // Espera a imagem ficar pronta.
    for (let i = 0; i < 30 && !(await ev(`!!document.querySelector('img[src^="blob:"]')`)); i++) await dormir(300);
    confere(await ev(`!!document.querySelector('img[src^="blob:"]')`), "a imagem é gerada");
    const dim = await ev(`(() => { const i = document.querySelector('img[src^="blob:"]'); return i ? i.naturalWidth + 'x' + i.naturalHeight : ''; })()`);
    confere(/^1080x/.test(dim || ""), `tem o tamanho certo (${dim})`);
    await foto("card-atleta-novo");
  });
  confere(erros.filter(ruido).length === 0, "sem erros de console");
}

console.log(falhas ? `\n${falhas} verificação(ões) falharam.` : "\nTudo certo.");
process.exit(falhas ? 1 : 0);
