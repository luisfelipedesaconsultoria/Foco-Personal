// Ficha de saúde do aluno (modo demonstração): o personal registra os cuidados e a liberação médica uma vez e a ficha vale
// na periodização e na escolha dos testes; o aviso leva à ficha; as regras ficam em Combinados.
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-saude.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);
const texto = (ev, testid) => ev(`document.querySelector('[data-testid="${testid}"]')?.innerText || ''`);
const pressionado = (ev, testid) => ev(`document.querySelector('[data-testid="${testid}"]')?.getAttribute('aria-pressed') === 'true'`);
const clicarChip = (ev, rotulo) => ev(`(() => { const b = [...document.querySelectorAll('button[aria-pressed]')].find((x) => x.innerText.trim() === '${rotulo}'); if (!b) return false; b.click(); return true; })()`);
const chipLigado = (ev, rotulo) => ev(`[...document.querySelectorAll('button[aria-pressed]')].find((x) => x.innerText.trim() === '${rotulo}')?.getAttribute('aria-pressed') === 'true'`);

console.log("Personal (390×844): ficha de saúde no perfil do aluno");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/alunos/demo-1")}&tema=escuro`, async ({ ev, esperarTexto, foto }) => {
    await esperarTexto("Saúde e cuidados", 12000);
    await dormir(500);
    const resumo = await texto(ev, "resumo-saude");
    confere(/PAR-Q com alerta, sem liberação médica/.test(resumo), "o resumo avisa: PAR-Q com alerta e sem liberação médica");
    confere(/cuidado: joelho/.test(resumo), "o resumo mostra o cuidado já registrado (joelho)");
    await ev(`document.querySelector('[data-testid="resumo-saude"] > button').click()`);
    await dormir(400);
    confere(await ev(`!!document.querySelector('[data-testid="ficha-saude"]')`), "abre a ficha de saúde");
    confere(await pressionado(ev, "cuidado-joelho"), "o joelho já vem marcado");
    confere(await ev(`!!document.querySelector('[data-testid="sugestao-ombro"]')`), "a dor no ombro, relatada nos treinos, vira sugestão para incluir");
    await foto("saude-ficha");
    await ev(`[...document.querySelectorAll('[data-testid="sugestao-ombro"] button')].find((b) => b.innerText.trim() === 'Incluir').click()`);
    await dormir(600);
    confere(await pressionado(ev, "cuidado-ombro"), "incluir marca o ombro na ficha");
    confere(await ev(`!document.querySelector('[data-testid="sugestao-ombro"]')`), "e a sugestão some");
    confere(/cuidado: joelho, ombro/.test(await texto(ev, "resumo-saude")), "o resumo acompanha");
    await ev(`document.querySelector('[data-testid="liberacao-medica"] [role="switch"]').click()`);
    await dormir(600);
    confere(/Liberação médica em/.test(await texto(ev, "resumo-saude")), "registrar a liberação médica muda o resumo");
    confere(await ev(`document.querySelector('[data-testid="liberacao-medica"] [role="switch"]').getAttribute('aria-checked') === 'true'`), "o interruptor da liberação fica ligado");
  }, { altura: 844 });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Personal (390×844): a periodização nasce com os cuidados da ficha e o aviso leva até ela");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/alunos/demo-1/gerar-plano")}&tema=claro`, async ({ ev, esperarTexto, clicarTexto, temTexto, foto }) => {
    await esperarTexto("Automática", 12000);
    await dormir(500);
    confere(await ev(`!!document.querySelector('[data-testid="aviso-saude"]')`), "mostra o aviso de saúde antes de montar");
    confere(/PAR-Q de Rebeca tem alerta/.test(await texto(ev, "aviso-saude")), "o aviso diz de quem é o PAR-Q");
    confere(!/bloqueada/.test(await texto(ev, "aviso-saude")), "com a regra desligada, só avisa e não bloqueia");
    await foto("saude-aviso-plano");
    await ev(`document.querySelector('[aria-label="Montar de forma automática"]').click()`);
    await dormir(600);
    await clicarTexto("Perfil do aluno");
    await dormir(400);
    confere(await chipLigado(ev, "Joelho"), "o joelho da ficha já vem marcado em Cuidados");
    confere(!(await chipLigado(ev, "Lombar")), "o que não está na ficha não vem marcado");
    await clicarChip(ev, "Lombar");
    await dormir(600);
    confere(await chipLigado(ev, "Lombar"), "marcar a lombar aqui");
    await ev(`document.querySelector('[data-testid="aviso-saude"] a').click()`);
    await dormir(1200);
    confere(/saude=1/.test(await ev(`location.search`)), "o aviso leva ao perfil do aluno");
    confere(await ev(`!!document.querySelector('[data-testid="ficha-saude"]')`), "a ficha já abre sozinha");
    confere(await pressionado(ev, "cuidado-lombar"), "a lombar marcada na periodização ficou salva na ficha");
  }, { altura: 844 });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Personal (390×844): aluno sem alerta no PAR-Q não recebe aviso");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/alunos/demo-2/gerar-plano")}&tema=escuro`, async ({ ev, esperarTexto }) => {
    await esperarTexto("Automática", 12000);
    await dormir(500);
    confere(await ev(`!document.querySelector('[data-testid="aviso-saude"]')`), "sem alerta, não aparece aviso");
  }, { altura: 844 });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Personal (390×844): o mesmo aviso aparece ao escolher os testes físicos");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/atendimento/demo-1?aba=treino&modo=testes")}&tema=escuro`, async ({ ev, esperarTexto }) => {
    await esperarTexto("Quais testes fazer com", 12000);
    await dormir(500);
    confere(await ev(`!!document.querySelector('[data-testid="aviso-saude"]')`), "avisa antes de aplicar testes de esforço");
  }, { altura: 844 });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Personal (390×844): regras em Combinados");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/combinados")}&tema=escuro`, async ({ ev, esperarTexto, temTexto }) => {
    await esperarTexto("Treino, aula e eventos", 12000);
    await ev(`document.querySelector('[data-testid="combinados-atencao"] button')?.click()`);
    await dormir(500);
    confere(await temTexto("Saúde pendente"), "Quem aparece em Atenção tem o sinal de saúde pendente");
    await ev(`document.querySelector('[data-testid="combinados-treino"] button')?.click()`);
    await dormir(500);
    confere(await temTexto("Exigir liberação médica para periodizar"), "o padrão do personal tem o interruptor da liberação médica");
  }, { altura: 844 });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo");
process.exit(falhas ? 1 : 0);
