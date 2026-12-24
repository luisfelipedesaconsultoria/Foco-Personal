// Teste do recado em vídeo em modo demonstração: o aluno vê o card na tela inicial
// e o treinador publica um recado por link do YouTube.
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-recados.mjs [pasta-para-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (nome, ok, detalhe = "") => {
  console.log(`${ok ? "OK " : "FALHOU"}  ${nome}${detalhe ? " — " + detalhe : ""}`);
  if (!ok) falhas++;
};
const semRuido = (erros) => erros.filter((e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e));

// ---------- Aluno: card na tela inicial ----------
{
  const { saida, erros } = await sessao(`${base}?demo=aluno&tema=escuro`, async ({ temTexto, esperarTexto, clicarTexto, foto }) => {
    const r = {};
    r.card = await esperarTexto("Do seu treinador");
    r.titulo = await temTexto("Bem-vindo! Como vamos trabalhar");
    r.novo = await temTexto("Novo");
    r.outros = await temTexto("Outros recados");
    await foto("30-aluno-recado");
    await clicarTexto("Assistir ao vídeo");
    await dormir(1200);
    await foto("31-aluno-recado-play");
    return r;
  });
  confere("Aluno vê o card do recado na tela inicial", saida.card && saida.titulo && saida.novo);
  confere("Card lista os outros recados", saida.outros);
  confere("Sem erros de console (aluno)", !semRuido(erros).length, semRuido(erros).slice(0, 2).join(" | "));
}

// ---------- Treinador: lista, novo recado, publicar por link ----------
{
  const { saida, erros } = await sessao(`${base}?demo=treinador&ir=/treinador/recados&tema=escuro`, async ({ ev, temTexto, esperarTexto, clicarTexto, foto }) => {
    const r = {};
    r.lista = await esperarTexto("2 de 3 viram");
    await foto("32-treinador-recados");
    await clicarTexto("Novo vídeo para o aluno");
    await dormir(700);
    r.sheet = (await temTexto("Gravar agora")) && (await temTexto("Link do YouTube"));
    await foto("33-treinador-novo-recado");
    await clicarTexto("Link do YouTube", { seletor: "[aria-pressed]" });
    await ev(`(() => {
      const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set;
      const t = document.querySelector('input[aria-label="Título do vídeo"]');
      set.call(t, "Teste");
      t.dispatchEvent(new Event("input", { bubbles: true }));
      const l = document.querySelector('input[aria-label="Link do YouTube"]');
      set.call(l, "https://youtu.be/pCPyqW60Wuk");
      l.dispatchEvent(new Event("input", { bubbles: true }));
    })()`);
    await dormir(400);
    await foto("34-treinador-link-previa");
    await clicarTexto("Publicar para todos");
    r.publicou = await esperarTexto("Vídeo publicado", 4000);
    return r;
  });
  confere("Treinador vê os recados e quantos alunos viram", saida.lista);
  confere("Formulário de novo recado abre (gravar e YouTube)", saida.sheet);
  confere("Publicar recado por link do YouTube funciona", saida.publicou);
  confere("Sem erros de console (treinador)", !semRuido(erros).length, semRuido(erros).slice(0, 2).join(" | "));
}

console.log(falhas ? `RESULTADO: ${falhas} falha(s)` : "RESULTADO: tudo ok");
process.exit(falhas ? 1 : 0);
