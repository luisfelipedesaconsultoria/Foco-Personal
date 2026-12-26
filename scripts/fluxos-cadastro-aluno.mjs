// Cadastro do aluno pela tela de login: visitante, tela de espera, personal (Convidar alunos, aprovações, filtros).
// Modo demonstração, com a API do cadastro simulada na própria página.
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-cadastro-aluno.mjs [pasta-de-fotos]
import { sessao, dormir, trazerDecisao } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);
const ir = (ev, rota) => ev(`(() => { history.pushState({}, '', ${JSON.stringify(rota)}); dispatchEvent(new PopStateEvent('popstate')); })()`);
// O servidor de desenvolvimento carrega os módulos com um carimbo (?t=): o teste precisa da MESMA cópia que o app usa.
const demoModulo = `(async () => { const r = performance.getEntriesByType('resource').map((x) => x.name).filter((n) => n.includes('/src/lib/demoData.js')); return import(r.find((n) => n.includes('?t=')) || r[0]); })()`;
const preencher = `window.__set = (el, v) => { const p = Object.getOwnPropertyDescriptor(el.constructor.prototype, 'value'); p.set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); };`;

const simular = `(() => {
  window.__enviados = []; window.__consultas = [];
  const orig = window.fetch.bind(window);
  window.fetch = async (url, op) => {
    const u = String(url);
    if (!u.startsWith('/api/cadastro-aluno')) return orig(url, op);
    if (op && op.method === 'POST') { window.__enviados.push(JSON.parse(op.body)); return new Response(JSON.stringify({ success: true, aguardando: true, personal: { nome: 'Ana Souza', marca: 'Ana Fit' } }), { status: 200 }); }
    const c = new URL(u, location.origin).searchParams.get('codigo');
    window.__consultas.push(c);
    if (c === 'K7M4QX2') return new Response(JSON.stringify({ personal: { nome: 'Ana Souza', marca: 'Ana Fit', fotoUrl: null, logoUrl: null }, individual: false, previa: null }), { status: 200 });
    if (c === 'ZX4N7K2P') return new Response(JSON.stringify({ personal: { nome: 'Ana Souza', marca: 'Ana Fit', fotoUrl: null, logoUrl: null }, individual: true, previa: { nome: 'Maria Souza', telefone: '11977776666', email: 'maria@exemplo.com' } }), { status: 200 });
    return new Response(JSON.stringify({ error: 'Código inválido ou vencido. Peça um novo ao seu personal.' }), { status: 404 });
  };
})()`;

console.log("Visitante: tela de entrada e cadastro com o código");
{
  const { erros } = await sessao(`${base}?tema=claro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    await esperarTexto("Sou aluno", 12000);
    await ev(`document.querySelector('[data-testid="primeira-vez"]')?.click()`);
    await dormir(500);
    confere(await ev(`document.querySelector('[data-testid="criar-conta-aluno"]')?.getAttribute('href') === '/cadastro-aluno'`), "a folha Primeira vez aqui? tem o botão para o aluno criar a conta com o código");
    await foto("cadastro-0-login");

    await ev(simular);
    await ev(preencher);
    await ir(ev, "/cadastro-aluno?codigo=K7M4QX2");
    confere(await esperarTexto("Você vai treinar com", 8000), "o link com o código já confere sozinho");
    confere((await temTexto("Ana Fit")) && (await temTexto("Ana Souza")), "mostra o personal do código");
    confere((await ev(`window.__consultas`)).join() === "K7M4QX2", "consultou só o código do link");
    await foto("cadastro-1-formulario");

    // Aceite e termos
    await ev(`(() => { const f = document.querySelector('[data-testid="cadastro-aluno"] form');
      window.__set(f.querySelector('input[name="nome"]'), 'Paula Mendes');
      window.__set(f.querySelector('input[name="telefone"]'), '11988887777');
      window.__set(f.querySelector('input[name="username"]'), 'paula@exemplo.com');
      window.__set(f.querySelector('input[name="password"]'), 'curta'); })()`);
    confere((await ev(`document.querySelector('input[name="telefone"]').value`)) === "(11) 98888-7777", "o WhatsApp ganha máscara");
    await clicarTexto("Criar minha conta");
    await dormir(400);
    confere(await temTexto("pelo menos 8 caracteres"), "senha curta é recusada na tela");
    await ev(`window.__set(document.querySelector('input[name="password"]'), 'senha-forte-1')`);
    confere((await ev(`document.querySelectorAll('[data-testid="seletor-formato"] [role=radio]').length`)) === 4, "o cadastro pergunta como treinar: presencial, consultoria de musculação, de corrida ou aula avulsa");
    await clicarTexto("Criar minha conta");
    await dormir(400);
    confere(await temTexto("Escolha como você quer treinar"), "sem escolher o formato não envia");
    await ev(`document.querySelector('[data-formato="consultoria_corrida"]').click()`);
    await dormir(200);
    confere((await ev(`document.querySelector('[data-formato="consultoria_corrida"]').getAttribute('aria-checked')`)) === "true", "a opção escolhida fica marcada");
    await clicarTexto("Criar minha conta");
    await dormir(400);
    confere(await temTexto("Aceite a política de privacidade"), "sem aceite não envia");
    confere((await ev(`window.__enviados.length`)) === 0, "nada foi enviado sem validar");
    await ev(`document.querySelector('[data-testid="cadastro-aluno"] input[type=checkbox]').click()`);
    await clicarTexto("Criar minha conta");
    await dormir(900);
    const env = await ev(`window.__enviados`);
    confere(env.length === 1 && env[0].codigo === "K7M4QX2" && env[0].aceito === true && env[0].email === "paula@exemplo.com" && env[0].senha === "senha-forte-1" && env[0].formato === "consultoria_corrida" && env[0].site === "", "envia o código, o aceite e os dados (o campo-isca vai vazio)");
    await foto("cadastro-2-enviado");

    // código errado (chega por um link novo: passa por outra tela, como quem abre o link do WhatsApp)
    await ir(ev, "/privacidade");
    await dormir(400);
    await ir(ev, "/cadastro-aluno?codigo=ABCDEFG");
    confere(await esperarTexto("Código inválido ou vencido", 6000), "código errado mostra o erro sem dizer o motivo");
    confere(await ev(`!!document.querySelector('input[name="codigo"]')`), "e volta para digitar outro código");
    await foto("cadastro-3-codigo-errado");

    // digitando o código de um convite individual
    await ev(`window.__set(document.querySelector('input[name="codigo"]'), 'zx4-n7k 2p')`);
    await clicarTexto("Continuar");
    confere(await esperarTexto("Este convite é só seu", 6000), "convite individual: avisa que vale uma vez");
    confere((await ev(`document.querySelector('input[name="nome"]').value`)) === "Maria Souza" && (await ev(`document.querySelector('input[name="username"]').value`)) === "maria@exemplo.com", "e já vem com o nome e o e-mail que o personal preencheu");
    confere(await ev(`document.documentElement.scrollWidth <= window.innerWidth + 1`), "sem rolagem horizontal");
    await foto("cadastro-4-convite");
  });
  confere(erros.filter(ruido).length === 0, `sem erros de console${erros.filter(ruido).length ? ": " + erros.filter(ruido)[0] : ""}`);
}

console.log("Aluno que espera a aprovação");
{
  const { erros } = await sessao(`${base}demo-aguardando?tema=claro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    confere(await esperarTexto("Cadastro enviado, Paula", 12000), "a tela de espera chama o aluno pelo nome");
    confere(await temTexto("Falta só Ana Fit aprovar"), "diz quem precisa aprovar");
    confere(await ev(`[...document.querySelectorAll('a')].some((a) => a.href.startsWith('https://wa.me/5511912345678'))`), "tem o WhatsApp do personal");
    confere(!(await temTexto("Treino")) && !(await temTexto("Agenda")), "não mostra nada do app");
    confere(await ev(`document.documentElement.scrollWidth <= window.innerWidth + 1`), "sem rolagem horizontal");
    await foto("espera-1");
    await clicarTexto("Desisti: apagar meu cadastro", { seletor: "button" });
    confere(await esperarTexto("Apagar sua conta e os dados que você informou", 3000), "dá para desistir e apagar o cadastro, com confirmação");
    await clicarTexto("Voltar", { seletor: "button" });
    confere(!(await temTexto("Apagar sua conta e os dados")), "e voltar fecha a confirmação sem apagar nada");
  });
  confere(erros.filter(ruido).length === 0, `sem erros de console${erros.filter(ruido).length ? ": " + erros.filter(ruido)[0] : ""}`);
}

console.log("Personal: convidar, aprovar e filtrar");
{
  const { erros } = await sessao(`${base}privacidade?tema=claro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    await esperarTexto("Política de privacidade", 12000);
    // aluno que se cadastrou sozinho e espera (entra na lista de demonstração antes de o personal abrir o app)
    await ev(`(async () => { const m = await ${demoModulo}; m.demoAlunos.push({ id: 'demo-9', treinadorId: 'demo-treinador', nome: 'Paula Aguiar', tipo: 'consultoria', status: 'aguardando', telefone: '11988887777', criadoEm: new Date().toISOString(), diasSemTreinar: null, comTreino: false }); })()`);
    // dentro do app o redirecionamento padrão do login vence o "ir": entra no demo e só então vai para a fila
    await ir(ev, "/?demo=treinador&tema=claro");
    await esperarTexto("Hoje", 12000);
    await ir(ev, "/treinador?fila=1");
    await esperarTexto("Fila de decisões", 12000);
    const linhaDaPaula = () => ev(`[...document.querySelectorAll('[data-testid="fila-item"]')].find((b) => b.innerText.includes('Paula Aguiar'))?.innerText || ''`);
    for (let i = 0; i < 30 && !(await linhaDaPaula()); i++) await dormir(250);
    confere(/Aprovar/.test(await linhaDaPaula()), "a fila mostra quem espera a aprovação, com o nome do aluno");
    confere(await trazerDecisao(ev, "Paula Aguiar"), "e vira o cartão da vez");
    confere(await ev(`/Aprovar como consultoria/.test(document.querySelector('[data-testid="decisao-primario"]')?.innerText || '')`), "com o botão de aprovar no tipo escolhido no cadastro");
    await foto("aprovar-1-fila");

    // filtro na lista de alunos
    await ir(ev, "/treinador/alunos?filtro=aguardando");
    await esperarTexto("Buscar por nome", 8000);
    for (let i = 0; i < 20 && !(await temTexto("Paula Aguiar")); i++) await dormir(250);
    confere((await temTexto("Paula Aguiar")) && (await temTexto("Aguardando")), "Alunos mostra quem espera aprovação dentro do filtro Precisa de atenção");
    confere(!(await ev(`[...document.querySelectorAll('[aria-label^="Paula Aguiar"]')].length`)), "e ele não ganha o botão de presença");
    await foto("aprovar-2-alunos");

    // recusar pede confirmação; aprovar vale na hora
    await ir(ev, "/treinador?fila=1");
    await esperarTexto("Fila de decisões", 8000);
    await trazerDecisao(ev, "Paula Aguiar");
    await ev(`document.querySelector('[data-testid="decisao-secundario"]').click()`);
    await dormir(600);
    await ev(`[...document.querySelectorAll('[data-testid="aluno-aguardando"] button')].find((b) => b.innerText.trim() === 'Recusar').click()`);
    confere(await esperarTexto("Recusar o cadastro de Paula", 4000), "recusar pede confirmação");
    await clicarTexto("Voltar", { seletor: "button" });
    await ev(`[...document.querySelectorAll('[data-testid="aluno-aguardando"] button')].find((b) => b.innerText.trim() === 'Presencial').click()`);
    await clicarTexto("Aprovar", { seletor: '[data-testid="aluno-aguardando"] button' });
    await dormir(900);
    confere(!(await ev(`/Paula Aguiar/.test(document.querySelector('[data-testid="decisao"]')?.innerText || '')`)), "aprovado, ele sai da fila");
    confere((await ev(`(async () => { const m = await ${demoModulo}; const a = m.demoAlunos.find((x) => x.id === 'demo-9'); return a.status + ':' + a.tipo; })()`)) === "ativo:presencial", "vira ativo com o atendimento escolhido");
    await foto("aprovar-3-depois");

    // Convidar alunos
    await ir(ev, "/treinador/convidar");
    confere(await esperarTexto("Cadastrar aluno e enviar o acesso", 8000), "Convidar alunos abre com o caminho padrão à vista");
    await ev(`document.querySelector('[data-testid="outras-formas"] button').click()`);
    confere(await esperarTexto("Seu código", 8000), "Outras formas de convidar mostra o código");
    confere((await ev(`document.querySelector('[data-testid="codigo-geral"]')?.innerText`)) === "K7M4QX2", "mostra o código do personal");
    await dormir(600);
    confere(await ev(`!!document.querySelector('[data-testid="qr-codigo"]')`), "e o QR code do link");
    confere(await ev(`[...document.querySelectorAll('button[role=switch]')].length`) === 3, "as três escolhas do personal estão na tela");
    await foto("convidar-1");
    await ev(`document.querySelector('button[role=switch][aria-label="Aprovar cada aluno antes de entrar"]').click()`);
    await dormir(500);
    confere(await temTexto("entra direto, sem esperar você"), "desligar a aprovação muda o texto");
    await ev(`document.querySelector('button[role=switch][aria-label="Aceitar cadastros com o código"]').click()`);
    await dormir(500);
    confere(await temTexto("Pausado: ninguém consegue usar agora"), "pausar o código avisa o personal");
    await ev(`document.querySelector('button[role=switch][aria-label="Aceitar cadastros com o código"]').click()`);
    await dormir(400);

    // trocar o código pede confirmação
    await clicarTexto("Gerar outro código", { seletor: "button" });
    confere(await esperarTexto("para de funcionar na hora", 4000), "trocar o código avisa que o antigo para de valer");
    await clicarTexto("Sim, trocar", { seletor: "button" });
    await dormir(600);
    confere((await ev(`document.querySelector('[data-testid="codigo-geral"]')?.innerText`)).length === 7, "o código novo tem 7 caracteres");

    // convite individual
    await ev(`(() => { const set = (el, v) => { const p = Object.getOwnPropertyDescriptor(el.constructor.prototype, 'value'); p.set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); };
      set(document.querySelector('#cv-nome'), 'Maria Souza'); set(document.querySelector('#cv-tel'), '(11) 97777-6666'); })()`);
    await clicarTexto("15 dias", { seletor: "button" });
    await clicarTexto("Criar convite", { seletor: "button" });
    await dormir(700);
    confere(await ev(`!!document.querySelector('[data-testid="convite-criado"]')`), "cria o convite individual");
    confere((await ev(`document.querySelector('[data-testid="convite-criado"]').innerText.toLowerCase()`)).includes("maria souza"), "com o nome da pessoa");
    confere(await ev(`[...document.querySelectorAll('[data-testid="convite-criado"] a')].some((a) => a.href.startsWith('https://wa.me/5511977776666') && decodeURIComponent(a.href).includes('/cadastro-aluno?codigo='))`), "e o WhatsApp dela já abre com o link do cadastro");
    await foto("convidar-2-convite");
    await clicarTexto("Cancelar", { seletor: "button" });
    await dormir(500);
    confere(await temTexto("Cancelado"), "cancelar o convite marca como cancelado");
    confere(await ev(`document.documentElement.scrollWidth <= window.innerWidth + 1`), "sem rolagem horizontal");

    // Combinados aponta para cá
    await ir(ev, "/treinador/regras");
    await esperarTexto("Regras e avisos automáticos", 6000);
    confere(!(await temTexto("Aluno novo se cadastra sozinho?")), "as escolhas do código moram só em Convidar alunos (as Regras não repetem)");

    // contato da página pública vira convite
    await ir(ev, "/treinador/negocio?pedidos=1");
    await esperarTexto("Pedidos de novos alunos", 8000);
    await dormir(600);
    await clicarTexto("Convidar para o app", { seletor: "button" });
    await dormir(700);
    confere(await ev(`!!document.querySelector('[data-testid="convite-do-contato"]')`), "contato da página: um toque gera o convite");
    confere(await ev(`[...document.querySelectorAll('[data-testid="convite-do-contato"] a')].some((a) => a.href.startsWith('https://wa.me/5511988887777'))`), "e abre o WhatsApp dele com o link");
    await foto("convidar-3-contato");
  });
  confere(erros.filter(ruido).length === 0, `sem erros de console${erros.filter(ruido).length ? ": " + erros.filter(ruido)[0] : ""}`);
}

console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo");
process.exit(falhas ? 1 : 0);
