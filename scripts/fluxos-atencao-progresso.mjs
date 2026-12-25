// Radar de Atenção, avisos de cuidado, prova de progresso e aceite dos combinados (modo demonstração).
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-atencao-progresso.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);
const caminho = (ev) => ev(`location.pathname`);
const interruptor = (ev, rotulo) => ev(`document.querySelector('button[role="switch"][aria-label=${JSON.stringify(rotulo)}]')?.getAttribute('aria-checked')`);
const clicaRotulo = (ev, rotulo) => ev(`(() => { const e = document.querySelector('[aria-label=${JSON.stringify(rotulo)}]'); if (!e) return false; e.click(); return true; })()`);

console.log("Personal: Atenção com novos motivos e avisos de cuidado");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/atencao&tema=escuro`, async ({ abrirRecolhidos, ev, esperarTexto, temTexto, foto }) => {
    await esperarTexto("Mensalidade atrasada há", 12000);
    confere(await temTexto("faltas"), "mostra o motivo de faltas seguidas");
    confere(await temTexto("check-in"), "mostra o motivo de parou o check-in");
    confere(await temTexto("Último contato") || (await temTexto("contato")), "mostra quando foi o último contato");
    confere(await temTexto("Cuidar dos alunos"), "seção de avisos de cuidado");
    confere((await temTexto("Aniversário hoje")) && (await temTexto("Voltou a treinar")), "sugestões de aniversário e retorno");
    await foto("atencao-radar-cuidado");

    confere(await clicaRotulo(ev, "Enviar aviso de cuidado para Rebeca Vaz"), "enviar o aviso de aniversário pelo app");
    await dormir(900);
    confere(!(await temTexto("Aniversário hoje")), "a sugestão enviada sai da lista");
    confere(await clicaRotulo(ev, "Dispensar sugestão para João Pedro"), "dispensar a sugestão de retorno");
    await dormir(900);
    confere(!(await temTexto("Voltou a treinar")), "a sugestão dispensada sai da lista");
  });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Personal: regras do radar, cuidado e aceite");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/combinados&tema=escuro`, async ({ abrirRecolhidos, ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    await esperarTexto("Quem aparece em Atenção", 12000);
    await abrirRecolhidos();
    for (const t of ["Avisos de cuidado", "Confirmar os combinados", "Guarda dos vídeos de correção"]) confere(await temTexto(t), `tela: ${t}`);
    await ev(`[...document.querySelectorAll('[aria-label="Guardar o vídeo por"] button')].find((b) => b.innerText.includes('30 dias')).click()`);
    await dormir(600);
    confere(await temTexto("Vídeos de correção guardados por 30 dias."), "o personal escolhe o prazo de guarda dos vídeos");
    await foto("regras-atencao-cuidado");
    confere(await interruptor(ev, "Pedir que o aluno confirme os combinados"), "o interruptor do aceite existe");
    const antes = await interruptor(ev, "Pedir que o aluno confirme os combinados");
    await ev(`document.querySelector('button[role="switch"][aria-label="Pedir que o aluno confirme os combinados"]').click()`);
    await dormir(700);
    confere((await interruptor(ev, "Pedir que o aluno confirme os combinados")) !== antes, "o personal liga/desliga o aceite");
  });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Personal: exceções do aluno e prova de progresso");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/alunos/demo-1?aba=combinados")}&tema=escuro`, async ({ abrirRecolhidos, ev, esperarTexto, temTexto, foto }) => {
    await esperarTexto("Lista Atenção para ele", 12000);
    for (const t of ["Avisos de cuidado", "Confirmação dos combinados"]) confere(await temTexto(t), `aba Combinados: ${t}`);
    await foto("combinados-aluno-aceite");
  });
  confere(!erros.some(ruido), "sem erros de console");
}
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/alunos/demo-1?aba=evolucao")}&tema=escuro`, async ({ abrirRecolhidos, ev, esperarTexto, temTexto, foto }) => {
    await esperarTexto("Desde o início", 12000);
    confere(await ev(`!!document.querySelector('[data-testid="destaque-progresso"]')`), "frase de destaque da evolução");
    confere((await temTexto("Cargas")) || (await temTexto("Supino")), "cargas na prova de progresso");
    confere(await temTexto("Revisar e enviar o relatório de Rebeca"), "botão que leva ao relatório de resultados (a revisão antes de enviar)");
    await foto("progresso-personal");
  });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Aluno: progresso e aceite dos combinados");
{
  const { erros } = await sessao(`${base}?demo=aluno&ir=/aluno&tema=escuro`, async ({ abrirRecolhidos, ev, esperarTexto, temTexto, foto }) => {
    await esperarTexto("Confirme os combinados", 12000);
    confere(await ev(`!!document.querySelector('[data-testid="faixa-aceite"]')`), "faixa de aceite no início");
    await foto("aluno-faixa-aceite");
    await ev(`document.querySelector('[data-testid="faixa-aceite"]').click()`);
    await dormir(1200);
    confere((await caminho(ev)) === "/aluno/perfil", "a faixa leva para a Conta");
    confere(await temTexto("Combinados com seu personal"), "seção de combinados");
    confere(await ev(`!!document.querySelector('[data-testid="bloco-aceite"]')`), "bloco de confirmação");
    await foto("aluno-aceite");
    await ev(`[...document.querySelectorAll('button')].find((b) => b.innerText.toLowerCase().includes('li e concordo')).click()`);
    await dormir(1000);
    confere(await temTexto("Confirmado em"), "mostra a data da confirmação");
    confere(!(await temTexto("Li e concordo")), "o botão some depois de confirmar");
  });
  confere(!erros.some(ruido), "sem erros de console");
}
{
  const { erros } = await sessao(`${base}?demo=aluno&ir=/aluno/avaliacao&tema=escuro`, async ({ abrirRecolhidos, ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    await esperarTexto("Desde o início", 12000);
    confere(await ev(`!!document.querySelector('[data-testid="destaque-progresso"]')`), "a aba Progresso abre primeiro, com a frase de destaque");
    confere(await temTexto("Cargas"), "cargas da prova de progresso");
    confere(await temTexto("Compartilhar minha evolução"), "botão de compartilhar a evolução");
    await clicarTexto("Compartilhar minha evolução", { seletor: "button" });
    await esperarTexto("Compartilhar ou salvar", 8000);
    confere(await ev(`!!document.querySelector('img[alt="Prévia da imagem para compartilhar"]')`) || (await temTexto("Mostrar peso, medidas e valores")), "abre a prévia do cartão com a escolha de mostrar ou ocultar valores");
    await foto("progresso-compartilhar");
  });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo");
process.exit(falhas ? 1 : 0);
