// Cadastrar aluno (um botão, senha provisória), reenviar o acesso e excluir aluno, no modo demonstração.
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-cadastro-excluir.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);
const digitar = (ev, seletor, valor) =>
  ev(`(() => { const el = document.querySelector(${JSON.stringify(seletor)}); Object.getOwnPropertyDescriptor(el.tagName === 'SELECT' ? HTMLSelectElement.prototype : HTMLInputElement.prototype, 'value').set.call(el, ${JSON.stringify(valor)}); el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); return true; })()`);
const clicar = (ev, seletor) => ev(`(() => { const el = document.querySelector(${JSON.stringify(seletor)}); if (!el) return false; el.click(); return true; })()`);
const novo = `${base}?demo=treinador&ir=/treinador/alunos/novo&tema=escuro`;

console.log("Cadastrar aluno: um botão, valida os campos e entrega o acesso com senha provisória");
{
  const { erros } = await sessao(novo, async ({ ev, esperarTexto, temTexto, foto }) => {
    confere(await esperarTexto("Cadastrar aluno", 12000), "abre a tela Cadastrar aluno");
    confere(/^cadastrar aluno$/i.test((await ev(`document.querySelector('[data-testid="concluir-cadastro"]')?.innerText`)) || ""), "tem um único botão: Cadastrar aluno");
    confere(!(await ev(`!!document.querySelector('[data-testid="cadastrar-e-gerar-link"]')`)), "sem segundo botão de link para escolher");
    await foto("cadastrar-aluno");

    await clicar(ev, '[data-testid="concluir-cadastro"]');
    await dormir(300);
    confere(await temTexto("Digite o nome completo do aluno"), "vazio: pede o nome");
    await digitar(ev, 'input[name="nome"]', "Carla Mendes");
    await digitar(ev, 'input[name="email"]', "carla-sem-arroba");
    await clicar(ev, '[data-testid="concluir-cadastro"]');
    await dormir(300);
    confere(await temTexto("não parece certo"), "e-mail inválido: avisa na tela");

    await digitar(ev, 'input[name="email"]', "carla@exemplo.com");
    await digitar(ev, 'input[name="telefone"]', "(11) 98888-7777");
    await clicar(ev, '[data-testid="concluir-cadastro"]');
    await dormir(900);
    confere(await ev(`!!document.querySelector('[data-testid="aluno-cadastrado"]')`), "um clique cadastra e mostra o acesso");
    confere((await temTexto("Aluno cadastrado")) && (await temTexto("Carla Mendes")), "mostra 'Aluno cadastrado' com o nome");
    confere(/^[A-Z2-9]{4}-[A-Z2-9]{4}$/.test(String(await ev(`document.querySelector('[data-testid="acesso-senha"]')?.innerText || ''`)).trim()), "mostra a senha provisória em destaque");
    confere((await ev(`document.querySelector('[data-testid="acesso-email"]')?.innerText`)) === "carla@exemplo.com", "e o e-mail dele");
    confere(await temTexto("Enviar pelo WhatsApp"), "com o botão de enviar pelo WhatsApp");
    const zap = await ev(`decodeURIComponent(document.querySelector('[data-testid="enviar-whatsapp"]').closest('a').href)`);
    confere(/wa\.me\/5511988887777\?text=/.test(zap) && /carla@exemplo\.com/.test(zap) && /K7M2-9QXA/.test(zap), "a mensagem pronta vai para o número dele, com e-mail e senha");
    await foto("aluno-cadastrado");
    confere(/Definir a mensalidade/.test(await ev(`document.querySelector('[data-testid="proximo-passo"]')?.innerText || ""`)), "o primeiro próximo passo é definir a mensalidade");
    confere((await ev(`document.querySelectorAll('[data-testid="proximo-passo"]').length`)) === 1, "só um próximo passo por vez");
    await clicar(ev, '[data-testid="proximo-passo-pular"]');
    await dormir(300);
    confere(/Montar o primeiro treino/.test(await ev(`document.querySelector('[data-testid="proximo-passo"]')?.innerText || ""`)), "deixar para depois passa para o treino");
    await foto("aluno-cadastrado-treino");

    await clicar(ev, '[data-testid="gerar-link-depois"]');
    await dormir(900);
    const linkNaTela = await ev(`document.querySelector('[data-testid="aluno-cadastrado"] .break-all')?.innerText || ''`);
    confere(/\/confirmando/.test(linkNaTela), "quem prefere link gera na hora, no mesmo lugar");
    await foto("aluno-link");

    await clicar(ev, '[data-testid="ver-aluno-cadastrado"]');
    await dormir(900);
    confere(/\/treinador\/alunos\/demo-novo-/.test(await ev(`location.pathname`)), "Ver o aluno abre a ficha dele");
    confere((await temTexto("Carla Mendes")) && (await temTexto("Convite enviado")), "a ficha mostra 'Convite enviado'");
  });
  confere(erros.filter(ruido).length === 0, `sem erros de console${erros.filter(ruido).length ? ": " + erros.filter(ruido)[0] : ""}`);
}

console.log("Cadastrar outro aluno volta ao formulário limpo");
{
  const { erros } = await sessao(novo, async ({ ev, esperarTexto }) => {
    await esperarTexto("Cadastrar aluno", 12000);
    await digitar(ev, 'input[name="nome"]', "Rui Barbosa");
    await digitar(ev, 'input[name="email"]', "rui@exemplo.com");
    await clicar(ev, '[data-testid="concluir-cadastro"]');
    await dormir(900);
    confere(await ev(`!!document.querySelector('[data-testid="acesso-senha"]')`), "a senha provisória aparece logo depois de cadastrar");
    await clicar(ev, '[data-testid="cadastrar-outro"]');
    await dormir(400);
    confere(await ev(`!!document.querySelector('[data-testid="cadastrar-aluno"]') && document.querySelector('input[name="nome"]').value === ''`), "Cadastrar outro volta ao formulário limpo");
  });
  confere(erros.filter(ruido).length === 0, "sem erros de console");
}

console.log("Reenviar o acesso pela ficha de quem ainda não entrou");
{
  const { erros } = await sessao(novo, async ({ ev, esperarTexto, temTexto }) => {
    await esperarTexto("Cadastrar aluno", 12000);
    await digitar(ev, 'input[name="nome"]', "Vera Lima");
    await digitar(ev, 'input[name="email"]', "vera@exemplo.com");
    await clicar(ev, '[data-testid="concluir-cadastro"]');
    await dormir(700);
    await clicar(ev, '[data-testid="ver-aluno-cadastrado"]');
    await dormir(900);
    await clicar(ev, '[data-testid="reenviar-acesso"]');
    await dormir(700);
    confere(await ev(`!!document.querySelector('[data-testid="acesso-senha"]')`), "Reenviar acesso mostra a senha provisória na ficha");
    confere(await temTexto("Acesso do aluno"), "no painel 'Acesso do aluno'");
  });
  confere(erros.filter(ruido).length === 0, "sem erros de console");
}

console.log("Excluir cadastro (quem ainda não entrou) e excluir aluno (confirmação forte)");
{
  const { erros } = await sessao(novo, async ({ ev, esperarTexto, temTexto, foto }) => {
    await esperarTexto("Cadastrar aluno", 12000);
    await digitar(ev, 'input[name="nome"]', "Paulo Teste");
    await digitar(ev, 'input[name="email"]', "paulo@exemplo.com");
    await clicar(ev, '[data-testid="concluir-cadastro"]');
    await dormir(700);
    await clicar(ev, '[data-testid="ver-aluno-cadastrado"]');
    await dormir(900);

    // pré-cadastro: "Excluir cadastro", sem digitar nada
    confere(await ev(`!!document.querySelector('[data-testid="excluir-cadastro"]')`), "quem ainda não entrou tem 'Excluir cadastro'");
    await clicar(ev, '[data-testid="excluir-cadastro"]');
    await dormir(400);
    confere((await temTexto("não há treinos nem dados para perder")) && !(await ev(`!!document.querySelector('input[aria-label="Digite EXCLUIR para confirmar"]')`)), "explica o que acontece e não pede para digitar");
    await foto("excluir-cadastro");
    await clicar(ev, '[data-testid="confirmar-excluir"]');
    await dormir(1000);
    confere((await ev(`location.pathname`)) === "/treinador/alunos", "depois de excluir volta para a lista de alunos");
    confere(!(await temTexto("Paulo Teste")), "o aluno sumiu da lista");

    // aluno ativo: confirmação forte
    await ev(`history.pushState({}, '', '/treinador/alunos/demo-2'); dispatchEvent(new PopStateEvent('popstate'))`);
    await dormir(900);
    await clicar(ev, '[data-testid="excluir-aluno"]');
    await dormir(400);
    confere((await temTexto("Não dá para desfazer")) && (await temTexto("Inativar aluno")), "aluno ativo: avisa que não tem volta e sugere Inativar");
    confere(await ev(`document.querySelector('[data-testid="confirmar-excluir"]').disabled`), "o botão fica travado até digitar EXCLUIR");
    await digitar(ev, 'input[aria-label="Digite EXCLUIR para confirmar"]', "excluir");
    await dormir(200);
    confere(!(await ev(`document.querySelector('[data-testid="confirmar-excluir"]').disabled`)), "digitando EXCLUIR o botão libera");
    await foto("excluir-aluno");
    await clicar(ev, '[data-testid="confirmar-excluir"]');
    await dormir(1000);
    confere((await ev(`location.pathname`)) === "/treinador/alunos" && !(await temTexto("João Pedro")), "aluno excluído some da lista");
  });
  confere(erros.filter(ruido).length === 0, `sem erros de console${erros.filter(ruido).length ? ": " + erros.filter(ruido)[0] : ""}`);
}

console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo");
process.exit(falhas ? 1 : 0);
