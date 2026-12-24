// Vagas e lista de espera nos eventos da agenda (modo demonstração).
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-vagas.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);
const clicar = (ev, id) => ev(`document.querySelector('[data-testid="${id}"]')?.click()`);
const existe = (ev, id) => ev(`!!document.querySelector('[data-testid="${id}"]')`);
const texto = (ev, id) => ev(`document.querySelector('[data-testid="${id}"]')?.innerText || ''`);
const preencher = (ev, rotulo, valor) =>
  ev(`(() => { const el = document.querySelector('[aria-label="${rotulo}"]'); if (!el) return false; Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, ${JSON.stringify(valor)}); el.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);

// Da Agenda até o detalhe da Corrida em grupo (o Início do aluno não traz mais o próximo evento, ver A1).
async function abrirEvento({ ev, clicarTexto }, rota = "/aluno/agenda") {
  await ev(`history.pushState({}, '', '${rota}'); window.dispatchEvent(new PopStateEvent('popstate'))`);
  await dormir(1200);
  await clicarTexto("Eventos");
  await dormir(400);
  await ev(`[...document.querySelectorAll('[role=gridcell]')].find((c) => c.querySelectorAll('i').length > 0)?.click()`);
  await dormir(500);
  await clicarTexto("Corrida em grupo");
  await dormir(600);
}

console.log("Aluno: entrar na lista de espera, ver a posição e sair");
{
  const { erros } = await sessao(`${base}?demo=aluno&ir=/aluno&tema=escuro`, async (s) => {
    const { ev, esperarTexto, temTexto, foto } = s;
    await esperarTexto("Olá", 12000);
    await dormir(800);
    await abrirEvento(s);
    confere(await existe(ev, "vagas-evento"), "o evento com vagas mostra o bloco de vagas");
    confere((await texto(ev, "vagas-contagem")).includes("3 de 3 vagas") && (await texto(ev, "vagas-contagem")).includes("1 na espera"), "turma cheia: 3 de 3 vagas, 1 na espera");
    confere(await temTexto("Entrar na lista de espera"), "turma cheia oferece a lista de espera");
    confere(!(await temTexto("Lia Souza")) && !(await temTexto("Paulo Reis")), "o aluno não vê o nome de quem está na lista");
    await foto("vagas-aluno-cheio");
    await clicar(ev, "vagas-entrar");
    await dormir(900);
    confere(!(await existe(ev, "vagas-evento")), "depois de entrar, a tela fecha e recarrega");
    await clicarTexto2(s);
    confere((await texto(ev, "vagas-texto")).includes("posição 2"), "o aluno é o segundo da espera");
    confere(await existe(ev, "vagas-sair"), "aparece o botão de sair da lista");
    await foto("vagas-aluno-espera");
    await clicar(ev, "vagas-sair");
    await dormir(900);
    await clicarTexto2(s);
    confere(await existe(ev, "vagas-entrar"), "depois de sair, pode entrar de novo");
  });
  confere(erros.filter(ruido).length === 0, `sem erros de console${erros.filter(ruido).length ? ": " + erros.filter(ruido)[0] : ""}`);
}

// Reabre o detalhe do evento já na agenda (o dia continua escolhido).
async function clicarTexto2({ ev, clicarTexto }) {
  await clicarTexto("Corrida em grupo");
  await dormir(600);
}

console.log("Personal: ver a lista, remover alguém e mudar o limite");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador&tema=escuro`, async (s) => {
    const { ev, esperarTexto, temTexto, clicarTexto, foto } = s;
    await esperarTexto("Olá", 12000);
    await dormir(800);
    await abrirEvento(s, "/treinador/agenda");
    confere((await texto(ev, "vagas-contagem")).includes("3 de 3 vagas"), "o personal vê as vagas preenchidas");
    confere((await temTexto("Paulo Reis")) && (await temTexto("Lia Souza")) && (await temTexto("Na espera")), "e quem está confirmado e quem espera, com nome");
    await foto("vagas-personal");
    await ev(`document.querySelector('[aria-label="Remover Paulo Reis da lista"]').click()`);
    await dormir(900);
    confere((await texto(ev, "vagas-contagem")).includes("3 de 3 vagas") && !(await temTexto("Paulo Reis")), "remover libera a vaga e promove quem esperava (continua 3 de 3)");
    confere(!(await temTexto("Na espera")), "a espera ficou vazia");
    await preencher(ev, "Limite de vagas", "5");
    await dormir(200);
    await clicarTexto("Salvar limite");
    await dormir(900);
    await clicarTexto("Corrida em grupo");
    await dormir(600);
    confere((await texto(ev, "vagas-contagem")).includes("3 de 5 vagas"), "mudar o limite para 5 mostra 3 de 5");
    await preencher(ev, "Limite de vagas", "");
    await dormir(200);
    await clicarTexto("Salvar limite");
    await dormir(900);
    await clicarTexto("Corrida em grupo");
    await dormir(600);
    confere((await texto(ev, "vagas-contagem")).includes("Sem limite"), "limite vazio tira as vagas");
  });
  confere(erros.filter(ruido).length === 0, `sem erros de console${erros.filter(ruido).length ? ": " + erros.filter(ruido)[0] : ""}`);
}

console.log("Personal: o limite de vagas aparece ao marcar um evento e a regra da lista de espera nas regras");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/agenda&tema=escuro`, async ({ ev, clicarTexto, esperarTexto, temTexto }) => {
    await esperarTexto("Marcar", 12000);
    await clicarTexto("Marcar");
    await dormir(500);
    await clicar(ev, "marcar-evento");
    await dormir(500);
    confere(await existe(ev, "marcar-vagas"), "o formulário de evento pede o limite de vagas (opcional)");
    await ev(`history.pushState({}, "", "/treinador/combinados"); window.dispatchEvent(new PopStateEvent("popstate"))`);
    await dormir(1200);
    await clicarTexto("Treino, aula e eventos");
    await dormir(500);
    confere(await temTexto("Lista de espera nos eventos"), "Regras e combinados tem o liga/desliga da lista de espera");
  });
  confere(erros.filter(ruido).length === 0, `sem erros de console${erros.filter(ruido).length ? ": " + erros.filter(ruido)[0] : ""}`);
}

console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo");
process.exit(falhas ? 1 : 0);
