// Escolha dos push pelo personal, "Cheguei" do aluno e troca de exercício no atendimento (modo demonstração).
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-push.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);
const marcado = (ev, rotulo) => ev(`document.querySelector('button[role=switch][aria-label="${rotulo}"]')?.getAttribute('aria-checked')`);

console.log("Personal: escolher os push");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/regras?aba=avisos")}&tema=escuro`, async ({ ev, clicarTexto, abrirRecolhidos, esperarTexto, temTexto, foto }) => {
    confere(await esperarTexto("Regras e avisos automáticos", 12000), "tela abre com o novo nome");
    await dormir(700);
    await abrirRecolhidos();
    confere((await temTexto("Chegam para você")) && (await temTexto("Avisos na hora para o aluno")) && (await temTexto("O app manda sozinho para o aluno")), "três grupos de avisos");
    confere((await marcado(ev, "Aluno chegou")) === "true" && (await marcado(ev, "Dor relatada no treino")) === "true" && (await marcado(ev, "Atendimento marcado")) === "true", "o que mais faz sentido já vem ligado");
    confere((await marcado(ev, "Aluno terminou um treino")) === "false" && (await temTexto("Vem desligado por padrão")), "o aviso a cada treino vem desligado e diz isso");
    await foto("push-escolhas");
    await ev(`document.querySelector('button[role=switch][aria-label="Aluno terminou um treino"]').click()`);
    await dormir(150);
    confere((await marcado(ev, "Aluno terminou um treino")) === "true", "o toque vale na hora");
    await dormir(600);
    confere(await temTexto("Lembrete do atendimento"), "lembrete do atendimento existe");
    confere((await temTexto("1 hora antes")) && (await temTexto("30 min antes")) && (await temTexto("2 horas antes")), "escolhe a antecedência do lembrete");
    await clicarTexto("2 horas antes");
    await dormir(500);
    confere(await temTexto("Lembrete do atendimento: 2 horas antes"), "antecedência salva");
    await clicarTexto("Voltar tudo ao padrão recomendado");
    await dormir(800);
    confere((await marcado(ev, "Aluno terminou um treino")) === "false" && (await temTexto("Tudo voltou ao padrão")), "um toque devolve tudo ao padrão");
  });
  if (erros.some(ruido)) console.log(erros.filter(ruido).slice(0, 4));
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Aluno: Cheguei");
{
  const { erros } = await sessao(`${base}?demo=aluno&ir=/aluno/agenda&tema=escuro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    confere(await esperarTexto("Cheguei para o treino", 12000), "botão Cheguei na agenda");
    await foto("cheguei");
    await clicarTexto("Cheguei para o treino");
    await dormir(900);
    confere((await temTexto("Presença de hoje marcada")) && (await temTexto("Seu personal foi avisado")), "presença marcada e aviso confirmado");
    await ev(`document.querySelector('button[aria-label="Ações rápidas"]').click()`);
    await dormir(500);
    confere(await temTexto("Cheguei"), "Chegada também nas ações rápidas");
  });
  if (erros.some(ruido)) console.log(erros.filter(ruido).slice(0, 4));
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Personal: trocar exercício no atendimento");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/atendimento/demo-1/treino&tema=escuro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    await esperarTexto("Atendimento · Rebeca Vaz", 12000);
    await dormir(1200);
    confere(await temTexto("Trocar"), "botão de trocar exercício");
    await clicarTexto("Trocar");
    await dormir(700);
    confere((await temTexto("Trocar exercício de hoje")) && (await temTexto("o programa do aluno não muda")), "folha com a biblioteca e o aviso de que vale só hoje");
    await foto("trocar-exercicio");
    await ev(`(() => { const i = document.querySelector('input[aria-label="Buscar exercício"]'); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(i, 'agacha'); i.dispatchEvent(new Event('input', { bubbles: true })); })()`);
    await dormir(400);
    confere((await temTexto("Agachamento livre")) && !(await temTexto("Puxada frontal")), "busca filtra a biblioteca");
    await clicarTexto("Agachamento livre", { ultimo: true });
    await dormir(900);
    confere(await temTexto("Trocado por Agachamento livre"), "troca confirmada");
  });
  if (erros.some(ruido)) console.log(erros.filter(ruido).slice(0, 4));
  confere(!erros.some(ruido), "sem erros de console");
}

console.log(falhas ? `${falhas} falha(s)` : "Tudo certo");
process.exit(falhas ? 1 : 0);
