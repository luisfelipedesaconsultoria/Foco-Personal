// Primeiro acesso: o aluno entra direto pelo site, digita o e-mail e o sistema acha o pré-cadastro e deixa concluir.
// A API é simulada na própria página.
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-primeiro-acesso.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube|auth\//i.test(e);
const definir = (ev, seletor, valor) =>
  ev(`(() => { const el = document.querySelector(${JSON.stringify(seletor)}); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, ${JSON.stringify(valor)}); el.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
// "Primeira vez aqui?" abre uma folha; o caminho do pré-cadastro é o primeiro botão dela.
const abrirPrimeiroAcesso = async (ev) => {
  await clicar(ev, '[data-testid="primeira-vez"]');
  await dormir(450);
  await clicar(ev, '[data-testid="primeiro-acesso"]');
};
const clicar = (ev, seletor) => ev(`(() => { const el = document.querySelector(${JSON.stringify(seletor)}); if (!el) return false; el.click(); return true; })()`);

const simular = `(() => {
  window.__consultas = []; window.__enviados = [];
  const orig = window.fetch.bind(window);
  window.fetch = async (url, op) => {
    const u = String(url);
    if (!u.startsWith('/api/cadastro-aluno')) return orig(url, op);
    const corpo = JSON.parse(op.body);
    if (u.includes('acao=pre')) {
      window.__consultas.push(corpo.email);
      if (corpo.email === 'convidada@exemplo.com') return new Response(JSON.stringify({ encontrado: true, personal: { nome: 'Ana Souza', marca: 'Ana Fit' }, pedeTelefone: true }), { status: 200 });
      return new Response(JSON.stringify({ error: 'Não encontramos um pré-cadastro com este e-mail. Se você já criou sua senha, é só entrar; se não, peça o código ao seu personal.' }), { status: 404 });
    }
    window.__enviados.push(corpo);
    return new Response(JSON.stringify({ success: true, aguardando: false, preCadastro: true, personal: { nome: 'Ana Souza', marca: 'Ana Fit' } }), { status: 200 });
  };
})()`;

console.log("Entrada pelo site: e-mail com pré-cadastro → concluir o cadastro sem código");
{
  const { erros } = await sessao(`${base}?tema=escuro`, async ({ ev, esperarTexto, temTexto, foto }) => {
    await esperarTexto("Primeira vez aqui?", 12000);
    await ev(simular);
    confere(await ev(`!!document.querySelector('[data-testid="primeira-vez"]')`), "a tela de entrada tem 'Primeira vez aqui?'");

    // sem e-mail
    await abrirPrimeiroAcesso(ev);
    await dormir(300);
    confere(await temTexto("Digite seu e-mail acima"), "sem e-mail, pede para digitar");

    // e-mail sem pré-cadastro
    await definir(ev, "#login-email", "ninguem@exemplo.com");
    await abrirPrimeiroAcesso(ev);
    await dormir(500);
    confere(await temTexto("Não encontramos um pré-cadastro"), "e-mail sem pré-cadastro: avisa e manda pedir o código");

    // e-mail com pré-cadastro: lido ao tocar em Primeiro acesso
    await definir(ev, "#login-email", "convidada@exemplo.com");
    await abrirPrimeiroAcesso(ev);
    await dormir(500);
    confere(await ev(`!!document.querySelector('[data-testid="pre-cadastro-achado"]')`), "achou o pré-cadastro e mostra o aviso");
    confere((await temTexto("Encontramos seu cadastro")) && (await temTexto("Ana Fit")), "mostra o personal que cadastrou");
    confere(!(await temTexto("Não encontramos um pré-cadastro")), "o erro anterior sai da tela");
    await foto("primeiro-acesso-achou");

    // trocar o e-mail esconde o aviso
    await definir(ev, "#login-email", "convidada@exemplo.co");
    await dormir(200);
    confere(!(await ev(`!!document.querySelector('[data-testid="pre-cadastro-achado"]')`)), "mudar o e-mail esconde o aviso");

    // só o e-mail + Entrar também confere
    await definir(ev, "#login-email", "convidada@exemplo.com");
    await ev(`document.querySelector('form button[type=submit]').click()`);
    await dormir(600);
    confere(await ev(`!!document.querySelector('[data-testid="pre-cadastro-achado"]')`), "digitar só o e-mail e tocar em Entrar também acha o pré-cadastro");
    const consultas = await ev(`window.__consultas`);
    confere(consultas.every((c) => c === c.toLowerCase()), "o e-mail vai em minúsculas");

    await clicar(ev, '[data-testid="concluir-meu-cadastro"]');
    await dormir(700);
    confere((await ev(`location.pathname`)) === "/cadastro-aluno", "Concluir meu cadastro abre a tela de conclusão");
    confere(!(await ev(`location.search`)) && !(await ev(`location.href`)).includes("convidada"), "o e-mail não vai na URL");
    confere((await temTexto("Concluir meu cadastro")) && (await temTexto("Ana Fit")), "mostra o personal e o título certo");
    confere(!(await ev(`!!document.querySelector('#cad-codigo')`)) && !(await ev(`!!document.querySelector('input[name=nome]')`)), "não pede código nem nome");
    confere((await ev(`document.querySelector('input[name=username]').value`)) === "convidada@exemplo.com" && (await ev(`document.querySelector('input[name=username]').readOnly`)), "o e-mail vem preenchido e travado");
    await foto("primeiro-acesso-concluir");

    // validações
    await ev(`document.querySelector('[data-testid="cadastro-aluno"] form button[type=submit]').click()`);
    await dormir(300);
    confere(await temTexto("Digite seu WhatsApp"), "pede o WhatsApp");
    await definir(ev, 'input[name=telefone]', "11988887777");
    await definir(ev, 'input[name=password]', "senha-forte-1");
    await ev(`document.querySelector('[data-testid="cadastro-aluno"] form button[type=submit]').click()`);
    await dormir(300);
    confere(await temTexto("Aceite a política de privacidade"), "pede o aceite da política");
    await ev(`document.querySelector('[data-testid="cadastro-aluno"] input[type=checkbox]').click()`);
    await ev(`document.querySelector('[data-testid="cadastro-aluno"] form button[type=submit]').click()`);
    await dormir(900);
    const env = await ev(`window.__enviados`);
    confere(env.length === 1 && env[0].porEmail === true && !("codigo" in env[0]) && env[0].email === "convidada@exemplo.com" && env[0].senha === "senha-forte-1" && env[0].aceito === true && env[0].site === "", "envia pelo e-mail, sem código, com senha, aceite e o campo-isca vazio");
  });
  confere(erros.filter(ruido).length === 0, `sem erros de console${erros.filter(ruido).length ? ": " + erros.filter(ruido)[0] : ""}`);
}

console.log("Login que falha também oferece concluir (quem ainda não criou a senha)");
{
  const { erros } = await sessao(`${base}?tema=escuro`, async ({ ev, esperarTexto, temTexto }) => {
    await esperarTexto("Primeira vez aqui?", 12000);
    await ev(simular);
    await definir(ev, "#login-email", "convidada@exemplo.com");
    await definir(ev, "#login-senha", "qualquer-senha-1");
    await ev(`document.querySelector('form button[type=submit]').click()`);
    await dormir(2500);
    confere(await ev(`!!document.querySelector('[data-testid="pre-cadastro-achado"]')`), "senha errada com e-mail pré-cadastrado: oferece concluir o cadastro");
    confere(!(await ev(`!!document.querySelector('[role=alert]')`)), "sem mensagem de erro por cima");
    await definir(ev, "#login-email", "outra@exemplo.com");
    await definir(ev, "#login-senha", "qualquer-senha-1");
    await ev(`document.querySelector('form button[type=submit]').click()`);
    await dormir(2500);
    confere(!(await ev(`!!document.querySelector('[data-testid="pre-cadastro-achado"]')`)) && (await ev(`!!document.querySelector('[role=alert]')`)), "e-mail sem pré-cadastro: segue o erro normal do login");
  });
  confere(erros.filter(ruido).length === 0, `sem erros de console${erros.filter(ruido).length ? ": " + erros.filter(ruido)[0] : ""}`);
}

console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo");
process.exit(falhas ? 1 : 0);
