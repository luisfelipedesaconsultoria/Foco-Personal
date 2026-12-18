// Teste dos fluxos de programas de treino, vídeo e foto em modo demonstração.
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-programas.mjs [pasta-para-fotos]
import { sessao } from "./edge.mjs";

const pasta = process.argv[2];
const base = "http://localhost:5199/";
let falhas = 0;
const confere = (nome, ok, detalhe = "") => {
  console.log(`${ok ? "OK " : "FALHOU"}  ${nome}${detalhe ? " — " + detalhe : ""}`);
  if (!ok) falhas++;
};
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- Treinador: biblioteca, personalizar, atribuir ----------
{
  const { saida, erros } = await sessao(
    `${base}?demo=treinador&ir=/treinador/treinos&tema=escuro`,
    async ({ ev, clicarTexto, temTexto, esperarTexto, foto }) => {
      const r = {};
      r.biblioteca = await esperarTexto("Programas e treinos");
      await foto("01-biblioteca");
      r.abriuModelo = await clicarTexto("ABC · Hipertrofia", { seletor: "button" });
      await dormir(700);
      // A prévia mostra um treino por vez: o primeiro já aparece, os outros vêm pelos botões A, B, C.
      await clicarTexto("B", { seletor: "[role=dialog] [aria-label=\"Treino do programa\"] button" });
      await dormir(300);
      r.previaDias = (await temTexto("B · Costas e bíceps")) && (await temTexto("Personalizar e atribuir"));
      await foto("02-previa");
      await clicarTexto("Personalizar e atribuir");
      await dormir(900);
      r.builder = await temTexto("Treinos do programa");
      r.chipsDias = await ev(`[...document.querySelectorAll('[aria-pressed]')].map(b => b.innerText.trim()).join('|')`);
      await foto("03-builder");
      // abre "Vídeo e observação" do primeiro exercício
      await clicarTexto("Vídeo e observação");
      await dormir(500);
      r.videoReconhecido = await temTexto("Vídeo do YouTube reconhecido");
      await foto("04-video-no-builder");
      // troca para o dia B e confere o primeiro exercício
      await clicarTexto("B", { seletor: "[role=dialog] [aria-pressed]" });
      await dormir(400);
      r.diaB = await temTexto("Puxada frontal");
      // adiciona um exercício do banco
      await clicarTexto("Adicionar exercício", { seletor: "button" });
      await dormir(500);
      r.banco = await temTexto("no treino");
      await clicarTexto("Hip thrust com barra", { seletor: "button" });
      await foto("05-banco");
      await clicarTexto("Pronto", { seletor: "[role=dialog] button" });
      await dormir(400);
      r.adicionou = await temTexto("Hip thrust com barra");
      // escolhe aluno e atribui
      await ev(`(() => { const s = document.querySelector('select[aria-label="Aluno"]'); const o = [...s.options].find(o => o.value); s.value = o.value; s.dispatchEvent(new Event('change', { bubbles: true })); })()`);
      await clicarTexto("Atribuir ao aluno");
      await dormir(900);
      r.atribuiu = await temTexto("Treino atribuído");
      await foto("06-atribuido");
      return r;
    }
  );
  confere("Biblioteca com programas prontos", saida.biblioteca);
  confere("Prévia mostra os dias e o botão de personalizar", saida.previaDias);
  confere("Editor abre com os treinos do programa", saida.builder, saida.chipsDias);
  confere("Vídeo do YouTube é reconhecido no editor", saida.videoReconhecido);
  confere("Trocar de dia mostra os exercícios do dia", saida.diaB);
  confere("Banco de exercícios abre e adiciona", saida.banco && saida.adicionou);
  confere("Atribuir ao aluno funciona", saida.atribuiu);
  confere("Sem erros de console (treinador)", !erros.filter((e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg/i.test(e)).length, erros.slice(0, 2).join(" | "));
}

// ---------- Aluno: programa, vídeo, foto ----------
{
  const { saida, erros } = await sessao(
    `${base}?demo=aluno&ir=/aluno/treino&tema=claro`,
    async ({ ev, clicarTexto, temTexto, esperarTexto, foto }) => {
      const r = {};
      r.programa = await esperarTexto("Seus treinos");
      r.titulo = await temTexto("A · Peito e tríceps");
      r.videoLabel = await temTexto("Vídeo");
      await foto("10-aluno-treino");
      await ev(`[...document.querySelectorAll('button')].find((b) => b.innerText.split('\\n')[0].trim() === 'B' && b.innerText.includes('exercícios')).click()`);
      await dormir(800);
      if (await temTexto("Trocar e começar")) await clicarTexto("Trocar e começar"); // há série feita no treino de hoje: pede confirmação
      await dormir(2500);
      await ev(`history.pushState({}, "", "/aluno/treino"); window.dispatchEvent(new PopStateEvent("popstate"))`);
      await dormir(1500);
      r.trocouDia = await ev(`[...document.querySelectorAll('h1')].some((h) => h.innerText.toLowerCase().includes('b · costas e bíceps'))`);
      await foto("11-aluno-dia-b");
      await ev(`[...document.querySelectorAll('button')].find((b) => b.innerText.split('\\n')[0].trim() === 'A' && b.innerText.includes('exercícios')).click()`);
      await dormir(2500);
      // sessão: o exercício atual é o 2º do dia A (o 1º já vem feito na demonstração)
      await ev(`history.pushState({}, "", "/sessao"); window.dispatchEvent(new PopStateEvent("popstate"))`);
      await dormir(1500);
      r.recado = await temTexto("Recado");
      // O vídeo agora aparece direto na tela da sessão (sem precisar abrir nada).
      r.botaoVideo = await temTexto("Detalhes");
      await foto("12-sessao");
      await dormir(600);
      r.sheetVideo = await ev(`!!document.querySelector('iframe[title^="Vídeo"]')`);
      await foto("13-sessao-video");
      // perfil com foto
      await ev(`history.pushState({}, "", "/aluno/perfil"); window.dispatchEvent(new PopStateEvent("popstate"))`);
      await dormir(1500);
      r.foto = await temTexto("Adicionar foto");
      r.inputFoto = await ev(`!!document.querySelector('input[type=file][accept="image/*"]')`);
      await foto("14-aluno-perfil");
      return r;
    }
  );
  confere("Aluno vê o programa com os dias", saida.programa && saida.titulo);
  confere("Exercício com vídeo aparece marcado", saida.videoLabel);
  confere("Trocar de dia muda o treino", saida.trocouDia);
  confere("Sessão mostra botão de vídeo", saida.botaoVideo);
  confere("Vídeo aparece direto na sessão", saida.sheetVideo);
  confere("Perfil do aluno tem foto", saida.foto && saida.inputFoto);
  confere("Sem erros de console (aluno)", !erros.filter((e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg/i.test(e)).length, erros.slice(0, 2).join(" | "));
}

// ---------- Treinador e admin: foto ----------
for (const [papel, rota, rotulo] of [["treinador", "/treinador/perfil", "treinador"], ["admin", "/admin/configuracoes", "admin"]]) {
  const { saida, erros } = await sessao(`${base}?demo=${papel}&ir=${rota}&tema=escuro`, async ({ ev, temTexto, esperarTexto, foto }) => {
    const r = {};
    r.foto = await esperarTexto("Adicionar foto");
    r.inputFoto = await ev(`!!document.querySelector('input[type=file][accept="image/*"]')`);
    await foto(`20-${rotulo}-perfil`);
    return r;
  });
  confere(`Perfil de ${rotulo} tem foto`, saida.foto && saida.inputFoto);
  confere(`Sem erros de console (${rotulo})`, !erros.filter((e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg/i.test(e)).length, erros.slice(0, 2).join(" | "));
}

console.log(falhas ? `RESULTADO: ${falhas} falha(s)` : "RESULTADO: tudo ok");
process.exit(falhas ? 1 : 0);
