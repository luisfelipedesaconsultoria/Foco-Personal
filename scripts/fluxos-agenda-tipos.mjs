// Agenda com tipos (atendimento, aula avulsa, aula em grupo, avaliação física, evento, compromisso) e eventos na agenda e no início.
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-agenda-tipos.mjs [pasta-de-fotos]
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
const preencher = (ev, rotulo, valor) =>
  ev(`(() => { const el = document.querySelector('[aria-label="${rotulo}"]'); if (!el) return false; const proto = el.tagName === 'SELECT' ? HTMLSelectElement.prototype : el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype; Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, ${JSON.stringify(valor)}); el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`);

console.log("Personal: marcar por tipo");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/agenda&tema=escuro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    confere(await esperarTexto("Agenda", 12000), "agenda abre");
    await clicarTexto("Marcar");
    await dormir(600);
    confere(await temTexto("O que você quer marcar?"), "Marcar pergunta o que será marcado");
    for (const k of ["atendimento", "aula", "aula_grupo", "avaliacao", "evento", "outro"]) confere(await existe(ev, `marcar-${k}`), `opção ${k} na escolha`);
    await foto("marcar-escolha");

    // Avaliação física: pede o aluno
    await clicar(ev, "marcar-avaliacao");
    await dormir(500);
    confere(await existe(ev, "marcar-form-avaliacao"), "formulário de avaliação física abre");
    confere(!(await existe(ev, "marcar-semanal")), "avaliação não repete toda semana");
    await clicar(ev, "marcar-salvar");
    await dormir(500);
    confere(await temTexto("Escolha o aluno da avaliação"), "sem aluno, avisa em vez de salvar");
    await preencher(ev, "Aluno", "demo-1");
    await clicar(ev, "marcar-salvar");
    await dormir(900);
    confere(await temTexto("O aluno foi avisado"), "avaliação marcada com aviso ao aluno");

    // Evento para todos
    await clicarTexto("Marcar");
    await dormir(600);
    await clicar(ev, "marcar-evento");
    await dormir(500);
    confere((await temTexto("Para quem")) && (await temTexto("Todos os alunos")), "evento é para todos os alunos por padrão");
    confere(await temTexto("Corrida em grupo"), "ideias de evento aparecem");
    await foto("marcar-evento");
    await clicar(ev, "marcar-salvar");
    await dormir(500);
    confere(await temTexto("Dê um nome ao evento"), "evento pede nome");
    await clicarTexto("Workshop");
    await preencher(ev, "Local", "Studio Foco");
    await clicar(ev, "marcar-salvar");
    await dormir(900);
    confere(await temTexto("Os alunos foram avisados"), "evento salvo e todos avisados");

    // Compromisso do zero, só do personal
    await clicarTexto("Marcar");
    await dormir(600);
    await clicar(ev, "marcar-outro");
    await dormir(500);
    confere((await temTexto("Só eu")) && !(await existe(ev, "marcar-avisar")), "compromisso do zero começa só do personal, sem aviso");
    await preencher(ev, "Título", "Reunião com o nutricionista");
    await clicar(ev, "marcar-salvar");
    await dormir(900);
    confere(await temTexto("Marcado na agenda"), "compromisso salvo");
    await foto("agenda-depois");

    // Evento no calendário, com o filtro
    await clicarTexto("Eventos");
    await dormir(500);
    const dias = await ev(`[...document.querySelectorAll('[role=gridcell]')].filter((c) => c.querySelectorAll('i').length > 0).length`);
    confere(dias >= 1, `filtro Eventos mostra os dias com evento (${dias})`);
  });
  confere(erros.filter(ruido).length === 0, `sem erros de console${erros.filter(ruido).length ? ": " + erros.filter(ruido)[0] : ""}`);
}

console.log("Personal: evento no início e no calendário");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador&tema=escuro`, async ({ ev, esperarTexto, temTexto, clicarTexto, foto }) => {
    confere(await esperarTexto("Olá", 12000), "início do personal abre");
    await dormir(800);
    confere(await existe(ev, "proximos-eventos"), "início mostra os próximos eventos");
    confere(await temTexto("Corrida em grupo"), "com o evento de exemplo");
    await foto("inicio-eventos-personal");
    await ev(`document.querySelector('[data-testid="proximo-evento"]').click()`);
    await dormir(1200);
    confere((await ev(`location.pathname`)) === "/treinador/agenda", "tocar no evento abre a agenda");
    await clicarTexto("Eventos");
    await dormir(400);
    await ev(`[...document.querySelectorAll('[role=gridcell]')].find((c) => c.querySelectorAll('i').length > 0)?.click()`);
    await dormir(500);
    await clicarTexto("Corrida em grupo");
    await dormir(600);
    confere((await existe(ev, "detalhe-evento")) && (await temTexto("Parque Ibirapuera")) && (await temTexto("Apagar evento")), "toque no evento mostra local, descrição e apagar");
    await foto("evento-detalhe-personal");
  });
  confere(erros.filter(ruido).length === 0, `sem erros de console${erros.filter(ruido).length ? ": " + erros.filter(ruido)[0] : ""}`);
}

console.log("Aluno: evento no início e na agenda");
{
  const { erros } = await sessao(`${base}?demo=aluno&ir=/aluno&tema=escuro`, async ({ ev, esperarTexto, temTexto, clicarTexto, foto }) => {
    confere(await esperarTexto("Olá", 12000), "início do aluno abre");
    await dormir(800);
    confere((await existe(ev, "proximos-eventos")) && (await temTexto("Corrida em grupo")), "o aluno vê o evento do personal no início");
    await foto("inicio-eventos-aluno");
    await ev(`document.querySelector('[data-testid="proximo-evento"]').click()`);
    await dormir(1200);
    confere((await ev(`location.pathname`)) === "/aluno/agenda", "tocar abre a agenda do aluno");
    await clicarTexto("Eventos");
    await dormir(400);
    await ev(`[...document.querySelectorAll('[role=gridcell]')].find((c) => c.querySelectorAll('i').length > 0)?.click()`);
    await dormir(500);
    await clicarTexto("Corrida em grupo");
    await dormir(600);
    confere((await existe(ev, "detalhe-evento")) && (await temTexto("Parque Ibirapuera")) && (await temTexto("Traga água")), "detalhe do evento para o aluno");
    confere(!(await temTexto("Apagar evento")), "o aluno não apaga evento");
  });
  confere(erros.filter(ruido).length === 0, `sem erros de console${erros.filter(ruido).length ? ": " + erros.filter(ruido)[0] : ""}`);
}

console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo");
process.exit(falhas ? 1 : 0);
