// Monta a galeria. Estado: tema (padrão/escuro/claro) e estilo de ícone (auto/linha/duotone/solido).
const ESTADO = { tema: "padrao", icone: "auto" };
const TEMA_PADRAO = { a: "escuro", b: "claro", c: "escuro", d: "claro" };
const ICONE_PADRAO = { a: "linha", b: "linha", c: "solido", d: "duotone" };
const NOMES = { a: "Estúdio", b: "Painel", c: "Atleta", d: "Suave" };

const temaDe = (d) => (ESTADO.tema === "padrao" ? TEMA_PADRAO[d] : ESTADO.tema);
const estiloDe = (d) => (ESTADO.icone === "auto" ? ICONE_PADRAO[d] : ESTADO.icone);

function G(d) {
  return {
    i: (n, t = 20) => ic(n, estiloDe(d), t),
    t: (n, k = 1, t = 24) => (d === "d"
      ? `<span class="tile" style="--ts:${t + 12}px;--tr:13px;--tc:var(--p${k});--tk:var(--pk${k})">${ic(n, "linha", t)}</span>`
      : `<span class="tile" style="--ts:${t + 12}px;--tr:${d === "a" ? 4 : d === "c" ? 14 : 9}px;--tc:${d === "b" ? "var(--s2)" : "var(--ac)"};--tk:${d === "b" ? "var(--ink)" : "var(--acink)"}">${ic(n, "linha", t)}</span>`),
  };
}

const SB = `<span class="mono">9:41</span><i class="ilha"></i><span><svg width="16" height="11" viewBox="0 0 16 11" fill="currentColor"><rect x="0" y="7" width="3" height="4" rx="1"/><rect x="4.4" y="4.6" width="3" height="6.4" rx="1"/><rect x="8.8" y="2.2" width="3" height="8.8" rx="1"/><rect x="13.2" y="0" width="2.8" height="11" rx="1" opacity=".35"/></svg><svg width="24" height="12" viewBox="0 0 24 12" fill="none" stroke="currentColor"><rect x=".5" y=".5" width="20" height="11" rx="3.5" opacity=".5"/><rect x="2" y="2" width="14" height="8" rx="2" fill="currentColor" stroke="none"/><path d="M22 4v4" stroke-linecap="round" opacity=".5"/></svg></span>`;

function fone(d, inner) {
  return `<div class="ph d-${d}" data-t="${temaDe(d)}"><div class="sb">${SB}</div><div class="tela">${inner}</div><i class="home"></i></div>`;
}

const LEG = {
  sessao: {
    a: ["Estúdio", "Tipografia condensada gigante, linhas finas e um único bloco de cor para a ação principal."],
    b: ["Painel", "Série como tabela (o aluno vê a anterior ao lado), campos com rótulo e atalho no teclado do atendimento."],
    c: ["Atleta", "Números enormes e um botão de 68 px que dá para tocar suado, de pé, com uma mão."],
    d: ["Suave", "Cartão acolhedor, séries em fichas e passos grandes para ajustar carga e repetições."],
  },
  hoje: {
    a: ["Estúdio", "A manchete é o dia (“4 atendimentos hoje”). Números separados por filetes, agenda em linhas."],
    b: ["Painel", "Indicadores com tendência, agenda em tabela e o alerta como linha de ação."],
    c: ["Atleta", "O próximo atendimento é o herói da tela, com um botão para começar."],
    d: ["Suave", "Saudação, quatro resumos em cores calmas e a agenda em um cartão só."],
  },
  menu: {
    a: ["Estúdio", "Lista numerada e filetes: sem caixas, sem sombra."],
    b: ["Painel", "Busca no topo, grupos e ícones contidos. Cresce bem quando houver mais telas."],
    c: ["Atleta", "Grade de blocos grandes; o mais usado ganha a cor da marca."],
    d: ["Suave", "Listas agrupadas com ícone colorido, no jeito do iPhone."],
  },
  submenu: {
    a: ["Estúdio", "O item abre ali mesmo, com um fio vertical mostrando que os itens pertencem a ele."],
    b: ["Painel", "Caminho (Mais / Biblioteca) e abas no topo: o submenu vira navegação da própria tela."],
    c: ["Atleta", "Folha que sobe de baixo com blocos: o menu de trás continua visível."],
    d: ["Suave", "A tela empurra para a próxima, com título grande e botão Voltar."],
  },
};

function secaoTelas(chave, titulo, texto) {
  return `<div class="rot" id="t-${chave}">${titulo}</div><p class="sec-p" style="margin-top:-6px">${texto}</p>
  <div class="fila">${["a", "b", "c", "d"].map((d) => `<div class="col">${fone(d, TELAS[chave][d](G(d)))}<div class="leg"><b>${d.toUpperCase()} · ${LEG[chave][d][0]}</b>${LEG[chave][d][1]}</div></div>`).join("")}</div>`;
}

// ---------- botões e controles ----------
function botoes(d) {
  const g = G(d);
  const mk = {
    a: () => `
      <h4>Botões</h4><div class="lin" style="flex-direction:column;align-items:stretch"><button class="a-btn">Salvar plano <span>${seta}</span></button><button class="a-btn o">Duplicar treino <span>${g.i("novo", 18)}</span></button><div style="display:flex;gap:8px"><button class="a-btn g" style="flex:1;border:1px solid var(--ln)">Cancelar</button><button class="a-btn o" style="flex:1;color:#ff6a4d;border-color:#ff6a4d;justify-content:center">Excluir</button></div></div>
      <h4>Seleção</h4><div class="lin"><span class="a-tag ac" style="padding:7px 10px">Hipertrofia</span><span class="a-tag" style="padding:7px 10px">Força</span><span class="a-tag" style="padding:7px 10px">Emagrecimento</span></div>
      <div style="display:flex;margin-top:10px;border:1px solid var(--ln)">${["Semana", "Mês", "Ano"].map((x, i) => `<span style="flex:1;text-align:center;padding:9px 0;font:800 10.5px var(--fb);letter-spacing:.12em;text-transform:uppercase;${i === 1 ? "background:var(--ink);color:var(--bg)" : "color:var(--mut)"};${i ? "border-left:1px solid var(--ln)" : ""}">${x}</span>`).join("")}</div>
      <h4>Ícone e interruptor</h4><div class="lin"><span style="width:44px;height:44px;border:1px solid var(--ln);display:flex;align-items:center;justify-content:center">${g.i("busca", 20)}</span><span style="width:44px;height:44px;background:var(--ac);color:var(--acink);display:flex;align-items:center;justify-content:center">${g.i("novo", 22)}</span><span style="width:46px;height:24px;border:1px solid var(--ink);display:flex;justify-content:flex-end;padding:3px"><i style="width:16px;background:var(--ac)"></i></span><span style="font:700 12px var(--fb)">Avisar por Pix</span></div>`,
    b: () => `
      <h4>Botões</h4><div class="lin"><button class="b-btn p">Salvar plano <kbd>⌘S</kbd></button><button class="b-btn a">Iniciar</button><button class="b-btn">Duplicar</button></div><div class="lin" style="margin-top:8px"><button class="b-btn" style="border-color:transparent;background:none;color:var(--mut)">Cancelar</button><button class="b-btn" style="color:#e5484d;border-color:rgba(229,72,77,.4)">${g.i("novo", 15).replace('class="ic', 'style="transform:rotate(45deg)" class="ic')} Excluir</button></div>
      <h4>Seleção</h4><div class="lin"><span class="b-pill ac">Hipertrofia</span><span class="b-pill">Força</span><span class="b-pill">Emagrecimento</span></div>
      <div class="b-tabs" style="margin:12px 0 0;padding:0"><span>Semana</span><span class="on">Mês</span><span>Ano</span></div>
      <h4>Ícone e interruptor</h4><div class="lin"><span style="width:34px;height:34px;border:1px solid var(--ln);border-radius:9px;display:flex;align-items:center;justify-content:center">${g.i("busca", 17)}</span><span style="width:34px;height:34px;background:var(--ink);color:var(--bg);border-radius:9px;display:flex;align-items:center;justify-content:center">${g.i("novo", 17)}</span><span style="width:36px;height:20px;border-radius:10px;background:var(--ac);display:flex;justify-content:flex-end;padding:2px"><i style="width:16px;border-radius:50%;background:#fff"></i></span><span style="font:600 12.5px var(--fb)">Avisar por Pix</span></div>`,
    c: () => `
      <h4>Botões</h4><div class="lin" style="flex-direction:column;align-items:stretch"><button class="c-btn" style="height:60px;font-size:17px">Salvar plano</button><button class="c-btn s">Duplicar treino</button><div style="display:flex;gap:8px"><button class="c-btn s" style="flex:1;height:46px">Cancelar</button><button class="c-btn s" style="flex:1;height:46px;color:#ff5a36">Excluir</button></div></div>
      <h4>Seleção</h4><div class="lin"><span class="c-chip ac">Hipertrofia</span><span class="c-chip">Força</span><span class="c-chip ln">Emagrecimento</span></div>
      <div style="display:flex;background:var(--s2);border-radius:18px;padding:4px;margin-top:10px">${["Semana", "Mês", "Ano"].map((x, i) => `<span style="flex:1;text-align:center;padding:9px 0;border-radius:14px;font:800 12px var(--fb);${i === 1 ? "background:var(--ac);color:var(--acink)" : "color:var(--mut)"}">${x}</span>`).join("")}</div>
      <h4>Ícone e interruptor</h4><div class="lin"><span class="c-x" style="width:46px;height:46px">${g.i("busca", 20)}</span><span style="width:56px;height:56px;border-radius:20px;background:var(--ac);color:var(--acink);display:flex;align-items:center;justify-content:center">${g.i("novo", 26)}</span><span style="width:54px;height:30px;border-radius:15px;background:var(--ac);display:flex;justify-content:flex-end;padding:3px"><i style="width:24px;border-radius:50%;background:#0a0800"></i></span></div>`,
    d: () => `
      <h4>Botões</h4><div class="lin" style="flex-direction:column;align-items:stretch"><button class="d-btn">${g.i("feito", 20)} Salvar plano</button><button class="d-btn s">Duplicar treino</button><button class="d-btn t" style="color:#c2492b">Excluir treino</button></div>
      <h4>Seleção</h4><div class="lin"><span class="c-chip ac" style="background:var(--p2);color:var(--pk2)">Hipertrofia</span><span class="c-chip" style="background:var(--s2)">Força</span><span class="c-chip" style="background:var(--s2)">Emagrecimento</span></div>
      <div class="d-seg"><span>Semana</span><span class="on">Mês</span><span>Ano</span></div>
      <h4>Ícone e interruptor</h4><div class="lin"><span class="tile" style="--ts:44px;--tr:22px;--tc:var(--s2);--tk:var(--ink)">${ic("busca", "linha", 20)}</span><span class="tile" style="--ts:44px;--tr:22px">${ic("novo", "linha", 22)}</span><span style="width:50px;height:30px;border-radius:15px;background:var(--pk1);display:flex;justify-content:flex-end;padding:3px"><i style="width:24px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.25)"></i></span></div>`,
  };
  return `<div class="col"><div class="spec d-${d}" data-t="${temaDe(d)}">${mk[d]()}</div><div class="leg"><b>${d.toUpperCase()} · ${NOMES[d]}</b></div></div>`;
}

// ---------- ícones ----------
function familias() {
  const nomes = Object.keys(ICONES);
  const fam = (titulo, texto, estilo, extra = "") => `<div class="box ${extra}"><h4>${titulo}</h4><p>${texto}</p><div class="ics">${nomes.slice(0, 12).map((n) => (estilo === "tile" ? `<span class="tile" style="--ts:36px;--tr:11px;--tc:#f2b705;--tk:#16110a">${ic(n, "linha", 20)}</span>` : ic(n, estilo, 26))).join("")}</div></div>`;
  return `<div class="ic-fam">
    ${fam("Linha fina", "Contorno de 1,5 px, cantos arredondados. Sóbrio e técnico (direções A e B).", "linha")}
    ${fam("Duotone", "Contorno mais um fundo suave na cor do ícone. Dá volume sem pesar (direção D).", "duotone")}
    ${fam("Sólido", "Forma cheia com detalhes recortados. Forte e legível a distância (direção C).", "solido")}
    ${fam("Em bloco", "Ícone de linha dentro de um bloco colorido. Bom para menus e listas.", "tile")}
    ${fam("Linha fina no claro", "O mesmo desenho sobre fundo claro.", "linha", "cl")}
    ${fam("Duotone no claro", "O mesmo desenho sobre fundo claro.", "duotone", "cl")}
  </div>`;
}

function todosIcones() {
  return `<div class="ic-grid">${Object.entries(ICONES).map(([n, d]) => `<div class="ic-c"><div class="row">${ic(n, "linha", 26)}${ic(n, "duotone", 26)}${ic(n, "solido", 26)}</div><span>${d.rotulo}</span></div>`).join("")}</div>`;
}

function pagina() {
  return `
  <div class="pg">
    <header class="topo" id="topo">
      <h1>Propostas de layout, botões, menus e ícones</h1>
      <p>Quatro direções completas para o Foco Personal. Cada uma mostra as mesmas quatro telas (a sessão de treino do aluno, o Hoje do personal, o menu Mais e um submenu aberto), com botões, seleção e ícones no mesmo estilo. É só olhar, comparar e dizer qual você quer; dá para misturar (por exemplo, o menu da B com os ícones da D). Os dados são de exemplo e a cor de destaque segue a marca de cada personal.</p>
    </header>
    <div class="ctrl">
      <a class="nav" href="#direcoes">Direções</a><a class="nav" href="#telas">Telas</a><a class="nav" href="#botoes">Botões</a><a class="nav" href="#icones">Ícones</a><a class="nav" href="#escolha">Como seguir</a>
      <span class="grp"><b>Tema</b><span class="seg" id="seg-tema">${[["padrao", "Padrão"], ["escuro", "Escuro"], ["claro", "Claro"]].map(([v, r]) => `<button data-v="${v}" class="${ESTADO.tema === v ? "on" : ""}">${r}</button>`).join("")}</span></span>
      <span class="grp"><b>Ícones</b><span class="seg" id="seg-icone">${[["auto", "Da direção"], ["linha", "Linha"], ["duotone", "Duotone"], ["solido", "Sólido"]].map(([v, r]) => `<button data-v="${v}" class="${ESTADO.icone === v ? "on" : ""}">${r}</button>`).join("")}</span></span>
    </div>

    <h2 class="sec" id="direcoes">As quatro direções</h2>
    <p class="sec-p">Todas mantêm o que já funciona: toque grande, uma ação principal por tela e contraste bom. O que muda é a personalidade.</p>
    <div class="dirs">
      <div class="dcard"><h3><i>A</i> Estúdio</h3><p>Editorial e esportiva. Parece revista de academia premium: tipografia condensada em caixa alta, filetes finos, quase nada de sombra.</p><ul><li>Cantos quase retos</li><li>Cor da marca só na ação principal</li><li>Menu inferior reto, com marca no topo do item ativo</li></ul></div>
      <div class="dcard"><h3><i>B</i> Painel</h3><p>Profissional e densa, no estilo de ferramentas de trabalho. Boa para o personal que passa horas no app e para quando o sistema crescer.</p><ul><li>Tabelas, abas e busca global</li><li>Cantos de 10 px, bordas de 1 px</li><li>Indicadores com tendência</li></ul></div>
      <div class="dcard"><h3><i>C</i> Atleta</h3><p>Ousada e de impacto. Números enormes, blocos de cor e botão gigante: pensada para o aluno treinando, suado e de pé.</p><ul><li>Botão principal de 68 px</li><li>Menu inferior só com ícones (o ativo mostra o nome)</li><li>Submenus em folha que sobe de baixo</li></ul></div>
      <div class="dcard"><h3><i>D</i> Suave</h3><p>Acolhedora e calma, com cara de app de bem-estar. Cantos grandes, cores pastel e título em fonte com serifa.</p><ul><li>Listas agrupadas com ícone colorido</li><li>Submenus empurram a tela, com “Voltar”</li><li>Menu inferior flutuante</li></ul></div>
    </div>

    <h2 class="sec" id="telas">Telas lado a lado</h2>
    <p class="sec-p">Use os botões de tema e de ícones no topo para ver cada direção no claro e no escuro e com outro estilo de ícone.</p>
    ${secaoTelas("sessao", "1 · Sessão de treino (aluno)", "A tela que o aluno mais usa: exercício, série, carga e o botão de concluir. Já mostra a carga que vale para as próximas séries e o atalho de trocar o exercício.")}
    ${secaoTelas("hoje", "2 · Hoje (personal)", "A primeira tela do personal: o que precisa de atenção e o que vem a seguir.")}
    ${secaoTelas("menu", "3 · Menu Mais", "Onde ficam as telas que não cabem na barra inferior.")}
    ${secaoTelas("submenu", "4 · Submenu aberto (Biblioteca de treinos)", "Quatro jeitos de abrir um submenu sem perder o contexto.")}

    <h2 class="sec" id="botoes">Botões e controles</h2>
    <p class="sec-p">Botão principal, secundário, discreto e de risco; seleção (etiquetas e abas); botão de ícone e interruptor. Regra comum a todas: um botão principal por tela e alvo de toque mínimo de 44 px.</p>
    <div class="fila">${["a", "b", "c", "d"].map(botoes).join("")}</div>

    <h2 class="sec" id="icones">Ícones</h2>
    <p class="sec-p">Os ícones atuais são simples e genéricos (casa, pessoas, engrenagem). A proposta é um conjunto desenhado do zero para treino, numa grade de 24 px: halteres de verdade, cronômetro, chama de sequência, coração com pulso, kettlebell, degraus da periodização. O mesmo desenho existe em quatro estilos, então a escolha do estilo é independente da direção.</p>
    ${familias()}
    <div class="rot">Todos os ícones (linha, duotone e sólido)</div>
    ${todosIcones()}

    <h2 class="sec" id="escolha">Como seguir</h2>
    <p class="sec-p">Escolha uma direção (ou uma mistura) e o estilo de ícone. Eu aplico em etapas, sem mexer no que funciona: primeiro as cores, tipografia e componentes base (botões, etiquetas, campos); depois o menu e a navegação; depois as telas de treino do aluno; por último o restante. Cada etapa é testada e só vai ao ar com a sua aprovação.</p>
  </div>`;
}

function montar() {
  document.getElementById("raiz").innerHTML = pagina();
  const prender = (id, chave) => document.querySelectorAll(`#${id} button`).forEach((b) => b.addEventListener("click", () => {
    const y = window.scrollY;
    ESTADO[chave] = b.dataset.v;
    montar();
    window.scrollTo(0, y);
  }));
  prender("seg-tema", "tema");
  prender("seg-icone", "icone");
}
montar();
