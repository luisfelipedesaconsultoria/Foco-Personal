// Página pública do personal (modo demonstração).
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-pagina.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);

console.log("Personal: monta a página e vê os pedidos");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/mais&tema=escuro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    confere(await esperarTexto("Sua página pública", 12000), "Negócio mostra a página pública");
    await clicarTexto("Sua página pública");
    confere(await esperarTexto("Mostrar os preços", 8000) && (await temTexto("Endereço")), "abre o editor");
    confere(await temTexto("Mostrar os preços") && await temTexto("Botão do WhatsApp") && await temTexto('Formulário "Quero treinar"'), "o personal decide preço, WhatsApp e formulário");
    confere((await ev(`document.querySelector('[data-testid="url-pagina"]')?.innerText`))?.includes("/t/demo-personal"), "mostra o endereço completo");
    confere((await ev(`document.querySelectorAll('[data-testid="servico-editor"]').length`)) === 1, "lista o serviço já cadastrado");
    await ev(`document.querySelector('[data-testid="adicionar-sem-plano"]').click()`);
    await dormir(300);
    confere((await ev(`document.querySelectorAll('[data-testid="servico-editor"]').length`)) === 2, "adiciona um serviço");
    confere(await ev(`document.body.innerText.toLowerCase().includes('salvar página')`), "o botão de salvar acende depois da mudança");
    await clicarTexto("Salvar página");
    await dormir(600);
    confere(await temTexto("Tudo salvo"), "salva a página");
    confere(await temTexto("Quem pediu para treinar") && await ev(`!!document.querySelector('[data-testid="ver-pedidos"]')`), "mostra quantos pediram para treinar e leva aos pedidos");
    confere(await ev(`!!document.querySelector('[data-testid="contato-do-perfil"]')`) && !(await ev(`!!document.querySelector('input[aria-label*="WhatsApp"]')`)), "WhatsApp e CREF vêm do Perfil e marca (uma fonte só)");
    await foto("pagina-editor");
    await ev(`document.querySelector('[data-testid="ver-pedidos"]').click()`);
    await dormir(900);
    confere((await ev(`location.pathname + location.search`)) === "/treinador/negocio?pedidos=1", "Ver pedidos abre a folha em Negócio, onde o pedido é tratado");
  });
  confere(erros.filter(ruido).length === 0, "sem erros de console");
}

console.log("Personal: contato novo aparece nos pedidos e vira aluno");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/negocio?pedidos=1")}&tema=escuro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    confere(await esperarTexto("Pedidos de novos alunos", 12000), "Negócio mostra quem pediu para treinar");
    await dormir(900);
    confere(await ev(`document.querySelector('[data-testid="interessado"]')?.innerText.includes('Paula Mendes')`), "mostra o contato com nome e serviço");
    await foto("pagina-atencao");
    await clicarTexto("Cadastrar como aluno");
    await esperarTexto("Cadastrar aluno", 6000);
    confere(await ev(`document.querySelector('input[placeholder="Nome do aluno"]')?.value === 'Paula Mendes'`), "o cadastro já vem com o nome dela");
    confere(await ev(`(document.querySelector('input[name="telefone"]')?.value || '').replace(/\\D/g, '').includes('11988887777')`), "e com o telefone");
  });
  confere(erros.filter(ruido).length === 0, "sem erros de console");
}

console.log("Visitante: abre a página, vê serviços e pede para treinar");
{
  const { erros } = await sessao(`${base}privacidade?tema=escuro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    await esperarTexto("Política de privacidade", 12000);
    // Servidor de mentira: só o que a página pública usa.
    await ev(`(() => {
      window.__enviados = [];
      const pagina = { slug: 'ana-fit', nome: 'Ana Souza', marca: 'Ana Fit', marcaCor: '#E8A23D', fotoUrl: null, titulo: 'Treino com a Ana', apresentacao: 'Musculação e corrida com acompanhamento de perto.', cref: '012345-G/SP', whatsapp: '11912345678', formulario: true, servicos: [{ id: 'm1', nome: 'Consultoria online', descricao: 'Treino no app, ajustes toda semana.', preco: 199.9 }, { id: 'm2', nome: 'Presencial', descricao: '', preco: null }] };
      const orig = window.fetch.bind(window);
      window.fetch = async (url, op) => {
        const u = String(url);
        if (!u.startsWith('/api/pagina-publica')) return orig(url, op);
        if (u.includes('slug=nao-existe')) return new Response(JSON.stringify({ error: 'Página não encontrada.' }), { status: 404 });
        if (op && op.method === 'POST') { window.__enviados.push(JSON.parse(op.body)); return new Response(JSON.stringify({ success: true }), { status: 200 }); }
        return new Response(JSON.stringify({ pagina }), { status: 200 });
      };
      history.pushState({}, '', '/t/ana-fit'); dispatchEvent(new PopStateEvent('popstate'));
    })()`);
    confere(await esperarTexto("Treino com a Ana", 8000), "a página abre sem login");
    confere((await temTexto("Ana Fit")) && (await temTexto("CREF 012345-G/SP")), "mostra nome e CREF");
    confere((await ev(`document.querySelectorAll('[data-testid="pagina-servico"]').length`)) === 2, "lista os serviços");
    confere(await temTexto("199,90") , "mostra o preço que o personal liberou");
    confere((await ev(`document.querySelector('[data-testid="pagina-whatsapp"]')?.href.startsWith('https://wa.me/5511912345678')`)), "o botão do WhatsApp aponta para o personal");
    await foto("pagina-publica");
    confere(await ev(`document.querySelector('[data-testid="pagina-form"] button[type=submit]').disabled`), "sem aceitar o consentimento não dá para enviar");
    await ev(`(() => { const set = (el, v) => { const p = Object.getOwnPropertyDescriptor(el.constructor.prototype, 'value'); p.set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
      const f = document.querySelector('[data-testid="pagina-form"]');
      set(f.querySelector('input[autocomplete="name"]'), 'João Silva'); set(f.querySelector('input[autocomplete="tel"]'), '(11) 98888-7777');
      set(f.querySelector('select'), 'm1'); f.querySelector('input[type=checkbox]').click(); })()`);
    await dormir(300);
    await clicarTexto("Enviar pedido");
    await dormir(600);
    confere(await ev(`!!document.querySelector('[data-testid="pagina-enviado"]')`), "mostra a confirmação");
    const env = await ev(`window.__enviados`);
    confere(env.length === 1 && env[0].nome === "João Silva" && env[0].servico === "m1" && env[0].consentimento === true && !env[0].site, "envia nome, telefone, serviço e consentimento (campo-isca vazio)");
    await foto("pagina-publica-enviado");
    await ev(`history.pushState({}, '', '/t/nao-existe'); dispatchEvent(new PopStateEvent('popstate'))`);
    confere(await esperarTexto("Página não encontrada", 6000), "endereço que não existe mostra aviso claro");
  });
  confere(erros.filter(ruido).length === 0, "sem erros de console");
}

console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo");
process.exit(falhas ? 1 : 0);
