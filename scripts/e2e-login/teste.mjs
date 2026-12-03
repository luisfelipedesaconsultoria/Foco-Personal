// Teste de login ponta a ponta no navegador, com o emulador de autenticação do Firebase e a rota
// REAL /api/me (ver README.md nesta pasta).
import { sessao, dormir } from "../edge.mjs";
const BASE = "http://localhost:5199";
let falhas = 0;
const confere = (nome, ok, det = "") => { console.log(`${ok ? "OK " : "FALHOU"}  ${nome}${det ? " — " + det : ""}`); if (!ok) falhas++; };
const post = async (url, corpo) => (await fetch(BASE + url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(corpo) })).json();
const claims = async (email) => (await fetch(`${BASE}/__claims?email=${encodeURIComponent(email)}`)).json();

const preencher = (ev, id, valor) => ev(`(() => { const e = document.getElementById(${JSON.stringify(id)}); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set; set.call(e, ${JSON.stringify(valor)}); e.dispatchEvent(new Event("input", { bubbles: true })); })()`);
const caminho = (ev) => ev("location.pathname");
async function esperarCaminho(ev, prefixo, ms = 12000) {
  const fim = Date.now() + ms;
  while (Date.now() < fim) { const c = await caminho(ev); if (c.startsWith(prefixo)) return c; await dormir(250); }
  return await caminho(ev);
}
async function entrarComSenha(h, email, senha) {
  await h.ev(`location.href = ${JSON.stringify(BASE + "/")}`);
  await dormir(2500);
  await preencher(h.ev, "login-email", email);
  await preencher(h.ev, "login-senha", senha);
  await h.clicarTexto("Entrar", { seletor: "button[type=submit]" });
}

// começa limpo: apaga as contas do emulador
await fetch("http://127.0.0.1:9099/emulator/v1/projects/demo-foco/accounts", { method: "DELETE" });

// ---------- A) Aluno que JÁ tem senha: entra pelo formulário (como o preenchimento automático faz) ----------
const emailA = "aluna@teste.com";
await post("/__criar", { email: emailA, senha: "SenhaForte123", aluno: true });
{
  const { saida } = await sessao(BASE + "/", async (h) => {
    const r = {};
    await entrarComSenha(h, emailA, "SenhaForte123");
    r.depoisDoLogin = await esperarCaminho(h.ev, "/aluno");
    await dormir(1500);
    r.depoisDoLogin2 = await caminho(h.ev);
    await h.foto("40-login-senha");
    // fechar e reabrir o app: recarrega a página
    await h.cmd("Page.reload");
    await dormir(5000);
    r.depoisDeRecarregar = await esperarCaminho(h.ev, "/aluno", 8000);
    await dormir(1200);
    r.depoisDeRecarregar2 = await caminho(h.ev);
    return r;
  });
  confere("A1. Login com e-mail e senha leva ao app (não à tela de criar senha)", saida.depoisDoLogin.startsWith("/aluno") && saida.depoisDoLogin2.startsWith("/aluno"), `${saida.depoisDoLogin} → ${saida.depoisDoLogin2}`);
  confere("A2. Continua conectado depois de recarregar", saida.depoisDeRecarregar.startsWith("/aluno") && saida.depoisDeRecarregar2.startsWith("/aluno"), `${saida.depoisDeRecarregar} → ${saida.depoisDeRecarregar2}`);
  const c = await claims(emailA);
  confere("A3. O servidor gravou que a conta já tem senha", c.senhaDefinida === true, JSON.stringify(c));
}
// Segundo aparelho / nova sessão: entra de novo só com a senha
{
  const { saida } = await sessao(BASE + "/", async (h) => {
    await entrarComSenha(h, emailA, "SenhaForte123");
    const c1 = await esperarCaminho(h.ev, "/aluno");
    await dormir(1500);
    return [c1, await caminho(h.ev)];
  });
  confere("A4. Em outro aparelho, o login por senha também vai direto ao app", saida[0].startsWith("/aluno") && saida[1].startsWith("/aluno"), saida.join(" → "));
}
// Senha errada não entra
{
  const { saida } = await sessao(BASE + "/", async (h) => {
    await entrarComSenha(h, emailA, "senha-errada");
    await dormir(3000);
    return [await caminho(h.ev), await h.temTexto("incorretos")];
  });
  confere("A5. Senha errada continua na tela de login com aviso", saida[0] === "/" && saida[1], saida.join(" | "));
}

// ---------- B) Primeiro acesso pelo link: cria a senha UMA vez ----------
const emailB = "nova@teste.com";
await post("/__criar", { email: emailB, aluno: true });
{
  const { saida } = await sessao(BASE + "/", async (h) => {
    const r = {};
    await dormir(1500);
    await preencher(h.ev, "login-email", emailB);
    await h.clicarTexto("Receber um link por e-mail");
    await dormir(2500);
    const lista = await (await fetch("http://127.0.0.1:9099/emulator/v1/projects/demo-foco/oobCodes")).json();
    const cod = lista.oobCodes.filter((o) => o.email === emailB && o.requestType === "EMAIL_SIGNIN").pop();
    r.temLink = !!cod;
    await h.cmd("Page.navigate", { url: cod.oobLink });
    r.noCriarSenha = await esperarCaminho(h.ev, "/definir-senha", 15000);
    await h.foto("41-criar-senha");
    await preencher(h.ev, "nova-senha", "OutraSenha456");
    await preencher(h.ev, "confirma-senha", "OutraSenha456");
    await h.clicarTexto("Salvar e entrar");
    await dormir(4000);
    r.depoisDeSalvar = await caminho(h.ev);
    // recarrega: não pode voltar à tela de criar senha
    await h.cmd("Page.reload");
    await dormir(5000);
    r.depoisDeRecarregar = await caminho(h.ev);
    return r;
  });
  confere("B1. Link do primeiro acesso leva à tela de criar senha", saida.temLink && saida.noCriarSenha.startsWith("/definir-senha"), saida.noCriarSenha);
  confere("B2. Depois de salvar a senha, sai da tela de criar senha", !saida.depoisDeSalvar.startsWith("/definir-senha"), saida.depoisDeSalvar);
  confere("B3. Recarregar não volta a pedir senha", !saida.depoisDeRecarregar.startsWith("/definir-senha") && saida.depoisDeRecarregar !== "/", saida.depoisDeRecarregar);
  const c = await claims(emailB);
  confere("B4. A senha criada ficou registrada", c.senhaDefinida === true, JSON.stringify(c));
}
{
  const { saida } = await sessao(BASE + "/", async (h) => {
    await entrarComSenha(h, emailB, "OutraSenha456");
    const c1 = await esperarCaminho(h.ev, "/aluno");
    await dormir(1500);
    return [c1, await caminho(h.ev)];
  });
  confere("B5. Entrando depois com a senha nova: vai direto ao app", saida[0].startsWith("/aluno") && saida[1].startsWith("/aluno"), saida.join(" → "));
}
// ---------- C) Preenchimento automático que NÃO avisa o React (iPhone / Google) ----------
{
  const { saida } = await sessao(BASE + "/", async (h) => {
    await dormir(2000);
    // coloca o valor direto, sem disparar evento de digitação
    await h.ev(`(() => { document.getElementById("login-email").value = ${JSON.stringify(emailA)}; document.getElementById("login-senha").value = "SenhaForte123"; })()`);
    await h.clicarTexto("Entrar", { seletor: "button[type=submit]" });
    const c1 = await esperarCaminho(h.ev, "/aluno");
    await dormir(1500);
    return [c1, await caminho(h.ev)];
  });
  confere("C1. Login com campos preenchidos automaticamente (sem evento de digitação)", saida[0].startsWith("/aluno") && saida[1].startsWith("/aluno"), saida.join(" → "));
}

// ---------- D) Falha passageira do servidor não derruba a sessão ----------
{
  const { saida } = await sessao(BASE + "/", async (h) => {
    await dormir(1500);
    await post("/__falhar", { n: 2 }); // as duas primeiras consultas de perfil falham (503)
    await entrarComSenha(h, emailA, "SenhaForte123");
    const c1 = await esperarCaminho(h.ev, "/aluno", 20000);
    await dormir(1500);
    return [c1, await caminho(h.ev)];
  });
  confere("D1. Duas falhas seguidas do servidor: ainda entra (tenta de novo sozinho)", saida[0].startsWith("/aluno") && saida[1].startsWith("/aluno"), saida.join(" → "));
}
{
  const { saida } = await sessao(BASE + "/", async (h) => {
    await dormir(1500);
    await post("/__falhar", { n: 3 }); // as três tentativas falham
    await entrarComSenha(h, emailA, "SenhaForte123");
    await dormir(9000);
    const r = { caminho: await caminho(h.ev), botao: await h.temTexto("Tentar de novo"), aviso: await h.temTexto("Não foi possível carregar") };
    await h.clicarTexto("Tentar de novo");
    r.depois = await esperarCaminho(h.ev, "/aluno", 12000);
    return r;
  });
  confere("D2. Servidor fora do ar: continua conectado e oferece 'Tentar de novo'", saida.caminho === "/" && saida.botao && saida.aviso, JSON.stringify({ caminho: saida.caminho, botao: saida.botao }));
  confere("D3. 'Tentar de novo' entra quando o servidor volta", saida.depois.startsWith("/aluno"), saida.depois);
}

// ---------- E) Treinador se cadastra sozinho em /comecar (sem convite) ----------
const emailE = "personal@teste.com";
{
  const { saida } = await sessao(BASE + "/comecar", async (h) => {
    const r = {};
    await dormir(3000);
    r.planos = (await h.temTexto("Essencial")) && (await h.temTexto("Completo")) && (await h.temTexto("Teste grátis por 7 dias"));
    await h.clicarTexto("Essencial", { seletor: "button[role=radio]" });
    await preencher(h.ev, "cad-nome", "Rafa Personal");
    await preencher(h.ev, "cad-email", emailE);
    await preencher(h.ev, "cad-senha", "SenhaForte123");
    // sem aceitar a política: não cria a conta
    await h.clicarTexto("Começar meu teste", { seletor: "button[type=submit]" });
    await dormir(1500);
    r.semAceite = (await caminho(h.ev)) === "/comecar" && (await h.temTexto("Aceite a política"));
    await h.ev(`document.querySelector("input[type=checkbox]").click()`);
    await h.clicarTexto("Começar meu teste", { seletor: "button[type=submit]" });
    r.depoisDeCriar = await esperarCaminho(h.ev, "/boas-vindas", 15000);
    await h.foto("50-cadastro-boas-vindas");
    await h.clicarTexto("Fazer isso depois");
    r.noPainel = await esperarCaminho(h.ev, "/treinador", 10000);
    await dormir(1500);
    r.painel2 = await caminho(h.ev);
    await h.cmd("Page.reload");
    await dormir(5000);
    r.depoisDeRecarregar = await esperarCaminho(h.ev, "/treinador", 8000);
    return r;
  });
  confere("E1. A página pública mostra os dois planos e os 7 dias de teste", saida.planos);
  confere("E2. Sem aceitar a política, a conta não é criada", saida.semAceite);
  confere("E3. Cadastro cria a conta, entra sozinho e abre as boas-vindas (sem tela de criar senha)", saida.depoisDeCriar.startsWith("/boas-vindas"), saida.depoisDeCriar);
  confere("E4. Depois chega ao painel do treinador e continua conectado ao recarregar", saida.noPainel.startsWith("/treinador") && saida.painel2.startsWith("/treinador") && saida.depoisDeRecarregar.startsWith("/treinador"), [saida.noPainel, saida.painel2, saida.depoisDeRecarregar].join(" → "));
  const c = await claims(emailE);
  confere("E5. O servidor gravou papel de treinador e senha definida", c.papel === "treinador" && c.senhaDefinida === true, JSON.stringify(c));
  const t = await (await fetch(BASE + "/__treinador?email=" + encodeURIComponent(emailE))).json();
  const dias = (new Date(t.trial_termina_em).getTime() - Date.now()) / 86400000;
  confere("E6. Plano 'trial' de 7 dias com o plano escolhido registrado", t.plano === "trial" && dias > 6.9 && dias < 7.1 && t.plano_escolhido === "essencial" && t.origem === "cadastro", JSON.stringify({ plano: t.plano, dias: dias.toFixed(2), escolhido: t.plano_escolhido }));
}
{
  const { saida } = await sessao(BASE + "/comecar", async (h) => {
    await dormir(3000);
    await preencher(h.ev, "cad-nome", "Outra Pessoa");
    await preencher(h.ev, "cad-email", emailE);
    await preencher(h.ev, "cad-senha", "OutraSenha123");
    await h.ev(`document.querySelector("input[type=checkbox]").click()`);
    await h.clicarTexto("Começar meu teste", { seletor: "button[type=submit]" });
    await dormir(3000);
    return { caminho: await caminho(h.ev), aviso: await h.temTexto("Já existe uma conta") };
  });
  confere("E7. E-mail já cadastrado: avisa e não cria outra conta", saida.caminho === "/comecar" && saida.aviso, JSON.stringify(saida));
}

console.log(falhas ? `RESULTADO: ${falhas} falha(s)` : "RESULTADO: tudo ok");
process.exit(falhas ? 1 : 0);
