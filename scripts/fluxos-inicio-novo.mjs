// Início do aluno (herói, anéis, semana), Início do personal ("Na academia agora"), filtros Presencial/Online e respostas rápidas do chat.
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-inicio-novo.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);
const existe = (id) => `!!document.querySelector('[data-testid="${id}"]')`;
const irPara = (rotulo) => `[...document.querySelectorAll('nav a')].find((a) => a.innerText.trim() === ${JSON.stringify(rotulo)})?.click()`;

console.log("Aluno online: Início sem cards de treino, com a semana fixa, o dia de hoje aberto e os anéis");
{
  const { erros } = await sessao(`${base}?demo=aluno&ir=/aluno&tema=escuro`, async ({ ev, esperarTexto, foto }) => {
    await esperarTexto("Olá, Rebeca", 12000);
    await dormir(800);
    const capa = JSON.parse(await ev(`(() => {
      const c = document.querySelector('[data-testid="capa-marca"]');
      const tile = c?.querySelector('span[aria-hidden="true"]');
      const conta = document.querySelector('header [aria-label="Menu da conta"]');
      const r = (e) => { const b = e.getBoundingClientRect(); return [Math.round(b.width), Math.round(b.height)]; };
      return JSON.stringify({ existe: !!c, larguraCapa: c ? r(c)[0] : 0, tile: tile ? r(tile) : [0, 0], conta: conta ? r(conta) : [0, 0], nome: c?.querySelector('[data-testid="capa-nome"]')?.innerText || '', lateral: document.documentElement.scrollWidth > innerWidth });
    })()`));
    confere(capa.existe && capa.nome.length > 0, "a capa mostra o nome da marca (" + capa.nome + ")");
    confere(capa.larguraCapa >= 330 && capa.tile[0] >= 80 && capa.tile[0] === capa.tile[1], "a capa ocupa a largura e o logo é grande (" + capa.larguraCapa + " px de faixa, logo " + capa.tile.join("×") + ")");
    confere(capa.conta[0] >= 44 && capa.conta[1] >= 44 && !capa.lateral, "o avatar do topo continua com 44 px ou mais e sem rolagem lateral");
    await foto("aluno-capa");
    confere(!(await ev(existe("heroi-aluno"))), "o card de treino/atendimento saiu da tela inicial");
    confere(!(await ev(existe("cheguei"))), "o Cheguei não fica solto no Início");
    confere(/Treino de hoje/i.test(await ev(`document.querySelector('[data-testid="semana-dia"]')?.innerText || ""`)), "o dia de hoje já vem aberto com o treino do dia");
    confere((await ev(`getComputedStyle(document.querySelector('[data-testid="semana-tira"]')).position`)) === "sticky", "a semana fica fixa ao rolar");
    confere(await ev(existe("aneis-semana")), "anéis da semana aparecem");
    confere(await ev(existe("semana-tira")), "a semana em sete dias aparece");
    confere((await ev(`document.querySelectorAll('[data-testid="semana-tira"] [data-dia]').length`)) >= 7, "são sete dias");
    await foto("aluno-online");
  });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Aluno presencial com atendimento hoje: o atendimento aparece no dia de hoje; personal desliga os anéis");
{
  const { erros } = await sessao(`${base}?demo=aluno&ir=/aluno&tema=escuro`, async ({ ev, esperarTexto, foto }) => {
    await esperarTexto("Olá, Rebeca", 12000);
    // O servidor de desenvolvimento pode ter duas instâncias do módulo (com e sem o carimbo ?t=): muda todas.
    await ev(`(async () => {
      const urls = [...new Set(["/src/lib/demoData.js", ...performance.getEntriesByType("resource").map((r) => r.name).filter((n) => /demoData\\.js/.test(n))])];
      const p = (n) => String(n).padStart(2, "0");
      const t = new Date();
      for (const [i, u] of urls.entries()) {
        const d = await import(u);
        d.demoAluno.tipo = "presencial";
        d.demoAluno.vitrine = { ...(d.demoAluno.vitrine || {}), ocultos: ["aneis"] };
        d.demoAgendaCriada.push({ id: "demo-hoje-" + i, titulo: "Treino B", inicio: t.getFullYear() + "-" + p(t.getMonth() + 1) + "-" + p(t.getDate()) + "T23:30", alunoId: "demo-1", duracaoMin: 60, repete: "nenhuma", categoria: "atendimento", local: "Studio Centro", obs: null, paraTodos: false });
      }
    })()`);
    await dormir(300);
    await ev(irPara("Treino"));
    await dormir(800);
    await ev(irPara("Início"));
    await dormir(1200);
    confere(!(await ev(existe("heroi-aluno"))), "presencial: também sem card de atendimento no Início");
    confere(/Treino B/i.test(await ev(`document.querySelector('[data-testid="semana-dia"]')?.innerText || ""`)), "o atendimento de hoje está no dia de hoje, na semana");
    confere(!(await ev(existe("aneis-semana"))), "anéis desligados pelo personal somem");
    await foto("aluno-presencial");
  });
  if (erros.some(ruido)) console.log(erros.filter(ruido).slice(0, 3));
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Personal: quem chegou, filtros e chat");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador&tema=escuro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    await esperarTexto("Olá,", 12000);
    await dormir(1200);
    const capa = JSON.parse(await ev(`(() => {
      const c = document.querySelector('[data-testid="capa-marca"]');
      const tile = c?.querySelector('span[aria-hidden="true"]');
      const conta = document.querySelector('header [aria-label="Menu da conta"]');
      const r = (e) => { const b = e.getBoundingClientRect(); return [Math.round(b.width), Math.round(b.height)]; };
      return JSON.stringify({ existe: !!c, larguraCapa: c ? r(c)[0] : 0, tile: tile ? r(tile) : [0, 0], conta: conta ? r(conta) : [0, 0], nome: c?.querySelector('[data-testid="capa-nome"]')?.innerText || '', lateral: document.documentElement.scrollWidth > innerWidth });
    })()`));
    confere(capa.existe && capa.nome.length > 0, "a capa mostra o nome da marca (" + capa.nome + ")");
    confere(capa.larguraCapa >= 330 && capa.tile[0] >= 80 && capa.tile[0] === capa.tile[1], "a capa ocupa a largura e o logo é grande (" + capa.larguraCapa + " px de faixa, logo " + capa.tile.join("×") + ")");
    confere(capa.conta[0] >= 44 && capa.conta[1] >= 44 && !capa.lateral, "o avatar do topo continua com 44 px ou mais e sem rolagem lateral");
    await foto("personal-capa");
    const heroi = await ev(`document.querySelector('[data-testid="heroi-chegou"]')?.innerText || ""`);
    confere(/Na academia agora/i.test(heroi) && /João Pedro/i.test(heroi), "herói mostra quem chegou");
    confere(/Atender agora/i.test(heroi), "com o botão Atender agora");
    await foto("personal-chegou");
    await ev(`document.querySelector('[data-testid="heroi-chegou"] button').click()`);
    await dormir(1200);
    confere((await ev(`location.pathname`)).includes("/treinador/atendimento/demo-2"), "o botão abre o atendimento do aluno");
  });
  confere(!erros.some(ruido), "sem erros de console");
}
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/alunos&tema=escuro`, async ({ ev, clicarTexto, esperarTexto, foto }) => {
    confere(await esperarTexto("Presencial2", 12000), "contagem de presencial");
    confere(await esperarTexto("Online2", 3000), "contagem de online");
    await clicarTexto("Presencial2");
    await dormir(400);
    const nomesP = await ev(`[...document.querySelectorAll('[data-testid="modalidade"]')].map((e) => e.innerText).join(",")`);
    confere(nomesP === "Presencial,Presencial", `filtro Presencial lista só presencial (${nomesP})`);
    await clicarTexto("Online2");
    await dormir(400);
    const nomesO = await ev(`[...document.querySelectorAll('[data-testid="modalidade"]')].map((e) => e.innerText).join(",")`);
    confere(nomesO === "Online,Online", `filtro Online lista só online (${nomesO})`);
    await foto("alunos-online");
  });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Chat: respostas rápidas");
for (const [papel, url] of [["aluno", "?demo=aluno&ir=/aluno/mensagens"], ["treinador", "?demo=treinador&ir=/treinador/alunos/demo-2/mensagens"]]) {
  const { erros } = await sessao(`${base}${url}&tema=escuro`, async ({ ev, esperarTexto, foto }) => {
    await dormir(2500);
    confere(await ev(existe("respostas-rapidas")), `${papel}: respostas rápidas aparecem`);
    await ev(`document.querySelector('[data-testid="respostas-rapidas"] button').click()`);
    await dormir(300);
    const campo = await ev(`document.querySelector('textarea[aria-label="Mensagem"]').value`);
    confere(campo.length > 10, `${papel}: tocar preenche o campo (${campo.slice(0, 40)})`);
    confere(!(await ev(existe("respostas-rapidas"))), `${papel}: com texto escrito, as respostas saem do caminho`);
    await foto(`chat-${papel}`);
  });
  confere(!erros.some(ruido), `${papel}: sem erros de console`);
}

console.log(falhas ? `\n${falhas} FALHA(S)` : "\nTudo certo.");
process.exit(falhas ? 1 : 0);
