// Suporte entre o personal e a administração, em modo demonstração: assuntos de um toque, abrir chamado, conversar,
// resolver, e o lado da administração (fila por quem deve a resposta, contexto, respostas prontas, resolver).
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-suporte.mjs [pasta-para-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (nome, ok, detalhe = "") => {
  console.log(`${ok ? "OK " : "FALHOU"}  ${nome}${detalhe ? " — " + detalhe : ""}`);
  if (!ok) falhas++;
};
const semRuido = (erros) => erros.filter((e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e));
const preencher = (ev, seletor, texto) =>
  ev(`(() => {
    const t = document.querySelector(${JSON.stringify(seletor)});
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set.call(t, ${JSON.stringify(texto)});
    t.dispatchEvent(new Event("input", { bubbles: true }));
  })()`);
const semRolagemLateral = (ev) => ev("document.documentElement.scrollWidth <= window.innerWidth + 1");

// ---------- Personal ----------
{
  const { saida, erros } = await sessao(`${base}?demo=treinador&ir=/treinador/negocio&tema=escuro`, async ({ ev, temTexto, esperarTexto, clicarTexto, foto }) => {
    const r = {};
    // A entrada está em Negócio > Sua conta e mostra quantas respostas novas há.
    await esperarTexto("Sua conta", 12000);
    await dormir(900);
    r.entrada = await ev(`[...document.querySelectorAll('[data-testid="negocio-conta"] button')].some((b) => /Suporte/.test(b.innerText) && /resposta/.test(b.innerText))`);
    await foto("60-mais-suporte");
    await clicarTexto("Suporte", { seletor: "button" });
    r.lista = await esperarTexto("Seus chamados");
    r.respondido = await temTexto("Respondido");
    r.assuntos = await ev('document.querySelectorAll("[data-testid=assuntos-suporte] button").length');
    r.alvos = await ev('[...document.querySelectorAll("[data-testid=assuntos-suporte] button")].every((b) => b.getBoundingClientRect().height >= 44)');
    r.lateral1 = await semRolagemLateral(ev);
    await foto("61-suporte-personal");

    // Assunto de um toque: abre com o começo da mensagem pronto e só envia depois de completar.
    await clicarTexto("Algo não funciona");
    await dormir(600);
    r.modelo = await ev('document.querySelector("[data-testid=texto-chamado]")?.value.includes("Em que tela")');
    r.travado = await ev('document.querySelector("[data-testid=enviar-chamado]")?.disabled === true');
    await foto("62-novo-chamado");
    await preencher(ev, "[data-testid=texto-chamado]", "Encontrei algo que não funciona.\n\nEm que tela: Financeiro.\nO que aconteceu: o botão Cobrar não abre.");
    await dormir(300);
    r.liberado = await ev('document.querySelector("[data-testid=enviar-chamado]")?.disabled === false');
    await clicarTexto("Enviar ao suporte");
    r.aguardando = await esperarTexto("Aguardando o suporte", 4000);
    await foto("63-chamado-aberto");

    // Conversa: respostas prontas do personal e envio.
    r.prontas = await ev('document.querySelectorAll("[data-testid=respostas-rapidas] button").length >= 2');
    await preencher(ev, 'textarea[aria-label="Mensagem"]', "Testei de novo e continua.");
    await dormir(200);
    await ev('document.querySelector(\'button[aria-label="Enviar mensagem"]\').click()');
    r.enviou = await esperarTexto("Testei de novo e continua.", 4000);

    // Voltar e resolver o que a administração já respondeu.
    await clicarTexto("Suporte", { seletor: "button" });
    r.lista2 = await esperarTexto("Seus chamados");
    await clicarTexto("Dúvida sobre assinatura ou cobrança", { seletor: "[data-testid=linha-chamado]" });
    r.resposta = await esperarTexto("Registrei o seu pagamento");
    await foto("64-chamado-respondido");
    await clicarTexto("Resolvido, obrigado");
    r.resolvido = await esperarTexto("Chamado resolvido", 4000);
    r.reabrir = await temTexto("Ainda não resolveu? Reabrir");
    r.lateral2 = await semRolagemLateral(ev);
    return r;
  });
  confere("Suporte aparece em Negócio > Sua conta com as respostas novas", saida.entrada);
  confere("Lista mostra o chamado respondido e os assuntos", saida.lista && saida.respondido);
  confere("Os 9 assuntos de um toque existem e têm alvo de 44 px ou mais", saida.assuntos === 9 && saida.alvos);
  confere("O assunto abre a mensagem já escrita e só libera o envio depois de completar", saida.modelo && saida.travado && saida.liberado);
  confere("Chamado enviado abre a conversa aguardando o suporte", saida.aguardando);
  confere("Conversa tem respostas prontas e envia mensagem", saida.prontas && saida.enviou);
  confere("Resolvido, obrigado encerra e oferece reabrir", saida.lista2 && saida.resposta && saida.resolvido && saida.reabrir);
  confere("Sem rolagem lateral no celular", saida.lateral1 && saida.lateral2);
  confere("Sem erros de console (personal)", !semRuido(erros).length, semRuido(erros).slice(0, 2).join(" | "));
}

// ---------- Administração ----------
{
  const { saida, erros } = await sessao(`${base}?demo=admin&ir=/admin/suporte&tema=escuro`, async ({ ev, temTexto, esperarTexto, clicarTexto, foto }) => {
    const r = {};
    r.fila = await esperarTexto("Esperando você");
    r.quem = await temTexto("Camila Prado");
    r.selo = await ev('!!document.querySelector("nav[aria-label=\'Menu principal\'] .selo-pop")');
    r.avisos = await temTexto("Avisos de chamado neste aparelho");
    r.lateral1 = await semRolagemLateral(ev);
    await foto("65-suporte-admin");
    await clicarTexto("O vídeo do exercício não abre", { seletor: "[data-testid=linha-chamado]" });
    r.contexto = await esperarTexto("Teste grátis");
    r.alunos = await temTexto("Alunos ativos: 3");
    await foto("66-chamado-admin");

    // Resposta pronta (preenche o campo, dá para editar) e envio.
    await clicarTexto("Recebi, já estou vendo");
    await dormir(300);
    r.preencheu = await ev('document.querySelector(\'textarea[aria-label="Mensagem"]\').value.includes("já estou vendo")');
    await ev('document.querySelector(\'button[aria-label="Enviar mensagem"]\').click()');
    r.enviou = await esperarTexto("Aguardando o personal", 4000);
    await clicarTexto("Marcar como resolvido");
    r.resolvido = await esperarTexto("Chamado resolvido", 4000);
    await foto("67-chamado-resolvido-admin");
    r.reabrir = await temTexto("Reabrir chamado");
    r.lateral2 = await semRolagemLateral(ev);
    return r;
  });
  confere("Administração vê primeiro quem espera resposta dela, com o nome do personal", saida.fila && saida.quem);
  confere("Menu da administração mostra o selo e o cartão de avisos no aparelho", saida.selo && saida.avisos);
  confere("Chamado mostra o plano e os alunos do personal sem perguntar", saida.contexto && saida.alunos);
  confere("Resposta pronta preenche o campo e o envio passa a aguardar o personal", saida.preencheu && saida.enviou);
  confere("Marcar como resolvido funciona e oferece reabrir", saida.resolvido && saida.reabrir);
  confere("Sem rolagem lateral no celular", saida.lateral1 && saida.lateral2);
  confere("Sem erros de console (administração)", !semRuido(erros).length, semRuido(erros).slice(0, 2).join(" | "));
}

console.log(falhas ? `RESULTADO: ${falhas} falha(s)` : "RESULTADO: tudo ok");
process.exit(falhas ? 1 : 0);
