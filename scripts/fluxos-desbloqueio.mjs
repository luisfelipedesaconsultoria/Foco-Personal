// Nunca bloquear quem pagou (modo demonstração): o aluno avisa que pagou mesmo sem chave Pix cadastrada, e o personal pode
// recusar um aviso que não encontrou no banco; a liberação provisória é escolha do personal.
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-desbloqueio.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);

for (const tema of ["escuro", "claro"]) {
  console.log(`Aluno: avisar que pagou (tema ${tema})`);
  let r = await sessao(`${base}?demo=aluno&ir=/aluno/pagamentos&tema=${tema}`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    confere(await esperarTexto("Pagamentos", 12000), "Pagamentos abre");
    confere(await temTexto("Pagar mensalidade"), "sem chave Pix, o aluno ainda consegue avisar que pagou");
    confere(await temTexto("quando pagar, é só avisar aqui"), "explica o que fazer sem a chave Pix");
    await clicarTexto("Pagar mensalidade", { seletor: "button" });
    await dormir(500);
    confere(await ev(`!!document.querySelector('[role="dialog"]')`), "abre a folha do aviso");
    confere(!(await ev(`!!document.querySelector('[data-testid="pix-pagamento"]')`)), "sem chave não mostra QR nem copia e cola");
    const alvo = await ev(`(() => { const b = [...document.querySelectorAll('[role="dialog"] button')].find((x) => /Já paguei, avisar/.test(x.innerText)); if (!b) return 0; return Math.round(b.getBoundingClientRect().height); })()`);
    confere(alvo >= 44, `botão do aviso com ${alvo}px`);
    await foto(`desbloqueio-aluno-${tema}`);
    await ev(`[...document.querySelectorAll('[role="dialog"] button')].find((x) => /Já paguei, avisar/.test(x.innerText)).click()`);
    await dormir(700);
    confere(await temTexto("Aviso enviado"), "o aviso confirma o envio");
    const lateral = await ev(`document.documentElement.scrollWidth > document.documentElement.clientWidth + 1`);
    confere(!lateral, "sem rolagem lateral");
  });
  confere(!r.erros.some(ruido), "sem erros de console");

  console.log(`Personal: recusar um aviso que não encontrou (tema ${tema})`);
  r = await sessao(`${base}?demo=treinador&ir=/treinador/financeiro&tema=${tema}`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    confere(await esperarTexto("Pendências", 12000), "Financeiro abre");
    confere(await temTexto("Aluno avisou que pagou"), "a linha da cobrança mostra que o aluno avisou");
    await ev(`document.querySelector('[data-testid="decidir-pd3"]').click()`);
    await dormir(500);
    confere(await temTexto("treina até você conferir"), "a folha explica que o aluno treina até a conferência");
    const recusar = await ev(`(() => { const b = document.querySelector('[data-testid="decisao-recusar"]'); return b ? { alt: Math.round(b.getBoundingClientRect().height), texto: b.innerText.trim() } : null; })()`);
    confere(!!recusar, "oferece recusar o aviso");
    if (recusar) confere(recusar.alt >= 44 && /Não recebi/.test(recusar.texto), `botão "${recusar.texto}" com ${recusar.alt}px`);
    await foto(`desbloqueio-personal-${tema}`);
    await ev(`document.querySelector('[data-testid="decisao-recusar"]').click()`);
    await dormir(700);
    confere(await temTexto("Aviso recusado"), "recusar avisa que o treino voltou a pausar");
    confere(!(await ev(`!!document.querySelector('[data-testid="decisao-cobranca"]')`)), "a folha fecha");
  });
  confere(!r.erros.some(ruido), "sem erros de console");

  console.log(`Personal: pagar a assinatura com o valor já preenchido (tema ${tema})`);
  r = await sessao(`${base}?demo=treinador&ir=/treinador/plano&tema=${tema}`, async ({ ev, esperarTexto, temTexto, foto }) => {
    confere(await esperarTexto("Plano e assinatura", 12000), "Plano e assinatura abre");
    confere(await temTexto("o valor já vai preenchido"), "explica que o valor já vai no código");
    confere(await ev(`!!document.querySelector('[data-testid="pix-pagamento"]')`), "mostra QR e copia e cola da assinatura");
    const codigo = await ev(`document.querySelector('[data-testid="pix-pagamento"] .select-all')?.innerText || ''`);
    confere(/5404\d?29\.90/.test(codigo.replace(/\s/g, "")) || codigo.includes("540529.90"), "o código Pix leva o valor exato (R$ 29,90)");
    confere(await temTexto("Já paguei / quero renovar"), "oferece avisar que pagou");
    await foto(`desbloqueio-assinatura-${tema}`);
  });
  confere(!r.erros.some(ruido), "sem erros de console");

  console.log(`Personal: a liberação provisória é escolha dele (tema ${tema})`);
  r = await sessao(`${base}?demo=treinador&ir=/treinador/combinados&tema=${tema}`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    confere(await esperarTexto("Regras e avisos automáticos", 12000), "Regras e avisos automáticos abre");
    await clicarTexto("Mensalidade em atraso");
    await dormir(400);
    confere(await temTexto("Quem avisar que pagou treina até você conferir"), "a regra aparece com interruptor");
    const sw = await ev(`(() => { const b = document.querySelector('[role="switch"][aria-label="Quem avisar que pagou treina até você conferir"]'); return b ? { ligado: b.getAttribute('aria-checked') } : null; })()`);
    confere(sw && sw.ligado === "true", "vem ligada");
    await foto(`desbloqueio-regra-${tema}`);
  });
  confere(!r.erros.some(ruido), "sem erros de console");
}

console.log(falhas ? `\n${falhas} verificação(ões) falharam.` : "\nTudo certo.");
process.exit(falhas ? 1 : 0);
