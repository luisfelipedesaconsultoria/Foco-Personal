// Atendimento com vários alunos ao mesmo tempo (mesa): botões no topo, troca com um toque, estado de cada um (modo demonstração).
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-mesa.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);
const clicar = (id) => `document.querySelector('[data-testid="${id}"]').click()`;
const irPara = (ev, caminho) => ev(`history.pushState({}, "", ${JSON.stringify(caminho)}); window.dispatchEvent(new PopStateEvent("popstate"))`);
const rota = (ev) => ev(`location.pathname + location.search`);
const pressionado = (ev, id) => ev(`document.querySelector('[data-testid="mesa-aluno-${id}"]')?.getAttribute('aria-pressed')`);
const ponto = (ev, id) => ev(`document.querySelector('[data-testid="mesa-aluno-${id}"] .mesa-ponto')?.className.split(' ').find((c) => c.startsWith('mesa-ponto-'))`);
// A faixa fica centrada: a distância até a borda esquerda e até a direita do campo é a mesma.
const centrada = (ev) => ev(`(() => { const f = document.querySelector('[data-testid="faixa-mesa"]'); const a = f.children[0].getBoundingClientRect(); const b = f.children[f.children.length - 1].getBoundingClientRect(); const e = a.left - f.getBoundingClientRect().left; const d = f.getBoundingClientRect().right - b.right; return Math.abs(e - d) <= 2; })()`);

console.log("Mesa: central do atendimento");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/atendimento/demo-1?aba=treino")}&tema=escuro`, async ({ ev, esperarTexto, temTexto, foto }) => {
    await esperarTexto("Atendimento presencial", 12000);
    await dormir(600);
    confere(await ev(`!!document.querySelector('[data-testid="faixa-mesa"]')`), "a faixa de alunos aparece na central");
    confere((await pressionado(ev, "demo-1")) === "true", "com um aluno só, ele é o botão ativo");
    confere(await ev(`!!document.querySelector('[data-testid="mesa-mais"]')`), "o + para incluir outros alunos está lá");
    confere(await centrada(ev), "com 1 aluno os botões ficam centralizados");
    await foto("mesa-1-aluno");

    await ev(clicar("mesa-mais"));
    await dormir(600);
    confere(await ev(`!!document.querySelector('[data-testid="escolher-alunos"]')`), "o + abre 'Quem está com você agora'");
    confere(await temTexto("Quem está com você agora"), "título do quadro de escolha");
    await ev(clicar("escolher-demo-2"));
    await dormir(200);
    confere((await ev(`document.querySelector('[data-testid="atender-mesa"]').innerText`)).includes("alunos"), "o botão passa a dizer quantos alunos vão ser atendidos");
    await foto("mesa-escolher");
    await ev(clicar("escolher-demo-3"));
    await dormir(200);
    await ev(clicar("atender-mesa"));
    await dormir(700);

    confere((await ev(`document.querySelectorAll('[data-testid^="mesa-aluno-"]').length`)) === 3, "três botões de aluno no topo");
    confere(await centrada(ev), "com 3 alunos os botões continuam centralizados");
    confere(await ev(`(() => { const f = document.querySelector('[data-testid="faixa-mesa"]'); return f.scrollWidth <= f.clientWidth + 1; })()`), "3 alunos cabem sem rolar de lado");
    confere(await temTexto("Tudo vai para o histórico da Rebeca"), "a frase mostra de quem é o registro (Rebeca)");
    await foto("mesa-3-rebeca");

    // troca com um toque
    await ev(clicar("mesa-aluno-demo-2"));
    await dormir(900);
    confere((await rota(ev)).startsWith("/treinador/atendimento/demo-2"), "um toque troca para o João (rota do João)");
    confere((await pressionado(ev, "demo-2")) === "true" && (await pressionado(ev, "demo-1")) === "false", "o botão do João fica ativo");
    confere(await temTexto("João Pedro"), "o título muda para João Pedro");
    confere(await temTexto("Tudo vai para o histórico do João"), "a frase muda para o João");
    confere((await rota(ev)).includes("aba=treino"), "a aba em uso se mantém ao trocar");
    await foto("mesa-3-joao");

    // rascunho do check-in por aluno
    await ev(`history.replaceState({}, "", "/treinador/atendimento/demo-2?aba=checkin"); window.dispatchEvent(new PopStateEvent("popstate"))`);
    await dormir(700);
    await ev(`(() => { const t = document.querySelector('textarea[aria-label="Observação do check-in"]'); const set = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set; set.call(t, 'Dormiu mal, ombro sensível'); t.dispatchEvent(new Event('input', { bubbles: true })); })()`);
    await dormir(300);
    await ev(clicar("mesa-aluno-demo-3"));
    await dormir(800);
    confere((await ev(`document.querySelector('textarea[aria-label="Observação do check-in"]')?.value`)) === "", "a Marina abre com o check-in limpo (nada vaza do João)");
    await ev(clicar("mesa-aluno-demo-2"));
    await dormir(800);
    confere((await ev(`document.querySelector('textarea[aria-label="Observação do check-in"]')?.value`)) === "Dormiu mal, ombro sensível", "ao voltar ao João, o check-in dele continua preenchido");
  }, { altura: 844 });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Mesa: testes e treino em tela cheia");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/atendimento/demo-1?aba=treino")}&tema=escuro`, async ({ ev, esperarTexto, temTexto, foto }) => {
    await esperarTexto("Atendimento presencial", 12000);
    await ev(clicar("mesa-mais"));
    await dormir(500);
    await ev(clicar("escolher-demo-2"));
    await ev(clicar("escolher-demo-3"));
    await ev(clicar("atender-mesa"));
    await dormir(600);

    // testes da Marina: escolhe testes, começa e vê a faixa compacta
    await irPara(ev, "/treinador/atendimento/demo-3?aba=treino&modo=testes");
    await dormir(900);
    await esperarTexto("Quais testes fazer com", 8000);
    await ev(clicar("aba-teste-resistencia"));
    await dormir(300);
    await ev(clicar("teste-escolher-Prancha abdominal (segundos)"));
    await dormir(200);
    await ev(clicar("comecar-testes"));
    await dormir(1500);
    confere((await rota(ev)).startsWith("/atendimento/demo-3/testes"), "a Marina abre a tela cheia de testes");
    confere(await ev(`!!document.querySelector('[data-tela-teste] [data-testid="faixa-mesa"]')`), "a faixa de alunos aparece nos testes");
    confere(await ev(`(() => { const r = document.querySelector('[data-tela-teste]'); return r.scrollHeight <= r.clientHeight + 1; })()`), "a tela de testes continua sem rolar");
    confere(await ev(`(() => { const x = document.querySelector('[data-tela-teste] [aria-label="Sair dos testes"]').getBoundingClientRect(); const f = document.querySelector('[data-tela-teste] [data-testid="faixa-mesa"]').getBoundingClientRect(); return Math.abs((x.top + x.height / 2) - (f.top + f.height / 2)) < 6; })()`), "o X e a faixa dividem a primeira linha");
    confere((await ponto(ev, "demo-3")) === "mesa-ponto-treinando", "o botão da Marina mostra 'em andamento' (testes escolhidos)");
    await foto("mesa-testes");

    // o João não tem testes em andamento: o toque leva à central dele
    await ev(clicar("mesa-aluno-demo-2"));
    await dormir(900);
    confere((await rota(ev)).startsWith("/treinador/atendimento/demo-2"), "o João, sem testes em andamento, abre na central dele");
    // da central do João, a Marina abre na central dela; os testes dela seguem guardados
    await ev(clicar("mesa-aluno-demo-3"));
    await dormir(900);
    confere((await rota(ev)).startsWith("/treinador/atendimento/demo-3"), "na central, o toque leva à central da Marina");
    confere((await ponto(ev, "demo-3")) === "mesa-ponto-treinando", "os testes da Marina seguem guardados (botão âmbar)");
    await irPara(ev, "/atendimento/demo-3/testes");
    await dormir(1200);
    confere(await temTexto("Prancha abdominal"), "os testes escolhidos da Marina continuam lá");

    // treino do João em tela cheia
    await irPara(ev, "/atendimento/demo-2/treino");
    await dormir(2500);
    confere(await ev(`!!document.querySelector('[data-tela-exercicio] [data-testid="faixa-mesa"]')`), "a faixa de alunos aparece no treino em tela cheia");
    confere(await ev(`(() => { const r = document.querySelector('[data-tela-exercicio]'); return r.scrollHeight <= r.clientHeight + 1; })()`), "o treino em tela cheia continua sem rolar");
    confere((await ponto(ev, "demo-2")) === "mesa-ponto-treinando", "o botão do João mostra 'treinando'");
    await foto("mesa-treino");
    await ev(clicar("mesa-aluno-demo-3"));
    await dormir(900);
    confere((await rota(ev)).startsWith("/atendimento/demo-3/testes"), "do treino do João, o toque na Marina volta aos testes dela");
    await ev(clicar("mesa-aluno-demo-2"));
    await dormir(1500);
    confere((await rota(ev)).startsWith("/atendimento/demo-2/treino"), "voltar ao João retoma o treino dele");
  }, { altura: 844 });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Mesa: 5 alunos rolam de lado");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/atendimento/demo-1?aba=treino")}&tema=escuro`, async ({ ev, esperarTexto, foto }) => {
    await esperarTexto("Atendimento presencial", 12000);
    await ev(`sessionStorage.setItem('foco:mesa', JSON.stringify(['demo-1','demo-2','demo-3','x4','x5']))`);
    await ev(`location.href = '${base}?demo=treinador&ir=' + encodeURIComponent('/treinador/atendimento/demo-1?aba=treino') + '&tema=escuro'`);
    await dormir(7000);
    confere((await ev(`document.querySelectorAll('[data-testid^="mesa-aluno-"]').length`)) === 5, "5 botões na mesa");
    confere(await ev(`(() => { const f = document.querySelector('[data-testid="faixa-mesa"]'); return f.scrollWidth > f.clientWidth; })()`), "com 5 a faixa rola de lado");
    confere(await ev(`document.documentElement.scrollWidth <= window.innerWidth`), "a tela inteira não rola de lado");
    await foto("mesa-5-alunos");
  }, { altura: 844 });
  confere(!erros.some(ruido), "sem erros de console");
}
console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo");
process.exit(falhas ? 1 : 0);
