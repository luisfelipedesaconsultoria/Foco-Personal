// Tira as capturas de tela usadas na apresentação de vendas (design/apresentacao/).
// Modo demonstração, tema claro, em alta resolução (2x). O cadastro público usa o site publicado.
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/capturas-apresentacao.mjs design/apresentacao/capturas
import { sessao, dormir } from "./edge.mjs";

const pasta = process.argv[2];
const base = "http://localhost:5199/";
const ir = (ev, rota, espera = 2200) => ev(`history.pushState({}, "", ${JSON.stringify(rota)}); window.dispatchEvent(new PopStateEvent("popstate")); window.scrollTo(0, 0)`).then(() => dormir(espera));
const rolar = (ev, y) => ev(`window.scrollTo(0, ${y})`).then(() => dormir(500));
const celular = { largura: 390, altura: 844, escala: 2, pastaFotos: pasta };
const computador = { largura: 1280, altura: 800, escala: 2, pastaFotos: pasta };
const relatar = (nome, erros) => console.log(nome, erros.filter((e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg/i.test(e)).length ? "com erros de console" : "ok");

// ---------- Aluno (celular) ----------
{
  const { erros } = await sessao(`${base}?demo=aluno&ir=/aluno&tema=claro`, async ({ ev, clicarTexto, esperarTexto, foto }) => {
    await esperarTexto("Olá");
    await dormir(2500);
    await foto("aluno-inicio");
    await rolar(ev, 640);
    await foto("aluno-inicio-semana");
    await ir(ev, "/aluno/treino");
    await foto("aluno-treino");
    await ir(ev, "/sessao", 2500);
    await foto("aluno-sessao");
    await clicarTexto("Ver como fazer");
    await dormir(1500);
    await foto("aluno-sessao-video");
    await ir(ev, "/aluno/avaliacao");
    await foto("aluno-evolucao");
    await ir(ev, "/aluno/checkin");
    await foto("aluno-checkin");
    await ir(ev, "/aluno/pagamentos");
    await foto("aluno-pagamentos");
    await ir(ev, "/aluno/cardio");
    await foto("aluno-cardio");
    await ir(ev, "/aluno/perfil");
    await foto("aluno-perfil");
  }, celular);
  relatar("aluno", erros);
}

// ---------- Aluno em tema escuro ----------
{
  const { erros } = await sessao(`${base}?demo=aluno&ir=/aluno&tema=escuro`, async ({ esperarTexto, foto }) => {
    await esperarTexto("Olá");
    await dormir(2500);
    await foto("aluno-inicio-escuro");
  }, celular);
  relatar("aluno-escuro", erros);
}

// ---------- Treinador (celular) ----------
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador&tema=claro`, async ({ ev, clicarTexto, esperarTexto, foto }) => {
    await esperarTexto("Olá");
    await dormir(2500);
    await foto("treinador-inicio");
    await rolar(ev, 760);
    await foto("treinador-inicio-fazer-agora");
    await ir(ev, "/treinador/alunos");
    await foto("treinador-alunos");
    await ir(ev, "/treinador/alunos/demo-1", 2800);
    await foto("treinador-aluno");
    await rolar(ev, 700);
    await foto("treinador-aluno-meio");
    await ir(ev, "/treinador/treinos", 2800);
    await foto("treinador-biblioteca");
    await clicarTexto("ABC · Hipertrofia", { seletor: "button" });
    await dormir(900);
    await foto("treinador-previa-programa");
    await clicarTexto("Personalizar e atribuir");
    await dormir(1200);
    await foto("treinador-editor-programa");
    await clicarTexto("Vídeo e observação");
    await dormir(700);
    await foto("treinador-editor-video");
    await ir(ev, "/treinador/recados", 2800);
    await foto("treinador-recados");
    await clicarTexto("Novo vídeo para o aluno");
    await dormir(900);
    await foto("treinador-novo-recado");
    await ir(ev, "/treinador/videos", 2500);
    await foto("treinador-correcoes");
    await ir(ev, "/treinador/financeiro", 2500);
    await foto("treinador-financeiro");
    await clicarTexto("Nova cobrança");
    await dormir(800);
    await foto("treinador-nova-cobranca");
    await ir(ev, "/treinador/perfil", 2500);
    await foto("treinador-perfil");
    await rolar(ev, 760);
    await foto("treinador-perfil-regras");
    await ir(ev, "/treinador/notificacao", 2200);
    await foto("treinador-avisar");
    await ir(ev, "/treinador/publicar-relatorio", 2200);
    await foto("treinador-relatorio");
    await ir(ev, "/treinador/alunos/demo-1/relatorio", 2500);
    await foto("treinador-relatorio-aluno");
    await ir(ev, "/treinador/cardio", 2500);
    await foto("treinador-cardio");
  }, celular);
  relatar("treinador", erros);
}

// ---------- Treinador (computador) ----------
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador&tema=claro`, async ({ ev, esperarTexto, foto }) => {
    await esperarTexto("Olá");
    await dormir(2500);
    await foto("pc-inicio");
    await ir(ev, "/treinador/alunos");
    await foto("pc-alunos");
    await ir(ev, "/treinador/treinos", 2800);
    await foto("pc-treinos");
    await ir(ev, "/treinador/financeiro", 2500);
    await foto("pc-financeiro");
  }, computador);
  relatar("computador", erros);
}

// ---------- Administração (celular) ----------
{
  const { erros } = await sessao(`${base}?demo=admin&ir=/admin&tema=claro`, async ({ ev, esperarTexto, foto }) => {
    await esperarTexto("Plataforma");
    await dormir(2000);
    await foto("admin-visao");
    await ir(ev, "/admin/treinadores", 2500);
    await foto("admin-treinadores");
  }, celular);
  relatar("admin", erros);
}

// ---------- Cadastro público, no site publicado ----------
{
  const { erros } = await sessao("https://foco-personal-app.web.app/comecar", async ({ esperarTexto, foto }) => {
    await esperarTexto("Teste grátis");
    await dormir(2500);
    await foto("publico-comecar");
  }, { ...celular, altura: 1500 });
  relatar("cadastro", erros);
}
process.exit(0);
