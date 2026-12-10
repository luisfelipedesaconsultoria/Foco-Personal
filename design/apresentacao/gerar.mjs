// Gera a apresentação de vendas do Foco Personal (HTML + PDF) com prints reais das telas.
//   1) node scripts/capturas-apresentacao.mjs design/apresentacao/capturas   (tira os prints)
//   2) node design/apresentacao/gerar.mjs                                    (monta o HTML e o PDF)
// Saída: design/apresentacao/index.html e design/apresentacao/Foco-Personal-Apresentacao.pdf
import { writeFileSync, copyFileSync, existsSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dirname, join } from "node:path";
import { sessao, dormir } from "../../scripts/edge.mjs";

const require = createRequire(import.meta.url);
const QRCode = require("qrcode");
const aqui = dirname(fileURLToPath(import.meta.url));
const raiz = join(aqui, "..", "..");
const LINK = "https://foco-personal-app.web.app/comecar";

if (!existsSync(join(aqui, "logo.png"))) copyFileSync(join(raiz, "public", "logo.png"), join(aqui, "logo.png"));
const qr = await QRCode.toDataURL(LINK, { margin: 1, width: 360, color: { dark: "#0E1A13", light: "#FFFFFF" } });

// ---------- peças ----------
const cap = (n) => `capturas/${n}.png`;
const phone = (n, { alt = 560, y = 0, z = 1, legenda } = {}) =>
  `<div class="celular" style="--alt:${alt}px;transform:translateY(${y}px);z-index:${z}"><img src="${cap(n)}" alt="${legenda || n}"></div>`;
const janela = (n, largura = 700) =>
  `<div class="janela" style="width:${largura}px"><div class="barra"><i></i><i></i><i></i><span>foco-personal-app.web.app</span></div><img src="${cap(n)}" alt="${n}"></div>`;
const pontos = (lista) => `<ul class="pontos">${lista.map((p) => `<li><b></b><span>${p}</span></li>`).join("")}</ul>`;
const etiqueta = (t) => `<div class="etiqueta">${t}</div>`;

const tres = (a, b, c) => phone(a, { alt: 480, y: 18, z: 1 }) + phone(b, { alt: 540, y: -8, z: 3 }) + phone(c, { alt: 480, y: 18, z: 2 });
let numero = 0;
const slides = [];
// texto à esquerda, mídia à direita (ou invertido)
const dupla = ({ tag, titulo, sub, lista, midia, escuro = false, inverter = false, larguraTexto = 450 }) => {
  slides.push(`<section class="slide ${escuro ? "escuro" : ""} ${inverter ? "inverso" : ""}">
    <div class="texto" style="flex-basis:${larguraTexto}px">${etiqueta(tag)}<h2>${titulo}</h2>${sub ? `<p class="sub">${sub}</p>` : ""}${lista ? pontos(lista) : ""}</div>
    <div class="midia">${midia}</div>
  </section>`);
};

// 1. Capa
slides.push(`<section class="slide escuro capa">
  <div class="texto" style="flex-basis:560px">
    <img class="logo-capa" src="logo.png" alt="Foco Personal">
    <h1>O app que faz o aluno <em>treinar, pagar e continuar.</em></h1>
    <p class="sub">Treino, cobrança por Pix, vídeo e acompanhamento do personal trainer em um só lugar. No celular do aluno, com a sua marca.</p>
    <div class="selos"><span>Teste grátis por 7 dias</span><span>Sem cartão</span><span>Funciona no iPhone e no Android</span></div>
  </div>
  <div class="midia">${phone("treinador-inicio", { alt: 540, y: 30, z: 1 })}${phone("aluno-inicio", { alt: 600, y: -10, z: 2 })}</div>
</section>`);

// 2. Problema
slides.push(`<section class="slide escuro problema">
  <div class="centro">
    ${etiqueta("O problema")}
    <h2 class="grande">Sua consultoria vive em cinco ferramentas.<br><em>E o aluno some sem você ver.</em></h2>
    <div class="cartoes">
      <div><strong>WhatsApp</strong><span>O treino vai em texto ou PDF e se perde na conversa.</span></div>
      <div><strong>Planilha</strong><span>Carga, evolução e medidas em arquivos soltos.</span></div>
      <div><strong>Pix na mão</strong><span>Cobrança no constrangimento e comprovante por foto.</span></div>
      <div><strong>Vídeos soltos</strong><span>Correção de execução no zap, sem histórico.</span></div>
      <div><strong>Ninguém avisa</strong><span>Quem parou de treinar você descobre quando já cancelou.</span></div>
    </div>
  </div>
</section>`);

// 3. Solução
slides.push(`<section class="slide solucao">
  <div class="centro">
    ${etiqueta("A solução")}
    <h2 class="grande">Um app para <em>treinar, cobrar e reter.</em></h2>
    <div class="tres">
      <div class="coluna">${phone("aluno-treino", { alt: 400 })}<h3>Treinar</h3><p>Programas A/B/C com vídeo em cada exercício e sessão guiada.</p></div>
      <div class="coluna">${phone("treinador-financeiro", { alt: 400 })}<h3>Cobrar</h3><p>Pix com QR code, painel do que entrou e do que atrasou.</p></div>
      <div class="coluna">${phone("treinador-inicio-fazer-agora", { alt: 400 })}<h3>Reter</h3><p>Alertas de quem vai sumir e mensagem pronta para chamar.</p></div>
    </div>
  </div>
</section>`);

// 4. Do cadastro ao primeiro treino
dupla({
  tag: "Como funciona",
  titulo: "Do cadastro ao primeiro treino em <em>minutos</em>.",
  sub: "Três passos, todos no celular.",
  lista: ["<b>1. Cadastre o aluno:</b> nome e WhatsApp. O app gera o link de acesso para você mandar.", "<b>2. Escolha um modelo e atribua:</b> 37 treinos e programas prontos, editáveis na hora.", "<b>3. Acompanhe:</b> o painel mostra quem treinou, quem sumiu e quem deve."],
  midia: tres("treinador-alunos", "treinador-previa-programa", "treinador-inicio"),
});

// 5. Aluno · início
dupla({
  tag: "Para o aluno · Início",
  titulo: "Abriu o app, <em>já sabe o que fazer.</em>",
  lista: ["Treino de hoje em destaque, com número de exercícios e tempo estimado", "Semana em bolinhas e meta definida pelo seu treinador", "Sequência de semanas seguidas, nível e conquistas (opcionais)", "Recado em vídeo do treinador logo no topo", "Mensalidade a vencer avisada no lugar certo"],
  midia: phone("aluno-inicio", { alt: 600, y: 0, z: 2 }) + phone("aluno-inicio-semana", { alt: 600, y: 0, z: 1 }),
});

// 6. Sessão
dupla({
  tag: "Para o aluno · Treino",
  titulo: "Uma série por vez. <em>Sem planilha, sem dúvida.</em>",
  lista: ["Contadores grandes de repetições e carga, fáceis de ajustar com a mão suada", "Descanso em tela cheia e comemoração ao terminar", "“Ver como fazer”: vídeo do exercício dentro do treino", "Recado do treinador no exercício certo", "Programa com vários dias (A/B/C): o aluno escolhe o dia ou avança"],
  midia: tres("aluno-treino", "aluno-sessao", "aluno-sessao-video"),
  escuro: true,
});

// 7. Biblioteca
dupla({
  tag: "Para o treinador · Treinos",
  titulo: "Comece com <em>131 exercícios</em> e 37 modelos prontos.",
  sub: "Nenhuma conta nova começa vazia.",
  lista: ["Todos os exercícios com vídeo de execução e explicação", "17 programas de vários dias: full body, ABC, ABCD, PPL, glúteos, em casa, 50+, corrida 5 km e mais", "Duplique, edite e guarde os seus próprios treinos", "Troque o vídeo pelo seu: basta colar um link do YouTube"],
  midia: phone("treinador-biblioteca", { alt: 560, y: 0, z: 1 }) + phone("treinador-previa-programa", { alt: 600, y: -10, z: 2 }),
});

// 8. Editor
dupla({
  tag: "Para o treinador · Atribuir",
  titulo: "Personalize na hora <em>de enviar ao aluno.</em>",
  lista: ["Troque exercícios, séries, repetições, carga e descanso", "Observação e vídeo por exercício", "Dias A, B, C... no mesmo programa", "Depois de enviado, ainda dá para ajustar o treino daquele aluno", "A semana do programa é contada sozinha"],
  midia: phone("treinador-editor-programa", { alt: 600, y: 0, z: 2 }) + phone("treinador-editor-video", { alt: 600, y: 0, z: 1 }),
  escuro: true,
});

// 9. Recado em vídeo
dupla({
  tag: "Diferencial · Recado em vídeo",
  titulo: "Seu rosto na tela do aluno, <em>todo dia que ele abre o app.</em>",
  sub: "Boas-vindas, explicação do programa, correção de técnica ou motivação.",
  lista: ["Grave na hora pela câmera, envie da galeria (até 100 MB) ou cole um link do YouTube", "Para todos os alunos ou só para um", "O aluno é avisado no celular e vê o selo “Novo”", "Você vê quantos já assistiram"],
  midia: tres("treinador-recados", "treinador-novo-recado", "aluno-inicio"),
});

// 10. Correções
dupla({
  tag: "Para o treinador · Correções",
  titulo: "Corrija a execução <em>sem depender do zap.</em>",
  sub: "O aluno grava o exercício e manda pelo app. Você responde no mesmo lugar.",
  lista: ["Fila de vídeos dos alunos com o que está pendente", "Aprove ou peça para repetir, com comentário", "Histórico guardado por aluno", "Os arquivos só abrem por link temporário"],
  midia: phone("treinador-correcoes", { alt: 600, y: 0, z: 2 }) + phone("aluno-sessao-video", { alt: 560, y: 14, z: 1 }),
  escuro: true,
});

// 11. Evolução
dupla({
  tag: "Acompanhamento · Evolução",
  titulo: "O aluno vê o resultado. <em>Você prova o seu trabalho.</em>",
  lista: ["Peso, cintura, % de gordura e engajamento por período, com comparação", "Check-in rápido do aluno (2 minutos) que vira dado para o treinador", "Relatório de acompanhamento para imprimir ou salvar em PDF", "Resumo da semana pronto para mandar por WhatsApp"],
  midia: tres("aluno-evolucao", "treinador-relatorio-aluno", "aluno-checkin"),
});

// 12. Retenção
dupla({
  tag: "Retenção · Início do treinador",
  titulo: "Saiba quem vai sumir <em>antes de sumir.</em>",
  lista: ["Receita do mês, % de alunos que treinaram na semana e alunos em risco", "Fila “Fazer agora”: vídeo para corrigir, cobrança atrasada, aluno sem treino", "“Quem chamar hoje”, com a mensagem de WhatsApp já escrita", "Lembrete automático por push às 9h para quem sumiu (ligue ou desligue)"],
  midia: janela("pc-inicio", 670),
  larguraTexto: 460,
  escuro: true,
});

// 13. Alunos (computador)
dupla({
  tag: "Alunos · Versão para computador",
  titulo: "Dezenas de alunos <em>sob controle.</em>",
  lista: ["Busca por nome e filtros: em risco, sem treino, convite pendente, inativos", "“Treinou há X dias” em cada aluno, quem precisa de atenção primeiro", "Menu lateral no computador e barra de baixo no celular", "A mesma conta nos dois, sem instalar nada"],
  midia: janela("pc-alunos", 680),
  larguraTexto: 440,
});

// 14. Pix
dupla({
  tag: "Financeiro · Pix",
  titulo: "Cobre sem constrangimento. <em>Receba direto na sua conta.</em>",
  lista: ["O aluno paga por QR code ou “copia e cola” com a sua chave Pix", "Painel: recebido no mês, a receber e atrasado", "Cobrança vencida com botão “Cobrar no WhatsApp”", "O aluno avisa que pagou e você dá a baixa", "Você escolhe a tolerância antes de bloquear o acesso: 0, 3, 7 ou 15 dias"],
  midia: tres("treinador-financeiro", "treinador-nova-cobranca", "aluno-pagamentos"),
  escuro: true,
});

// 15. Marca
dupla({
  tag: "Sua marca",
  titulo: "O app dos seus alunos <em>com a sua cara.</em>",
  lista: ["Escolha a cor da marca entre 7 opções com contraste garantido: vale para todos os seus alunos", "Foto de perfil para treinador e alunos", "Tema claro, escuro ou automático e tamanho de letra ajustável", "Instala na tela inicial do celular, sem passar pela loja"],
  midia: tres("treinador-perfil", "aluno-inicio", "aluno-inicio-escuro"),
});

// 16. Avisos
dupla({
  tag: "Comunicação · Avisos",
  titulo: "Fale com todos <em>ou com um só.</em>",
  lista: ["Notificação no celular para toda a base, só presencial, só online ou um aluno", "Modelos prontos: motivação, lembrete de pagamento, validação semanal", "Pré-visualização de como o aluno vai ver", "No iPhone, o aluno instala o app na tela inicial para receber os avisos"],
  midia: phone("treinador-avisar", { alt: 600, y: 0, z: 2 }) + phone("aluno-perfil", { alt: 560, y: 14, z: 1 }),
  escuro: true,
});

// 17. Motivação
dupla({
  tag: "Engajamento",
  titulo: "Constância vira <em>hábito e conquista.</em>",
  lista: ["Sequência semanal (e não diária), que respeita o dia de descanso", "Meta de 1 a 7 dias por semana, definida por aluno", "Nível, XP e conquistas: o treinador liga ou desliga", "Cartão “minha semana” na cor da marca para o aluno postar e te divulgar"],
  midia: phone("aluno-inicio-semana", { alt: 600, y: 0, z: 2 }) + phone("aluno-inicio-escuro", { alt: 560, y: 14, z: 1 }),
});

// 18. Cardio
dupla({
  tag: "Plano Completo · Cardio ao vivo",
  titulo: "A frequência cardíaca da turma <em>no telão.</em>",
  lista: ["Cada aluno conecta o bracelete ou a cinta Bluetooth", "O treinador vê todos em tempo real, com alerta de zona alta", "Modo turma, com código da sala, ou modo individual", "Histórico de cada sessão: média, máxima e calorias", "Funciona no Chrome do Android e no computador"],
  midia: phone("treinador-cardio", { alt: 600, y: 0, z: 2 }) + phone("aluno-cardio", { alt: 560, y: 14, z: 1 }),
  escuro: true,
});

// 19. Administração
dupla({
  tag: "Gestão da plataforma",
  titulo: "Quem administra enxerga <em>o negócio inteiro.</em>",
  lista: ["Treinadores, plano de cada um e período de teste", "Receita recorrente e quantos alunos a plataforma atende", "Funil de uso: convites, primeiro acesso, primeiro treino, cobranças", "Biblioteca de exercícios compartilhada com todos os treinadores"],
  midia: phone("admin-visao", { alt: 560, y: 14, z: 1 }) + phone("admin-treinadores", { alt: 600, y: -8, z: 2 }),
});

// 20. Segurança
dupla({
  tag: "Segurança e privacidade",
  titulo: "Dado de saúde tratado <em>com seriedade.</em>",
  lista: ["Acesso ao banco só pelo servidor: o navegador nunca fala direto com os dados", "Um treinador nunca vê alunos de outro (testes automáticos cobrem isso)", "Vídeos e recados em arquivo só abrem por link temporário", "O aluno baixa os próprios dados e exclui a conta quando quiser (LGPD)", "Questionário de saúde com termo no primeiro acesso e política de privacidade pública"],
  midia: phone("aluno-perfil", { alt: 600, y: 0, z: 1 }),
  escuro: true,
  larguraTexto: 520,
});

// 21. Planos e teste
slides.push(`<section class="slide planos">
  <div class="texto" style="flex-basis:620px">
    ${etiqueta("Comece hoje")}
    <h2>Teste <em>7 dias grátis.</em><br>Sem cartão.</h2>
    <p class="sub">Escolha o plano, crie a conta e cadastre seu primeiro aluno. Tudo liberado durante o teste.</p>
    <div class="planos-cartoes">
      <div class="plano">
        <h3>Essencial</h3>
        <p>Para organizar seus alunos, treinos e cobranças.</p>
        <ul><li>Alunos ilimitados</li><li>Programas A/B/C e biblioteca com vídeos</li><li>Cobrança por Pix e lembretes</li><li>Avisos no celular do aluno</li></ul>
      </div>
      <div class="plano destaque">
        <span class="selo">Mais completo</span>
        <h3>Completo</h3>
        <p>Tudo do Essencial, mais vídeo e acompanhamento ao vivo.</p>
        <ul><li>Recado em vídeo e correção de execução</li><li>Sala de cardio ao vivo</li><li>Painel de retenção dos alunos</li></ul>
      </div>
    </div>
    <p class="nota">O valor de cada plano é informado antes do fim do teste.</p>
  </div>
  <div class="midia">${phone("publico-comecar", { alt: 620, y: 0, z: 1 })}</div>
</section>`);

// 22. Encerramento
slides.push(`<section class="slide escuro final">
  <div class="centro">
    <img class="logo-capa" src="logo.png" alt="Foco Personal">
    <h2 class="grande">Seu próximo aluno <em>pode treinar hoje.</em></h2>
    <div class="qr"><img src="${qr}" alt="QR code do cadastro"><div><strong>Aponte a câmera e comece</strong><span>${LINK.replace("https://", "")}</span></div></div>
  </div>
</section>`);

const total = slides.length;
const comRodape = slides.map((s, i) => s.replace(/<\/section>$/, `<div class="rodape"><span>Foco Personal</span><span>${i + 1} / ${total}</span></div></section>`));

const css = `
@page { size: 1280px 720px; margin: 0; }
* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { background: #888; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body { font-family: "Inter", system-ui, sans-serif; color: #0E1A13; }
.slide { width: 1280px; height: 720px; position: relative; overflow: hidden; display: flex; align-items: center; gap: 24px; padding: 56px 64px 64px; background: #F4F6F1; page-break-after: always; break-after: page; }
.slide.escuro { background: radial-gradient(900px 520px at 85% 8%, rgba(49,225,122,.20), transparent 62%), #0A120E; color: #F2F6F1; }
.slide.inverso { flex-direction: row-reverse; }
.texto { flex: 0 0 450px; display: flex; flex-direction: column; justify-content: center; position: relative; z-index: 5; }
.midia { flex: 1; min-width: 0; display: flex; align-items: center; justify-content: center; position: relative; }
.etiqueta { align-self: flex-start; font: 800 12px/1 "Inter"; letter-spacing: .12em; text-transform: uppercase; color: #0B6B3A; background: rgba(31,190,106,.16); padding: 8px 12px; border-radius: 99px; margin-bottom: 18px; }
.escuro .etiqueta { color: #31E17A; background: rgba(49,225,122,.14); }
h1, h2, h3 { font-family: "Space Grotesk", "Inter", sans-serif; letter-spacing: -.02em; }
h2 { font-size: 42px; line-height: 1.07; font-weight: 700; }
h2 em, h1 em { font-style: normal; color: #14A85B; }
.escuro h2 em, .escuro h1 em { color: #31E17A; }
.sub { font-size: 18px; line-height: 1.45; margin-top: 14px; color: #4C5B52; }
.escuro .sub { color: #B8C4BB; }
.pontos { list-style: none; margin-top: 22px; display: grid; gap: 11px; }
.pontos li { display: flex; gap: 12px; font-size: 16px; line-height: 1.4; color: #26352C; }
.escuro .pontos li { color: #DCE6DE; }
.pontos b { flex: 0 0 9px; height: 9px; margin-top: 7px; border-radius: 50%; background: #1FBE6A; }
.pontos li span b { background: none; width: auto; height: auto; margin: 0; display: inline; font-weight: 800; color: inherit; border-radius: 0; }
.celular { position: relative; height: var(--alt); aspect-ratio: 390 / 844; border-radius: 40px; border: 9px solid #0B0F0D; background: #000; box-shadow: 0 28px 50px rgba(8,20,13,.32), 0 0 0 1.5px rgba(255,255,255,.08); overflow: hidden; flex: none; }
.celular + .celular { margin-left: -38px; }
.celular img { width: 100%; height: 100%; object-fit: cover; object-position: top; display: block; }
.janela { border-radius: 14px; overflow: hidden; background: #fff; border: 1px solid #CED5CB; box-shadow: 0 28px 54px rgba(8,20,13,.30); flex: none; }
.janela .barra { display: flex; align-items: center; gap: 7px; height: 34px; padding: 0 14px; background: #E8ECE5; border-bottom: 1px solid #D3D9D0; }
.janela .barra i { width: 10px; height: 10px; border-radius: 50%; background: #BCC4B9; }
.janela .barra span { margin-left: 12px; flex: 1; max-width: 300px; background: #fff; border-radius: 99px; padding: 5px 12px; font-size: 11px; color: #6A7A70; }
.janela img { width: 100%; display: block; }
.centro { width: 100%; display: flex; flex-direction: column; align-items: center; text-align: center; }
h2.grande { font-size: 46px; max-width: 980px; }
.capa h1 { font-size: 46px; line-height: 1.04; font-weight: 700; }
.logo-capa { height: 78px; width: 78px; margin-bottom: 26px; border-radius: 20px; }
.selos { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 28px; }
.selos span { font-size: 13px; font-weight: 700; padding: 9px 14px; border-radius: 99px; border: 1.5px solid rgba(49,225,122,.45); color: #31E17A; }
.problema .cartoes { display: grid; grid-template-columns: repeat(5, 1fr); gap: 14px; margin-top: 44px; width: 100%; }
.problema .cartoes div { text-align: left; background: rgba(255,255,255,.06); border: 1px solid rgba(255,255,255,.10); border-radius: 18px; padding: 20px 18px; min-height: 168px; }
.problema .cartoes strong { display: block; font: 700 19px "Space Grotesk"; color: #31E17A; margin-bottom: 10px; }
.problema .cartoes span { font-size: 14.5px; line-height: 1.45; color: #C9D5CC; }
.solucao .tres { display: grid; grid-template-columns: repeat(3, 1fr); gap: 36px; margin-top: 12px; width: 100%; max-width: 1000px; }
.solucao .coluna { display: flex; flex-direction: column; align-items: center; }
.solucao .coluna .celular { margin-bottom: 14px; }
.solucao h3 { font-size: 26px; }
.solucao p { font-size: 15px; color: #4C5B52; margin-top: 6px; max-width: 270px; line-height: 1.4; }
.planos .planos-cartoes { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-top: 22px; }
.plano { position: relative; background: #fff; border: 2px solid #D3D9D0; border-radius: 20px; padding: 18px; }
.plano.destaque { border-color: #1FBE6A; background: #E3F5EA; }
.plano h3 { font-size: 22px; }
.plano p { font-size: 13px; color: #4C5B52; margin-top: 4px; line-height: 1.35; }
.plano ul { list-style: none; margin-top: 12px; display: grid; gap: 7px; }
.plano li { font-size: 13px; padding-left: 20px; position: relative; line-height: 1.3; }
.plano li::before { content: ""; position: absolute; left: 2px; top: 5px; width: 8px; height: 8px; border-radius: 50%; background: #1FBE6A; }
.plano .selo { position: absolute; top: -11px; right: 14px; font-size: 11px; font-weight: 800; background: #1FBE6A; color: #04210F; padding: 5px 10px; border-radius: 99px; }
.planos .nota { font-size: 13px; color: #4C5B52; margin-top: 14px; }
.final .qr { display: flex; align-items: center; gap: 22px; margin-top: 38px; background: #fff; color: #0E1A13; border-radius: 24px; padding: 18px 28px 18px 18px; text-align: left; }
.final .qr img { width: 150px; height: 150px; }
.final .qr strong { display: block; font: 700 24px "Space Grotesk"; }
.final .qr span { display: block; margin-top: 6px; font-size: 16px; color: #14804A; font-weight: 700; }
.rodape { position: absolute; left: 64px; right: 64px; bottom: 22px; display: flex; justify-content: space-between; font-size: 11px; font-weight: 700; letter-spacing: .06em; color: #8A978E; text-transform: uppercase; }
.escuro .rodape { color: #5E6F64; }
`;

const html = `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>Foco Personal — Apresentação</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<style>${css}</style></head><body>${comRodape.join("\n")}</body></html>`;
writeFileSync(join(aqui, "index.html"), html);
console.log(`HTML: ${total} slides`);

// ---------- PDF ----------
const pdf = join(aqui, "Foco-Personal-Apresentacao.pdf");
await sessao(pathToFileURL(join(aqui, "index.html")).href, async ({ ev, cmd }) => {
  await ev("document.fonts.ready.then(() => true)");
  await dormir(2500);
  const imagensOk = await ev("[...document.images].every((i) => i.complete && i.naturalWidth > 0)");
  console.log("imagens carregadas:", imagensOk);
  const r = await cmd("Page.printToPDF", { printBackground: true, preferCSSPageSize: true, displayHeaderFooter: false });
  writeFileSync(pdf, Buffer.from(r.result.data, "base64"));
}, { largura: 1280, altura: 720, escala: 1 });
console.log("PDF:", pdf);
process.exit(0);
