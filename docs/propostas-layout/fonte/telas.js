// Telas de exemplo das quatro direções. Todas usam os mesmos dados, para comparar lado a lado.
// `g` = { i(nome, tam), t(nome, cor, tam) } com o estilo de ícone escolhido.

const NAV = [["inicio", "Hoje"], ["atencao", "Atenção", 3], ["alunos", "Alunos"], ["mais", "Mais"]];
const CHEV = (g, t = 16) => g.i("chev", t);
const seta = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>`;
const chev = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 6 6 6-6 6"/></svg>`;
const chevB = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>`;
const chevE = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m15 6-6 6 6 6"/></svg>`;
const spark = (cor = "currentColor", pts = "0,16 12,13 24,15 36,9 48,11 60,5 72,7 84,2") => `<svg class="b-spark" viewBox="0 0 84 20" width="100%" height="22" preserveAspectRatio="none"><polyline points="${pts}" fill="none" stroke="${cor}" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/></svg>`;

const MENU = [
  ["Funciona sozinho", [["aviso", "Avisos e automações", "Lembretes e resumos já ligados"]]],
  ["Seus alunos", [["agenda", "Agenda", "Atendimentos, presença e horários"], ["financeiro", "Financeiro", "Cobranças, Pix e recibos"], ["mensagem", "Avisar alunos", "Um aluno ou todos"], ["meta", "Regras e combinados", "Atraso, faltas e reposição"]]],
  ["Seu material", [["treino", "Biblioteca de treinos", "Modelos e periodizações"], ["relatorio", "Modelos de avaliação", "Medidas, fotos e cardio"], ["video", "Correções de vídeo", "Responder a técnica"], ["cardio", "Aula ao vivo", "Treino e cardio em grupo"]]],
  ["Conta", [["perfil", "Perfil e plano", "Dados, marca e assinatura"]]],
];
const SUB = [["treino", "Modelos de treino", "24"], ["periodizacao", "Periodizações", "6"], ["kettlebell", "Programas prontos", "258"], ["busca", "Exercícios e vídeos", "446"]];

// ---------- barra de navegação de cada direção ----------
function nav(d, g, ativo = 0) {
  if (d === "a") return `<div class="a-nav">${NAV.map(([n, r, b], i) => `<div class="${i === ativo ? "on" : ""}">${g.i(n, 21)}${r}${b ? `<span class="bd">${b}</span>` : ""}</div>`).join("")}</div>`;
  if (d === "b") return `<div class="b-nav">${NAV.map(([n, r, b], i) => `<div class="${i === ativo ? "on" : ""}">${g.i(n, 19)}${r}${b ? `<span class="bd">${b}</span>` : ""}</div>`).join("")}</div>`;
  if (d === "c") return `<div class="c-nav">${NAV.map(([n, r, b], i) => `<div class="${i === ativo ? "on" : ""}">${g.i(n, 22)}${i === ativo ? r : ""}${b && i !== ativo ? `<span class="bd"></span>` : ""}</div>`).join("")}</div>`;
  return `<div class="d-nav">${NAV.map(([n, r, b], i) => `<div class="${i === ativo ? "on" : ""}">${g.i(n, 21)}${r}${b ? `<span class="bd">${b}</span>` : ""}</div>`).join("")}</div>`;
}

// ---------- SESSÃO DO ALUNO ----------
const sessao = {
  a: (g) => `<div class="rolagem a-pad" style="padding-top:4px">
    <div class="a-bars"><i class="on"></i><i class="mid"></i><i></i><i></i></div>
    <div class="a-kick"><span>Exercício 2 de 4</span><span class="mono">12:48</span></div>
    <h1 class="a-ttl" style="font-size:40px;margin:8px 0 12px">Supino inclinado<br>com halteres</h1>
    <div class="video" style="height:122px;border-radius:2px"><span class="pl">${g.i("video", 20)}</span></div>
    <div class="a-meta"><div><small>Série</small><b>1 / 3</b></div><div><small>Meta</small><b>8–12 reps</b></div><div><small>Descanso</small><b>90 s</b></div></div>
    <div style="display:flex;justify-content:space-between;font-size:11.5px;color:var(--mut);margin-top:10px"><span>Última vez · 12×22 · 12×22 · 12×22</span><b style="color:var(--ac)">Hoje: 24 kg</b></div>
    <div class="a-cnt"><div><small class="a-kick">Repetições</small><div class="v mono">12</div><div class="a-pm"><span>−</span><span>+</span></div></div><div><small class="a-kick">Carga</small><div class="v mono">22<small>KG</small></div><div class="a-pm"><span>−</span><span>+</span></div></div></div>
    <div style="margin-top:14px"><button class="a-btn">Série feita <span>${seta}</span></button></div>
    <div style="display:flex;justify-content:space-between;margin-top:4px"><button class="a-btn g" style="width:auto">${g.i("trocar", 15)}&nbsp;Trocar exercício</button><button class="a-btn g" style="width:auto">Pular</button></div>
  </div>`,
  b: (g) => `<div class="rolagem b-pad">
    <div class="b-cab"><div class="bc">Treino B <span>/</span> <b>Peito e tríceps</b></div><span class="b-tempo">12:48</span></div>
    <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:10px"><div><div style="font:650 19px/1.2 var(--fb);letter-spacing:-.02em">Supino inclinado com halteres</div><div style="font-size:12px;color:var(--mut);margin-top:3px">Exercício 2 de 4 · 3 séries · 8–12 reps · desc. 90 s</div></div></div>
    <div class="video" style="height:118px;border-radius:12px;margin-top:10px"><span class="pl" style="width:38px;height:38px">${g.i("video", 17)}</span></div>
    <div class="b-card" style="margin-top:10px"><table class="b-tab"><tr><th>Série</th><th>Reps</th><th>Carga</th><th>Anterior</th><th></th></tr>
      <tr class="cur"><td><b>1</b></td><td class="mono">12</td><td class="mono">22 kg</td><td style="color:var(--mut)">12 × 22</td><td></td></tr>
      <tr><td>2</td><td class="mono" style="color:var(--mut)">12</td><td class="mono" style="color:var(--mut)">24,5 kg</td><td style="color:var(--mut)">12 × 22</td><td></td></tr>
      <tr><td>3</td><td class="mono" style="color:var(--mut)">10</td><td class="mono" style="color:var(--mut)">24,5 kg</td><td style="color:var(--mut)">12 × 22</td><td></td></tr></table></div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px">
      <div class="b-fld"><div><small>Repetições</small><b class="mono">12</b></div><div class="st"><span>+</span><span>−</span></div></div>
      <div class="b-fld"><div><small>Carga (kg)</small><b class="mono">22</b></div><div class="st"><span>+</span><span>−</span></div></div></div>
    <div style="font-size:11.5px;color:var(--mut);margin-top:8px;display:flex;gap:6px;align-items:center">${g.i("feito", 14)} A carga muda também nas séries 2 e 3.</div>
    <div class="b-card" style="margin-top:10px;padding:9px 12px;font-size:12px"><b>Recado do treinador</b> · Desça em 3 segundos e não deixe os ombros subirem.</div>
    <div style="display:flex;gap:8px;margin-top:12px"><button class="b-btn" style="flex:none">${g.i("trocar", 16)} Trocar</button><button class="b-btn a" style="flex:1">Concluir série <kbd>↵</kbd></button></div>
  </div>`,
  c: (g) => `<div class="rolagem c-pad">
    <div class="c-top"><span class="c-x">${g.i("novo", 18).replace('class="ic', 'style="transform:rotate(45deg)" class="ic')}</span><div class="c-prog"><i class="on"></i><i class="mid"></i><i></i><i></i></div><span class="c-chip">12:48</span></div>
    <div class="video" style="height:150px;border-radius:26px"><span class="pl">${g.i("video", 20)}</span></div>
    <div style="display:flex;gap:6px;margin:12px 0 6px"><span class="c-chip ac">Série 1 de 3</span><span class="c-chip">Descanso 90 s</span></div>
    <div class="c-t">Supino inclinado<br>com halteres</div>
    <div style="font:600 12px var(--fb);color:var(--mut);margin-top:7px">Última vez 12×22 · <b style="color:var(--ac)">hoje tente 24 kg</b></div>
    <div class="c-bignum"><div><small>Reps</small><div class="v mono">12</div><div class="pm"><span>−</span><span>+</span></div></div><div><small>Carga</small><div class="v mono">22<i>kg</i></div><div class="pm"><span>−</span><span>+</span></div></div></div>
    <div style="display:flex;gap:7px;margin:10px 0 12px"><span style="flex:1;height:8px;border-radius:4px;background:var(--ac)"></span><span style="flex:1;height:8px;border-radius:4px;background:var(--s2)"></span><span style="flex:1;height:8px;border-radius:4px;background:var(--s2)"></span></div>
    <button class="c-btn">Série feita ${seta.replace('width="16" height="16"', 'width="22" height="22"')}</button>
    <div style="display:flex;justify-content:center;gap:22px;margin-top:11px;font:700 12.5px var(--fb);color:var(--mut)"><span>Trocar exercício</span><span>Pular</span></div>
  </div>`,
  d: (g) => `<div class="rolagem d-pad">
    <div class="d-hi"><div class="d-back" style="padding:0">${chevE}<span>Treino B</span></div><span style="font:700 13px var(--fb);color:var(--mut)">12:48</span></div>
    <div class="d-card" style="padding:12px 12px 16px">
      <div class="video" style="height:128px;border-radius:20px"><span class="pl">${g.i("video", 20)}</span></div>
      <div style="font:700 11px var(--fb);color:var(--ac);letter-spacing:.1em;text-transform:uppercase;margin:12px 6px 2px;filter:brightness(.85)">Exercício 2 de 4</div>
      <div style="font:600 24px/1.1 var(--fd);margin:0 6px 12px">Supino inclinado com halteres</div>
      <div class="d-chips"><span class="on">S1<small>12 × 22 kg</small></span><span>S2<small>12 × 24,5</small></span><span>S3<small>10 × 24,5</small></span></div>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:10px">
      <div class="d-stp"><span class="b">−</span><div class="v"><b class="mono">12</b><small>repetições</small></div><span class="b">+</span></div>
      <div class="d-stp"><span class="b">−</span><div class="v"><b class="mono">22</b><small>quilos</small></div><span class="b">+</span></div></div>
    <div style="margin-top:12px"><button class="d-btn">${g.i("feito", 21)} Série feita</button><button class="d-btn t">Trocar exercício</button></div>
  </div>`,
};

// ---------- HOJE (painel do personal) ----------
const ag = [["08:00", "Rebeca Vaz", "Treino B · Peito e tríceps", "agora"], ["09:30", "Caio Mendes", "Avaliação física", ""], ["11:00", "Marina Lopes", "Treino A · Pernas", ""], ["17:30", "Turma funcional", "6 alunos", ""]];
const hoje = {
  a: (g) => `<div class="rolagem a-pad" style="padding-top:6px">
    <div class="a-kick"><span>Quinta · 10 dez</span><span>${g.i("aviso", 16)}</span></div>
    <div class="a-big" style="margin-top:8px">Hoje:<br>4 atendimentos</div>
    <div class="a-kpis"><div><b class="mono">38</b><small>Alunos ativos</small></div><div><b class="mono">R$ 1,2k</b><small>A receber</small></div><div><b class="mono">92%</b><small>Presença</small></div></div>
    <div class="a-alerta">${g.i("atencao", 22)}<div><b>3 alunos pararam de treinar</b>Faz mais de 7 dias sem registro</div></div>
    <div class="a-kick" style="margin:18px 0 2px"><span>Agenda de hoje</span><span>Ver tudo</span></div>
    <div class="a-agenda">${ag.slice(0, 3).map(([h, n, s, t]) => `<div class="l"><span class="h mono">${h}</span><div><b>${n}</b><small>${s}</small></div>${t ? `<span class="a-tag ac">${t}</span>` : ""}</div>`).join("")}</div>
  </div>${nav("a", g, 0)}`,
  b: (g) => `<div class="rolagem b-pad">
    <div class="b-cab"><div><div style="font:650 18px var(--fb);letter-spacing:-.02em">Hoje</div><div style="font-size:11.5px;color:var(--mut)">Quinta, 10 de dezembro</div></div><span class="b-pill">${g.i("aviso", 13)} 2 novos</span></div>
    <div class="b-kpi">
      <div><small>Alunos ativos ${g.i("alunos", 13)}</small><b class="mono">38</b><em>+3 no mês</em>${spark("#3fb97a")}</div>
      <div><small>A receber ${g.i("financeiro", 13)}</small><b class="mono">R$ 1.240</b><em class="neg">3 em atraso</em>${spark("#e5484d", "0,6 12,8 24,5 36,10 48,9 60,13 72,12 84,15")}</div>
    </div>
    <div class="b-card" style="margin-top:8px"><div class="b-row" style="border-bottom:1px solid var(--ln)"><span class="b-h" style="font-size:13px">Agenda de hoje</span><span style="margin-left:auto;font-size:11.5px;color:var(--mut)">4 atendimentos</span></div>
    ${ag.slice(0, 3).map(([h, n, s, t]) => `<div class="b-row"><span class="t">${h}</span><div><b>${n}</b><small>${s}</small></div>${t ? `<span class="b-pill ac" style="margin-left:auto">${t}</span>` : ""}</div>`).join("")}</div>
    <div class="b-card" style="margin-top:8px;padding:10px 12px"><div style="display:flex;justify-content:space-between;font-size:12px"><b>Treinos feitos na semana</b><span style="color:var(--mut)">86%</span></div><div style="display:flex;gap:5px;align-items:flex-end;height:38px;margin-top:8px">${[60, 80, 45, 90, 70, 30, 12].map((h) => `<i style="flex:1;height:${h}%;border-radius:3px;background:${h > 85 ? "var(--ac)" : "var(--s2)"};border:1px solid var(--ln)"></i>`).join("")}</div><div style="display:flex;justify-content:space-between;font-size:10px;color:var(--mut);margin-top:4px"><span>S</span><span>T</span><span>Q</span><span>Q</span><span>S</span><span>S</span><span>D</span></div></div>
    <div class="b-card" style="margin-top:8px"><div class="b-row"><span style="color:#e5484d">${g.i("atencao", 18)}</span><div><b>3 alunos sem treinar há 7+ dias</b><small>Sugestão: enviar um aviso</small></div><span class="b-pill rd" style="margin-left:auto">Ver</span></div></div>
  </div>${nav("b", g, 0)}`,
  c: (g) => `<div class="rolagem c-pad">
    <div style="display:flex;justify-content:space-between;align-items:center;padding:6px 0 0"><div><div style="font:700 13px var(--fb);color:var(--mut)">Quinta, 10 dez</div><div style="font:900 24px var(--fd);font-stretch:80%;text-transform:uppercase">Bom dia, Marina</div></div><span class="c-x">${g.i("aviso", 19)}</span></div>
    <div class="c-hero"><span class="bg">${g.i("treino", 150)}</span><small>Próximo · 08:00</small><div class="t">Rebeca Vaz</div><div style="font:700 14px var(--fb)">Treino B · Peito e tríceps</div><span class="go">Iniciar atendimento ${seta.replace('width="16" height="16"', 'width="16" height="16"')}</span></div>
    <div class="c-stats"><div><b class="mono">4</b><small>Hoje</small></div><div><b class="mono">38</b><small>Ativos</small></div><div><b class="mono" style="color:#ff5a36">3</b><small>Parados</small></div></div>
    <div class="c-h">Agenda<small>Ver tudo</small></div>
    <div class="c-lista">${ag.slice(1, 4).map(([h, n, s]) => `<div class="l"><span class="av mono">${h.slice(0, 2)}h</span><div><b>${n}</b><small>${s}</small></div></div>`).join("")}</div>
  </div>${nav("c", g, 0)}`,
  d: (g) => `<div class="rolagem d-pad">
    <div class="d-hi"><div><small>Quinta, 10 de dezembro</small><div class="d-big" style="font-size:28px">Boa tarde, Marina</div></div><span class="d-av">M</span></div>
    <div class="d-sum"><div class="s1">${g.t("agenda", 1, 26)}<small>Atendimentos hoje</small><b>4</b></div><div class="s2">${g.t("alunos", 2, 26)}<small>Alunos ativos</small><b>38</b></div><div class="s3">${g.t("financeiro", 3, 26)}<small>A receber</small><b>R$ 1,2k</b></div><div class="s4">${g.t("atencao", 4, 26)}<small>Precisam de você</small><b>3</b></div></div>
    <div class="d-sec">Agenda de hoje <small>Ver tudo</small></div>
    <div class="d-card d-ag">${ag.slice(0, 3).map(([h, n, s]) => `<div class="l"><span class="h mono">${h}</span><div><b>${n}</b><small>${s}</small></div></div>`).join("")}</div>
  </div>${nav("d", g, 0)}`,
};

// ---------- MENU (aba Mais) ----------
const menu = {
  a: (g) => `<div class="rolagem a-pad" style="padding-top:6px">
    <div class="a-big">Mais</div>
    ${(() => { let c = 0; return MENU.map(([t, itens]) => `<div class="a-grp">${t}</div><div class="a-lista" style="margin-top:0">${itens.map(([ic, n, s]) => `<div class="it"><span class="n">${String(++c).padStart(2, "0")}</span><div><b>${n}</b><small>${s}</small></div><span class="ar">${chev}</span></div>`).join("")}</div>`).join(""); })()}
  </div>${nav("a", g, 3)}`,
  b: (g) => `<div class="rolagem b-pad">
    <div class="b-cab"><div style="font:650 18px var(--fb);letter-spacing:-.02em">Mais</div></div>
    <div class="b-busca">${g.i("busca", 15)} Buscar tela ou aluno <kbd>⌘K</kbd></div>
    ${MENU.slice(1, 4).map(([t, itens]) => `<div class="b-grp">${t}</div>${itens.slice(0, 3).map(([ic, n, s]) => `<div class="b-li"><span class="bx">${g.i(ic, 16)}</span><div><b>${n}</b><small>${s}</small></div><span class="ct">${chev}</span></div>`).join("")}`).join("")}
  </div>${nav("b", g, 3)}`,
  c: (g) => `<div class="rolagem c-pad">
    <div class="c-h" style="margin-top:8px"><span style="font-size:28px">Mais</span><small>12 telas</small></div>
    <div class="c-grid">
      <div class="c-tile ac">${g.i("agenda", 26)}<div><b>Agenda</b><small>4 hoje</small></div></div>
      <div class="c-tile">${g.i("financeiro", 26)}<span class="ct">3</span><div><b>Financeiro</b><small>R$ 1.240</small></div></div>
      <div class="c-tile">${g.i("treino", 26)}<div><b>Biblioteca de treinos</b></div></div>
      <div class="c-tile">${g.i("mensagem", 26)}<div><b>Avisar alunos</b></div></div>
      <div class="c-tile">${g.i("video", 26)}<span class="ct">2</span><div><b>Correções de vídeo</b></div></div>
      <div class="c-tile">${g.i("cardio", 26)}<div><b>Aula ao vivo</b></div></div>
      <div class="c-tile">${g.i("relatorio", 26)}<div><b>Avaliações</b></div></div>
      <div class="c-tile">${g.i("perfil", 26)}<div><b>Perfil e plano</b></div></div>
    </div>
  </div>${nav("c", g, 3)}`,
  d: (g) => `<div class="rolagem d-pad" style="padding-top:0">
    <div class="d-big" style="font-size:34px;margin:2px 4px 2px">Mais</div>
    ${MENU.slice(1, 4).map(([t, itens]) => `<div class="d-gt">${t}</div><div class="d-list">${itens.slice(0, 3).map(([ic, n, s], k) => `<div class="it">${g.t(ic, ((k + (t.length % 4)) % 4) + 1, 30)}<div><b>${n}</b><small>${s}</small></div><span class="ar">${chev}</span></div>`).join("")}</div>`).join("")}
  </div>${nav("d", g, 3)}`,
};

// ---------- SUBMENU: Biblioteca de treinos aberta ----------
const submenu = {
  a: (g) => `<div class="rolagem a-pad" style="padding-top:6px">
    <div class="a-big">Mais</div>
    <div class="a-grp">Seus alunos</div>
    <div class="a-lista" style="margin-top:0"><div class="it"><span class="n">01</span><div><b>Agenda</b></div><span class="ar">${chev}</span></div><div class="it"><span class="n">02</span><div><b>Financeiro</b></div><span class="ar">${chev}</span></div></div>
    <div class="a-grp">Seu material</div>
    <div class="a-lista" style="margin-top:0"><div class="it" style="border-bottom:0"><span class="n" style="color:var(--ac)">03</span><div><b style="color:var(--ac)">Biblioteca de treinos</b></div><span class="ar" style="transform:rotate(90deg)">${chev}</span></div></div>
    <div class="a-ac">${SUB.map(([ic, n, c], k) => `<div class="it ${k === 1 ? "on" : ""}"><span>${n}</span><small class="mono">${c}</small></div>`).join("")}
      <div class="it" style="border:0;padding-top:14px"><button class="a-btn" style="height:44px;font-size:12px">Novo treino <span>${g.i("novo", 18)}</span></button></div></div>
    <div class="a-lista"><div class="it"><span class="n">04</span><div><b>Modelos de avaliação</b></div><span class="ar">${chev}</span></div></div>
  </div>${nav("a", g, 3)}`,
  b: (g) => `<div class="rolagem b-pad">
    <div class="b-cab"><div class="bc">Mais <span>/</span> <b>Biblioteca de treinos</b></div><button class="b-btn a" style="height:30px;font-size:12px;padding:0 10px">${g.i("novo", 14)} Novo</button></div>
    <div class="b-tabs"><span>Modelos</span><span class="on">Periodizações</span><span>Prontos</span></div>
    <div class="b-busca" style="margin:12px 0 8px">${g.i("busca", 15)} Buscar periodização <kbd>/</kbd></div>
    <div class="b-card">${[["Linear clássica", "8 semanas · iniciante", "ativa"], ["Ondulatória semanal", "12 semanas · intermediário", ""], ["Blocos de força", "10 semanas · avançado", ""], ["Preparação esportiva", "12 semanas · futebol", ""], ["Volume progressivo", "6 semanas · hipertrofia", ""]].map(([n, s, t]) => `<div class="b-row"><span class="bx" style="width:28px;height:28px;border-radius:8px;border:1px solid var(--ln);display:flex;align-items:center;justify-content:center">${g.i("periodizacao", 16)}</span><div><b>${n}</b><small>${s}</small></div>${t ? `<span class="b-pill ac" style="margin-left:auto">${t}</span>` : `<span style="margin-left:auto;color:var(--mut)">${chev}</span>`}</div>`).join("")}</div>
    <div style="font-size:11.5px;color:var(--mut);margin-top:8px;text-align:center">Atalho: <b>G</b> depois <b>P</b> abre periodizações</div>
  </div>${nav("b", g, 3)}`,
  c: (g) => `<div style="position:absolute;inset:0;opacity:.9"><div class="c-pad" style="padding-top:12px"><div class="c-h" style="margin-top:8px"><span style="font-size:28px">Mais</span><small>12 telas</small></div><div class="c-grid"><div class="c-tile">${g.i("agenda", 26)}<div><b>Agenda</b></div></div><div class="c-tile">${g.i("financeiro", 26)}<div><b>Financeiro</b></div></div><div class="c-tile ac">${g.i("treino", 26)}<div><b>Biblioteca de treinos</b></div></div><div class="c-tile">${g.i("mensagem", 26)}<div><b>Avisar alunos</b></div></div></div></div></div>
    <div class="c-dim" style="top:-40px"></div>
    <div class="c-sheet"><div class="gr"></div>
      <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:12px"><div class="c-t" style="font-size:24px">Biblioteca de treinos</div><span class="c-chip" style="height:26px;font-size:11px">258 prontos</span></div>
      <div class="c-grid">${SUB.map(([ic, n, c], k) => `<div class="c-tile" style="min-height:92px;background:var(--s2)">${g.i(ic, 24)}<span class="ct">${c}</span><div><b>${n}</b></div></div>`).join("")}</div>
      <button class="c-btn" style="margin-top:14px;height:58px;font-size:16px">${g.i("novo", 22)} Novo treino</button></div>`,
  d: (g) => `<div class="rolagem d-pad" style="padding-top:0">
    <div class="d-back">${chevE}<span>Mais</span></div>
    <div class="d-big" style="font-size:31px;margin:0 4px 2px">Biblioteca de treinos</div>
    <div class="d-seg"><span>Modelos</span><span class="on">Periodizações</span><span>Prontos</span></div>
    <div class="d-gt">Em uso</div>
    <div class="d-list"><div class="it">${g.t("periodizacao", 1, 34)}<div><b>Linear clássica</b><small>8 semanas · iniciante</small></div><span class="ar">${chev}</span></div></div>
    <div class="d-gt">Outras opções</div>
    <div class="d-list">${[["Ondulatória semanal", "12 semanas · intermediário", 2], ["Blocos de força", "10 semanas · avançado", 3], ["Preparação esportiva", "12 semanas · futebol", 4]].map(([n, s, k]) => `<div class="it">${g.t("periodizacao", k, 34)}<div><b>${n}</b><small>${s}</small></div><span class="ar">${chev}</span></div>`).join("")}</div>
    <button class="d-btn" style="margin-top:14px;height:50px;font-size:15px">${g.i("novo", 19)} Nova periodização</button>
  </div>${nav("d", g, 3)}`,
};

export const TELAS = { sessao, hoje, menu, submenu };
export { chevB, seta, chev };
