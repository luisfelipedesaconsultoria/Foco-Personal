// Metas do cardio (gamificação) e bracelete dentro do treino de musculação (modo demonstração).
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-metas.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);
const contar = (ev, seletor) => ev(`document.querySelectorAll(${JSON.stringify(seletor)}).length`);

// Bluetooth de mentira (uma bracelete que manda 140 bpm por segundo).
const FALSO = `(() => {
  const ouv = {};
  const car = { _l: {}, startNotifications: async () => car, addEventListener(t, f) { (car._l[t] = car._l[t] || []).push(f); }, removeEventListener() {} };
  const dev = { id: 'X', name: 'Pulseira X', addEventListener(t, f) { (ouv[t] = ouv[t] || []).push(f); }, removeEventListener() {},
    gatt: { connected: false, connect: async () => { dev.gatt.connected = true; return { getPrimaryService: async () => ({ getCharacteristic: async () => car }) }; }, disconnect() { dev.gatt.connected = false; } } };
  setInterval(() => { if (!dev.gatt.connected) return; const dv = new DataView(new ArrayBuffer(2)); dv.setUint8(0, 0); dv.setUint8(1, 150); (car._l.characteristicvaluechanged || []).forEach((f) => f({ target: { value: dv } })); }, 1000);
  Object.defineProperty(navigator, 'bluetooth', { configurable: true, value: { requestDevice: async () => dev } });
})()`;

console.log("Personal: meta da aula, do começo ao resultado");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/cardio&tema=escuro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    confere(await esperarTexto("Vamos montar a sala?", 12000), "tela de iniciar aula");
    confere((await temTexto("Meta da aula (opcional)")) && (await temTexto("Sem meta")), "o personal escolhe a meta antes de começar");
    await clicarTexto("Calorias", { seletor: "button" });
    await dormir(300);
    confere(await temTexto("250 kcal"), "aparecem as opções de calorias");
    await clicarTexto("150 kcal", { seletor: "button" });
    await foto("meta-aula-escolher");
    await clicarTexto("Abrir sala da aula", { seletor: "button" });
    await esperarTexto("Iniciar aula agora", 6000);
    await clicarTexto("Iniciar aula agora");
    confere(await esperarTexto("AO VIVO", 6000), "aula iniciada");
    await dormir(2500);
    confere(await ev(`document.querySelector('[data-testid="meta-da-aula"]')?.innerText.includes('150 kcal')`), "a meta aparece no topo da aula");
    confere((await contar(ev, '[data-testid="meta-progresso"]')) >= 3, "cada aluno mostra o progresso da meta no card");
    await foto("meta-aula-ao-vivo");
    await clicarTexto("Finalizar e salvar a aula completa", { ultimo: true });
    await dormir(600);
    await clicarTexto("Sim, finalizar e salvar tudo");
    await dormir(1500);
    confere(await temTexto("Aula finalizada"), "resultado da aula");
    await esperarTexto("foi o destaque da aula", 15000); // a apuração é animada: espera o fim
    await dormir(1200);
    confere(await ev(`document.querySelector('[data-testid="resumo-meta"]')?.innerText.includes('150 kcal')`), "o resultado resume quantos bateram a meta");
    confere((await contar(ev, '[data-testid="chip-meta"]')) >= 3, "o card de cada aluno no pós mostra o resultado da meta");
    confere(await ev(`[...document.querySelectorAll('[data-testid="chip-meta"]')].some((e) => e.innerText.includes('Meta batida'))`), "quem bateu aparece com a meta batida");
    await foto("meta-aula-resultado");
  });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Personal: meta no cardio individual do aluno atendido");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/atendimento/demo-1?aba=cardio")}&tema=escuro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    await esperarTexto("Conectar", 12000);
    await ev(FALSO);
    await dormir(800);
    confere(await temTexto("Meta deste treino (opcional, antes de começar)"), "antes do play dá para escolher a meta");
    await clicarTexto("Esforço", { seletor: "button" });
    await dormir(300);
    await clicarTexto("40 pts", { seletor: "button" });
    await foto("meta-individual-escolher");
    await clicarTexto("Conectar", { seletor: "button" });
    await dormir(2500);
    await ev(`document.querySelector('[data-testid="comecar-slot"]')?.click()`);
    await dormir(2500);
    confere(await ev(`document.querySelector('[data-testid="meta-progresso"]')?.innerText.includes('40 pts de esforço')`), "o progresso da meta acompanha a medição");
    await foto("meta-individual-ao-vivo");
  });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Aluno: meta antes do play, meta da aula e resultado");
{
  const { erros } = await sessao(`${base}?demo=aluno&ir=/aluno/cardio&tema=escuro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    confere(await esperarTexto("Treino com bracelete", 12000), "tela do cardio do aluno");
    confere(await ev(`document.querySelector('[data-testid="meta-da-aula"]')?.innerText.includes('250 kcal')`), "a aula aberta mostra a meta da aula");
    confere(await temTexto("Meta deste treino (opcional)"), "o aluno escolhe a meta antes de começar");
    await clicarTexto("Calorias", { seletor: "button", ultimo: true });
    await dormir(300);
    await clicarTexto("150 kcal", { seletor: "button" });
    await foto("meta-aluno-escolher");
    await clicarTexto("Conectar bracelete");
    confere(await esperarTexto("PREPARAÇÃO", 4000), "o aluno conecta em preparação, sem começar o treino");
    await dormir(2500);
    confere(await temTexto("ainda não estão contando"), "avisa que o tempo ainda não conta");
    await clicarTexto("Começar treino");
    await dormir(4500);
    confere(await ev(`document.querySelector('[data-testid="meta-progresso"]')?.innerText.includes('150 kcal')`), "no treino ao vivo aparece o progresso da meta");
    await foto("meta-aluno-ao-vivo");
    await clicarTexto("Finalizar treino", { seletor: "button" });
    await dormir(600);
    await clicarTexto("Finalizar e salvar", { seletor: "button", ultimo: true });
    await dormir(1800);
    confere(await temTexto("Treino concluído"), "resultado do treino");
    confere((await contar(ev, '[data-testid="chip-meta"]')) === 1, "o resultado mostra o que aconteceu com a meta");
    await foto("meta-aluno-resultado");
  });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Aluno: bracelete dentro do treino de musculação");
{
  const { erros } = await sessao(`${base}?demo=aluno&ir=/sessao&tema=escuro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    confere(await esperarTexto("EXERCÍCIO", 12000), "sessão abre");
    await clicarTexto("Detalhes");
    await dormir(500);
    confere(await temTexto("Bracelete neste treino"), "linha opcional para ligar o bracelete (em Detalhes)");
    await foto("treino-bracelete-linha");
    await clicarTexto("Conectar", { seletor: "button" });
    await dormir(3500);
    confere(await ev(`!!document.querySelector('[data-testid="cardio-no-treino"]')?.innerText.includes('kcal')`), "o cartão do cardio aparece nos Detalhes do treino com as calorias");
    await ev(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))`);
    await dormir(400);
    confere(await ev(`/[0-9]+ ?bpm|[0-9]+/.test(document.querySelector('[data-testid="faixa-bracelete"]')?.innerText || '')`), "a frequência do bracelete fica à vista na tela do exercício");
    confere(await ev(`!document.querySelector('[aria-label^="Treino em andamento"]')`), "a faixa flutuante some (o cartão já está na tela)");
    await foto("treino-bracelete-cartao");
    // faz o treino inteiro e salva
    for (let i = 0; i < 40 && !(await temTexto("Salvar treino")); i++) {
      if (await temTexto("Descanse")) await clicarTexto("Pular descanso");
      else if (await temTexto("Como foi este exercício?")) await clicarTexto("Pular o feedback");
      else await clicarTexto("Série feita");
      await dormir(450);
    }
    await clicarTexto("Salvar treino");
    await dormir(2000);
    confere(await ev(`!!document.querySelector('[data-testid="cardio-do-treino"]')`), "no fim, o treino mostra o que o bracelete mediu");
    confere(await ev(`document.querySelector('[data-testid="cardio-do-treino"]').innerText.includes('kcal')`), "com calorias e bpm do treino");
    await foto("treino-bracelete-fim");
  });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Aluno: conectar o bracelete antes do play, em qualquer treino");
{
  const { erros } = await sessao(`${base}?demo=aluno&ir=/aluno/treino&tema=escuro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    confere(await esperarTexto("Bracelete neste treino", 12000), "tela do treino com o botão de play");
    confere(await temTexto("Bracelete neste treino"), "a opção de conectar o bracelete aparece junto do play");
    await foto("treino-play-bracelete");
    await clicarTexto("Conectar", { seletor: "button" });
    await dormir(1500);
    confere(await temTexto("Bracelete pronto"), "o bracelete conecta e mostra o batimento");
    confere(await temTexto("A medição começa quando você tocar em Começar sessão"), "avisa que só mede depois do play");
    confere(await ev(`document.querySelector('[data-testid="cardio-no-treino"]')?.innerText.includes('kcal') === false`), "em preparação não conta calorias");
    await dormir(2500);
    const play = () => ev(`(() => { const b = [...document.querySelectorAll('button')].find((x) => /(Começar|Continuar) sessão|Treinar de novo/i.test(x.innerText)); if (!b) return false; b.click(); return true; })()`);
    confere(await play(), "o botão de play está na tela");
    await esperarTexto("EXERCÍCIO", 8000);
    await dormir(3500);
    confere(await ev(`/[0-9]+/.test(document.querySelector('[data-testid="faixa-bracelete"]')?.innerText || '')`), "depois do play a frequência do bracelete aparece na tela do exercício");
    await clicarTexto("Detalhes");
    await dormir(500);
    confere(await ev(`!!document.querySelector('[data-testid="cardio-no-treino"]')?.innerText.includes('kcal')`), "depois do play as calorias e a frequência entram no card do treino (em Detalhes)");
    await ev(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))`);
    await dormir(400);
    confere(await ev(`!document.querySelector('[aria-label^="Treino em andamento"]')`), "sem faixa duplicada: tudo no card do treino");
    await foto("treino-play-bracelete-sessao");
  });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo");
process.exit(falhas ? 1 : 0);
