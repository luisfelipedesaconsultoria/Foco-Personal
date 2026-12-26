// Correção de descobribilidade (modo demonstração): Buscar função, nomes que ensinam, botão + com verbos, vídeo nas duas direções,
// casas estáveis e checklist dos cinco trabalhos.
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-descoberta.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);
const q = (s) => JSON.stringify(s);
const existe = (ev, id) => ev(`!!document.querySelector('[data-testid=${q(id)}]')`);
const caminho = (ev) => ev(`location.pathname + location.search`);
const clicarId = (ev, id) => ev(`document.querySelector('[data-testid=${q(id)}]').click()`);
// Digita no campo de busca como o React espera (setter nativo + evento input).
const digitar = (ev, texto) => ev(`(() => { const i = document.querySelector('input[aria-label="Buscar função"]'); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(i, ${q(texto)}); i.dispatchEvent(new Event('input', { bubbles: true })); })()`);
const achados = (ev) => ev(`[...document.querySelectorAll('[data-testid^="funcao-"]')].map((e) => e.getAttribute('data-testid').slice(7)).join(',')`);

console.log("Personal: Buscar função no Hoje (palavra do usuário -> casa certa)");
for (const tema of ["escuro", "claro"]) {
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador&tema=${tema}`, async ({ ev, esperarTexto, foto }) => {
    await esperarTexto("Ver fila", 12000);
    confere(await existe(ev, "topo-buscar-funcao"), `(${tema}) Buscar função está no topo da Hoje`);
    await clicarId(ev, "topo-buscar-funcao");
    await dormir(600);
    confere(await existe(ev, "buscar-funcao"), `(${tema}) a busca abre`);
    const grupos = await ev(`[...document.querySelectorAll('[role="dialog"] section[aria-label]')].map((e) => e.getAttribute('aria-label')).join('|')`);
    confere(["Vender e cobrar", "Atender e treinar", "Avaliar e evoluir", "Comunicar e reter", "Configurar"].every((g) => grupos.includes(g)), `(${tema}) sem digitar, a lista inteira em 5 grupos`);
    await foto(`busca-vazia-${tema}`);
    const casos = [["vídeo", "video-aluno"], ["avaliação", "avaliar"], ["pix", "cobrar"], ["contabilidade", "contabilidade"], ["periodização", "periodizacao"], ["vender pacote", "vender"], ["leads", "pagina"], ["bracelete", "aula-ao-vivo"], ["relatório", "relatorio"], ["biblioteca de exercícios", "biblioteca-exercicios"], ["modelos de avaliação", "modelos-avaliacao"]];
    for (const [texto, id] of casos) {
      await digitar(ev, texto);
      await dormir(250);
      const lista = (await achados(ev)).split(",");
      confere(lista.slice(0, 3).includes(id), `(${tema}) "${texto}" acha ${id} (${lista.slice(0, 3).join(", ")})`);
    }
    await digitar(ev, "xyzzy");
    await dormir(250);
    confere(await existe(ev, "funcao-nenhuma"), `(${tema}) palavra sem relação mostra a mensagem com sugestões`);
    await digitar(ev, "vídeo");
    await dormir(250);
    await foto(`busca-video-${tema}`);
  });
  confere(erros.filter(ruido).length === 0, `(${tema}) sem erros de console`);
}

console.log("Personal: função de aluno pergunta para quem e abre a casa já no contexto dele");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador&tema=escuro`, async ({ ev, esperarTexto, foto }) => {
    await esperarTexto("Ver fila", 12000);
    await clicarId(ev, "topo-buscar-funcao");
    await dormir(500);
    await digitar(ev, "gravar vídeo");
    await dormir(300);
    await clicarId(ev, "funcao-video-aluno");
    await dormir(600);
    confere(await existe(ev, "escolher-aluno"), "pergunta para quem é o vídeo");
    await foto("busca-para-quem");
    await ev(`document.querySelector('[data-testid="escolher-aluno"] button').click()`);
    await dormir(1200);
    const c = await caminho(ev);
    confere(/^\/treinador\/mensagens\?.*formato=video/.test(c) && /aluno=demo-/.test(c), `abre Vídeo para o aluno com o aluno na rota (${c})`);
    confere(await esperarTexto("Novo vídeo para o aluno", 8000), "a folha do vídeo abre sozinha");
    const sel = await ev(`document.querySelector('select[aria-label="Para quem"]')?.value || ''`);
    confere(/^demo-/.test(sel), `o aluno já vem escolhido (${sel})`);
    await foto("video-para-aluno");
  });
  confere(erros.filter(ruido).length === 0, "sem erros de console");
}

console.log("Personal: Negócio e Buscar função dentro da Ação");
for (const tema of ["escuro", "claro"]) {
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/negocio&tema=${tema}`, async ({ ev, esperarTexto, foto }) => {
    confere(await esperarTexto("reais recebidos em", 12000), `(${tema}) Negócio abre com o dinheiro do mês`);
    for (const t of ["Mensagens, vídeos e avisos", "Contabilidade", "Perfil, marca e plano"]) confere(await ev(`document.body.innerText.includes(${q(t)})`), `(${tema}) Negócio lista ${t}`);
    await foto(`negocio-${tema}`);
    await ev(`document.querySelector('button.btn-mais').click()`);
    await dormir(700);
    await clicarId(ev, "acao-buscar");
    await dormir(500);
    confere(await existe(ev, "buscar-funcao"), `(${tema}) Buscar função abre pela Ação`);
  });
  confere(erros.filter(ruido).length === 0, `(${tema}) sem erros de console`);
}

console.log("Personal: Ação com os verbos, para todos ou para um aluno, e o menu de baixo não some");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador&tema=escuro`, async ({ ev, esperarTexto, foto, clicarTexto }) => {
    await esperarTexto("Ver fila", 12000);
    await ev(`document.querySelector('button.btn-mais').click()`);
    await dormir(700);
    confere(await existe(ev, "acoes-treinador"), "Ação abre");
    const ids = await ev(`[...document.querySelectorAll('[data-testid^="acao-"]')].filter((e) => !/^acao-(para-quem|tipo|porque|buscar|outro-aluno)$/.test(e.getAttribute('data-testid'))).map((e) => e.getAttribute('data-testid').slice(5)).join(',')`);
    confere(ids === "atender,treino,avaliar,video-aluno,avisar,cobrar,vender,marcar,ficha", `os verbos na ordem, com o principal primeiro (${ids})`);
    const nomes = await ev(`[...document.querySelectorAll('[data-testid^="acao-"]')].filter((e) => !/^acao-(para-quem|tipo|porque|buscar|outro-aluno)$/.test(e.getAttribute('data-testid'))).map((e) => e.innerText.trim().replace(/\\s+/g, ' ')).join('|')`);
    confere(/Atender agora/.test(nomes) && /Vídeo para /.test(nomes) && /Montar ou atribuir treino/.test(nomes), `os nomes ensinam (${nomes})`);
    await foto("acao-escuro");
    await ev(`[...document.querySelectorAll('[data-testid="acao-para-quem"] button')].find((b) => b.innerText.trim() === 'Todos').click()`);
    await dormir(300);
    await clicarId(ev, "acao-avaliar");
    await dormir(600);
    confere(await existe(ev, "escolher-aluno"), "com Todos, o verbo que precisa de um nome pergunta para quem");
    await ev(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))`);
    await dormir(700);
    const visivel = await ev(`(() => { const n = document.querySelector('nav[aria-label="Menu principal"]'); return !!n && n.getBoundingClientRect().height > 20 && n.getAttribute('data-teclado') !== '1'; })()`);
    confere(visivel, "depois de fechar a folha o menu de baixo continua à vista");
  });
  confere(erros.filter(ruido).length === 0, "sem erros de console");
}

console.log("Vender desligado: continua à vista, apagado, com a explicação e o caminho para ligar");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/regras&tema=escuro`, async ({ ev, esperarTexto, foto }) => {
    confere(await esperarTexto("Vender aula avulsa e pacote", 12000), "Regras e combinados tem a regra Vender");
    await ev(`document.querySelector('button[role="switch"][aria-label="Vender aula avulsa e pacote"]').click()`);
    await dormir(900);
    confere((await ev(`document.querySelector('button[role="switch"][aria-label="Vender aula avulsa e pacote"]').getAttribute('aria-checked')`)) === "false", "a regra desliga");
    await ev(`history.pushState({}, "", "/treinador"); window.dispatchEvent(new PopStateEvent("popstate"))`);
    await dormir(1500);
    await ev(`document.querySelector('button.btn-mais').click()`);
    await dormir(700);
    confere(await existe(ev, "acao-vender"), "o verbo Vender não some da Ação");
    confere(await existe(ev, "vender-desligado"), "aparece a explicação de que está desligado");
    confere(await existe(ev, "ligar-vender"), "e o botão para ligar em Regras");
    await foto("vender-desligado");
    await clicarId(ev, "ligar-vender");
    await dormir(900);
    confere((await caminho(ev)).startsWith("/treinador/regras"), "o botão leva a Regras e combinados");
  });
  confere(erros.filter(ruido).length === 0, "sem erros de console");
}

console.log("Nomes que ensinam (menu, tela e aviso)");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador?fila=1")}&tema=escuro`, async ({ ev, esperarTexto }) => {
    confere(await esperarTexto("Fila de decisões", 12000), "o que era Atenção chama Fila de decisões");
  });
  confere(erros.filter(ruido).length === 0, "fila sem erros de console");
}
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/treinos&tema=escuro`, async ({ ev, esperarTexto }) => {
    confere(await esperarTexto("Biblioteca de exercícios", 12000), "chip Biblioteca de exercícios");
    const t = await ev(`document.body.innerText`);
    confere(/Biblioteca de treinos/.test(t), "aba e título Biblioteca de treinos");
    confere(await existe(ev, "treinos-ajustes"), "Ajustes de carga têm casa na Biblioteca de treinos, sem pendência");
  });
  confere(erros.filter(ruido).length === 0, "Biblioteca sem erros de console");
}
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/cardio&tema=escuro`, async ({ esperarTexto }) => {
    confere(await esperarTexto("Aula ao vivo", 12000), "Monitor ao vivo virou Aula ao vivo");
  });
  confere(erros.filter(ruido).length === 0, "Aula ao vivo sem erros de console");
}
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/mensagens&tema=escuro`, async ({ ev, esperarTexto, clicarTexto }) => {
    confere(await esperarTexto("Mensagens, vídeos e avisos", 12000), "título Mensagens, vídeos e avisos");
    const t = await ev(`document.body.innerText`);
    confere(!/Mensagens e avisos/.test(t), "o nome antigo saiu");
    await ev(`document.querySelector('[data-testid="receber-videos"]')?.click()`);
    await dormir(500);
    confere(await ev(`document.body.innerText.includes('Vídeos para corrigir')`), "o filtro da caixa chama Vídeos para corrigir");
    confere(!(await ev(`document.body.innerText.includes('Análise')`)), "sem resíduo de Análise IA");
  });
  confere(erros.filter(ruido).length === 0, "Mensagens sem erros de console");
}
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/mensagens?aba=enviar&tema=escuro`, async ({ ev, esperarTexto }) => {
    confere(await esperarTexto("Vídeo para o aluno", 12000), "o formato do Enviar chama Vídeo para o aluno");
    confere(!(await ev(`document.body.innerText.includes('Recado em vídeo')`)), "Recado em vídeo não aparece mais");
  });
  confere(erros.filter(ruido).length === 0, "Enviar sem erros de console");
}
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador&tema=escuro`, async ({ ev, esperarTexto }) => {
    await esperarTexto("Ver fila", 12000);
    const rotulos = await ev(`[...document.querySelectorAll('header button, header a')].map((b) => b.getAttribute('aria-label') || b.innerText.trim()).filter(Boolean).join('|')`);
    confere(/Menu da conta/.test(rotulos) && /Buscar função/.test(rotulos) && /Avisos/.test(rotulos), `o topo da Hoje tem conta, busca e avisos, com nome (${rotulos})`);
    await ev(`document.querySelector('[data-testid="ver-fila"]').click()`);
    await dormir(600);
    confere(await esperarTexto("Comece por aqui", 4000), "checklist de valor aparece em conta nova, em Ver fila");
    confere(await ev(`document.body.innerText.includes('Atender e treinar:')`), "o primeiro trabalho é Atender e treinar");
  });
  confere(erros.filter(ruido).length === 0, "Hoje sem erros de console");
}

console.log("Ficha do aluno: ações com nome, casa estável");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador/alunos/demo-2&tema=escuro`, async ({ ev, esperarTexto, foto }) => {
    confere(await esperarTexto("Vídeo para este aluno", 12000), "a ficha tem Vídeo para este aluno");
    for (const t of ["Cobrar este aluno", "Avaliar este aluno", "Relatório do aluno (PDF)", "Mensagens"]) confere(await ev(`document.body.innerText.includes(${q(t)})`), `a ficha tem ${t}`);
    await foto("ficha-acoes");
    await clicarId(ev, "video-deste-aluno");
    await dormir(1200);
    confere(await esperarTexto("Novo vídeo para o aluno", 8000), "o atalho abre o vídeo");
    const sel = await ev(`document.querySelector('select[aria-label="Para quem"]')?.value || ''`);
    confere(sel === "demo-2", `já vem com o aluno da ficha (${sel})`);
  });
  confere(erros.filter(ruido).length === 0, "ficha sem erros de console");
}

console.log("Aluno: Buscar função, + com 5 verbos, Meus vídeos, Pagar mensalidade");
for (const tema of ["escuro", "claro"]) {
  const { erros } = await sessao(`${base}?demo=aluno&ir=/aluno&tema=${tema}`, async ({ ev, esperarTexto, foto }) => {
    confere(await esperarTexto("Buscar função", 12000), `(${tema}) o aluno tem Buscar função no Início`);
    await clicarId(ev, "topo-buscar-funcao");
    await dormir(500);
    for (const [texto, id] of [["pix", "pagamentos"], ["bracelete", "bracelete"], ["vídeo", "tecnica"], ["agenda", "agenda"], ["meus vídeos", "meus-videos"], ["pagar mensalidade", "pagamentos"]]) {
      await digitar(ev, texto);
      await dormir(250);
      const lista = (await achados(ev)).split(",");
      confere(lista.slice(0, 3).includes(id), `(${tema}) aluno: "${texto}" acha ${id} (${lista.slice(0, 3).join(", ")})`);
    }
    await foto(`aluno-busca-${tema}`);
    await ev(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))`);
    await dormir(600);
    await ev(`document.querySelector('button[aria-label="Ações rápidas"]').click()`);
    await dormir(700);
    const ids = await ev(`[...document.querySelectorAll('[data-testid^="acao-"]')].map((e) => e.getAttribute('data-testid').slice(5)).join(',')`);
    confere(ids === "comecar,tecnica,cheguei,checkin,falar", `(${tema}) 5 verbos do aluno (${ids})`);
    await foto(`aluno-mais-${tema}`);
    await clicarId(ev, "acao-tecnica");
    await dormir(700);
    confere(await existe(ev, "tecnica-folha"), `(${tema}) Gravar vídeo de técnica abre a folha`);
  });
  confere(erros.filter(ruido).length === 0, `(${tema}) sem erros de console`);
}
{
  const { erros } = await sessao(`${base}?demo=aluno&ir=/aluno/avaliacao&tema=escuro`, async ({ ev, esperarTexto, foto }) => {
    confere(await esperarTexto("Meus vídeos", 12000), "Evolução tem a linha Meus vídeos");
    await clicarId(ev, "abrir-meus-videos");
    await dormir(900);
    confere((await caminho(ev)) === "/aluno/videos", "abre /aluno/videos");
    const n = await ev(`document.querySelectorAll('[data-testid="meu-video"]').length`);
    confere(n === 3, `lista os 3 vídeos de exemplo (${n})`);
    const t = await ev(`document.body.innerText`);
    confere(/Esperando seu personal/.test(t) && /Grave de novo/.test(t) && /Técnica aprovada/.test(t), "mostra o estado de cada vídeo");
    confere(/Desça a barra até o peito/.test(t), "mostra o comentário do personal");
    await foto("meus-videos");
  });
  confere(erros.filter(ruido).length === 0, "Meus vídeos sem erros de console");
}
{
  const { erros } = await sessao(`${base}?demo=aluno&ir=/aluno/perfil&tema=escuro`, async ({ ev, esperarTexto }) => {
    confere(await esperarTexto("Pagar mensalidade", 12000), "Conta chama Pagar mensalidade");
    confere(await existe(ev, "conta-buscar-funcao"), "Conta tem Buscar função");
  });
  confere(erros.filter(ruido).length === 0, "Conta sem erros de console");
}
{
  const { erros } = await sessao(`${base}?demo=aluno&ir=/aluno/treino?comecar=1&tema=escuro`, async ({ ev }) => {
    await dormir(3500);
    const c = await caminho(ev);
    confere(/^\/sessao/.test(c), `Começar treino abre a sessão direto (${c})`);
  });
  confere(erros.filter(ruido).length === 0, "Começar treino sem erros de console");
}
{
  const { erros } = await sessao(`${base}?demo=aluno&ir=/sessao&tema=escuro`, async ({ ev, esperarTexto, foto }) => {
    await dormir(2500);
    const botao = await ev(`!!document.querySelector('button[aria-label^="Correção de técnica"]')`);
    confere(botao, "a tela do exercício tem o botão Vídeo (Correção de técnica) fora do Detalhes");
    if (botao) {
      await ev(`document.querySelector('button[aria-label^="Correção de técnica"]').click()`);
      await dormir(600);
      confere(await ev(`document.querySelector('[role="dialog"]')?.innerText.includes('Correção de técnica')`), "o botão abre a folha Correção de técnica");
      await foto("correcao-tecnica");
    }
  });
  confere(erros.filter(ruido).length === 0, "Exercício sem erros de console");
}

if (falhas) {
  console.log(`\n${falhas} falha(s).`);
  process.exit(1);
}
console.log("\nTudo certo.");
