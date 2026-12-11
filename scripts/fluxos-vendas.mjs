// Página de vendas do personal: os 3 modelos, a escolha do plano e o pré-cadastro (modo demonstração, servidor de mentira).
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

const preparar = (modelo, extra = {}) => `(() => {
  window.__enviados = [];
  const vendas = Object.assign({ ativo: true, modelo: ${JSON.stringify(modelo)}, cores: { principal: null, destaque: null }, capa: null, galeria: [], headline: '', subheadline: '', historia: '', dores: [], beneficios: [], resultados: [{ numero: '120', rotulo: 'alunos atendidos' }, { numero: '8 anos', rotulo: 'de experiência' }, { numero: '4,9', rotulo: 'nota média' }], depoimentos: [{ nome: 'Carla M.', texto: 'Eu achava que não levava jeito para treinar. Em 4 meses perdi 9 kg e voltei a ter disposição.', resultado: '-9 kg em 4 meses' }], garantia: 'Se nos 7 primeiros dias você sentir que não é para você, devolvo o valor.', urgencia: 'Apenas 5 vagas abertas neste mês', bonus: 'Guia de alimentação grátis para quem entrar esta semana', ctaTexto: '', faq: [], mostrarPix: true }, ${JSON.stringify(extra)});
  const pagina = { slug: 'ana-fit', nome: 'Ana Souza', marca: 'Ana Fit', marcaCor: '#E8A23D', fotoUrl: null, logoUrl: null, titulo: 'Treino com a Ana', apresentacao: '', cref: '012345-G/SP', whatsapp: '11912345678', formulario: true, vendas,
    servicos: [{ id: 'm1', nome: 'Consultoria online', descricao: 'Treino no app, ajustes toda semana.', preco: 149.9, precoDe: 199.9, periodo: 'por mês', itens: ['Treino individual no app', 'Ajustes semanais', 'Suporte no WhatsApp'], destaque: false },
               { id: 'm2', nome: 'Acompanhamento completo', descricao: 'Tudo da consultoria, com acompanhamento de perto.', preco: 249.9, precoDe: null, periodo: 'por mês', itens: ['Tudo da consultoria', 'Avaliação física mensal', 'Plano de cardio', 'Prioridade no atendimento'], destaque: true }] };
  const orig = window.fetch.bind(window);
  window.fetch = async (url, op) => {
    const u = String(url);
    if (!u.startsWith('/api/pagina-publica')) return orig(url, op);
    if (op && op.method === 'POST') { window.__enviados.push(JSON.parse(op.body)); return new Response(JSON.stringify({ success: true, preCadastro: true, pix: { chave: 'ana@exemplo.com', tipo: 'email' } }), { status: 200 }); }
    return new Response(JSON.stringify({ pagina }), { status: 200 });
  };
  history.pushState({}, '', '/t/ana-fit'); dispatchEvent(new PopStateEvent('popstate'));
})()`;

for (const modelo of ["energia", "elite", "acolher"]) {
  console.log(`Visitante: página de vendas modelo ${modelo}`);
  const { erros } = await sessao(`${base}privacidade?tema=claro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    await esperarTexto("Política de privacidade", 12000);
    await ev(preparar(modelo));
    confere(await esperarTexto("Ver planos", 8000), "a página de vendas abre sem login");
    confere((await ev(`document.querySelector('[data-testid="pagina-vendas"]')?.dataset.modelo`)) === modelo, `usa o modelo ${modelo}`);
    confere((await ev(`document.querySelectorAll('[data-testid="plano-vendas"]').length`)) === 2, "mostra os dois planos");
    confere((await temTexto("Mais escolhido")) && (await temTexto("249,90")), "destaca o plano e mostra o preço");
    confere((await temTexto("Apenas 5 vagas")) && (await temTexto("-9 kg")) && (await temTexto("Se nos 7 primeiros dias")), "mostra urgência, depoimento e garantia que o personal escreveu");
    await foto(`vendas-${modelo}-1-abertura`);
    for (const [i, y] of [[2, 900], [3, 1900], [4, 3000], [5, 4200]]) {
      await ev(`window.scrollTo(0, ${y})`);
      await dormir(350);
      await foto(`vendas-${modelo}-${i}`);
    }
    // sem scroll horizontal
    confere((await ev(`document.documentElement.scrollWidth <= window.innerWidth + 1`)), "sem rolagem horizontal");
    await ev(`document.querySelector('[data-testid="escolher-plano"]').click()`);
    confere(await esperarTexto("Você escolheu o plano", 6000), "o botão leva para a subpágina do plano");
    confere((await ev(`location.pathname`)).startsWith("/t/ana-fit/plano/m1"), "endereço do plano");
    await foto(`vendas-${modelo}-6-plano`);
    await ev(`(() => { const set = (el, v) => { const p = Object.getOwnPropertyDescriptor(el.constructor.prototype, 'value'); p.set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); };
      const f = document.querySelector('[data-testid="plano-form"]');
      set(f.querySelector('input[autocomplete="name"]'), 'João Silva'); set(f.querySelector('input[autocomplete="tel"]'), '(11) 98888-7777'); set(f.querySelector('textarea'), 'Emagrecer 8 kg');
      f.querySelector('input[type=checkbox]').click(); })()`);
    await dormir(300);
    await clicarTexto("Confirmar pré-cadastro");
    await dormir(700);
    confere(await ev(`!!document.querySelector('[data-testid="plano-enviado"]')`), "mostra a confirmação do pré-cadastro");
    confere(await ev(`!!document.querySelector('[data-testid="plano-pix"]')`), "mostra o Pix porque o personal ligou");
    const env = await ev(`window.__enviados`);
    confere(env.length === 1 && env[0].preCadastro === true && env[0].servico === "m1" && env[0].consentimento === true, "envia o plano escolhido e o consentimento");
    await foto(`vendas-${modelo}-7-enviado`);
  });
  confere(erros.filter(ruido).length === 0, `sem erros de console${erros.filter(ruido).length ? ": " + erros.filter(ruido)[0] : ""}`);
}

console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo");
process.exit(falhas ? 1 : 0);
