import React, { useEffect } from "react";
import useCaixa from "../../lib/useCaixa";
import TextoAjustado, { variantesDoNome } from "../TextoAjustado";
import { Avatar, ProgressRing } from "../ui";
import { FaixaCelebracao } from "./CardsAula";
import { MedalhaPosicao, COR_SEM_LEITURA, iniciaisDe } from "./AulaUI";
import { HR_ZONES } from "../../lib/calorieCalc";
import { mmss } from "../../lib/aoVivo";
import { marcosDaTurma, marcoDaTurma } from "../../lib/gamificacao";
import { avaliarMeta, etapaDaMeta, rotuloMeta, valorFormatado, TIPOS_META, META_XP } from "../../lib/metas";
import { suave } from "../../lib/tema";
import { IconFlame, IconTrophy, IconCheck, IconClose } from "../../icons";

// Telão do celular (em pé e deitado): TUDO cabe na tela, sem rolagem e sem texto cortado com "...".
// A tela mede o espaço que sobra e reparte: o placar ocupa o mínimo, os alunos dividem o resto e cada cartão ajusta as fontes ao
// seu tamanho. Quando um nome ou rótulo não cabe, a fonte diminui e, se ficar pequena demais, vira sigla (ver TextoAjustado).
// Cada cartão destaca, em números grandes, a frequência cardíaca e a META escolhida (calorias, esforço ou intensidade).
//   Em pé   placar em três blocos no topo, zonas e os alunos em grade.
//   Deitado placar à esquerda, alunos à direita.

const OURO = "#FFD23F";
const lim = (min, v, max) => Math.max(min, Math.min(max, v));
const T = TextoAjustado;

// Escolhe quantas colunas dão o maior cartão para N alunos numa caixa W x H (cartão de referência 170 x 140).
export function melhorGrade(n, W, H, gap = 8, refW = 170, refH = 140) {
  if (!n || W <= 0 || H <= 0) return { cols: 1, rows: 1, cw: Math.max(0, W), ch: Math.max(0, H) };
  let melhor = null;
  for (let cols = 1; cols <= n; cols++) {
    const rows = Math.ceil(n / cols);
    const cw = (W - 1 - gap * (cols - 1)) / cols;
    const ch = (H - 1 - gap * (rows - 1)) / rows;
    const escala = Math.min(cw / refW, ch / refH);
    if (!melhor || escala > melhor.escala + 0.001) melhor = { cols, rows, cw: Math.floor(cw), ch: Math.floor(ch), escala };
  }
  return melhor;
}

// Barra do tempo em cada zona; sem tempo ainda, só a trilha vazia.
function BarraZonas({ zonasSeg, altura }) {
  const total = (zonasSeg || []).reduce((x, y) => x + y, 0);
  return (
    <div className="flex w-full rounded-full overflow-hidden bg-surface2" style={{ height: altura }} role="img" aria-label="Tempo por zona">
      {total ? zonasSeg.map((s, i) => (s > 0 ? <div key={i} style={{ width: `${(s / total) * 100}%`, background: HR_ZONES[i].color }} /> : null)) : null}
    </div>
  );
}

const corDoCartao = (p) => (p.alerta ? "#FF3B3B" : p.zona?.color || COR_SEM_LEITURA);
const corTexto = (p, cor) => (p.alerta ? cor : `color-mix(in srgb, ${cor} 70%, rgb(var(--c-ink)))`);
const batida = (p) => (p.bpm && !p.semSinal ? { animationDuration: `${Math.max(0.35, 60 / p.bpm)}s` } : undefined);
const semLeitura = (p) => (p.status === "reconnecting" ? ["Reconectando o bracelete", "Reconectando", "Sem sinal"] : [p.erro, p.aguardando ? "Sem leitura ainda" : "Sem sinal", "Sem sinal", "S/ sinal"].filter(Boolean));

// O que cada meta mostra em destaque no cartão: rótulo (do longo ao curto) e unidade.
const DESTAQUE_META = {
  calorias: { rotulo: ["CALORIAS", "KCAL"], un: "kcal" },
  pontos: { rotulo: ["ESFORÇO", "PTS"], un: "pts" },
  intensa: { rotulo: ["INTENSIDADE", "INTENS.", "INT."], un: "min" },
};

// Dados do destaque do cartão: o número grande da meta (ou as calorias, sem meta), a cor e os textos de apoio.
function destaqueDoCartao(p, meta) {
  const av = meta ? avaliarMeta(meta, { calorias: p.calorias, zonasSeg: p.zonasSeg }) : null;
  if (!av) {
    return { av: null, rotulo: ["CALORIAS", "KCAL"], valor: String(p.calorias || 0), apoio: [`${p.pontos} pts`, `${p.pontos}`], cor: "#FF9A6C", bateu: false };
  }
  const d = DESTAQUE_META[meta.tipo];
  const etapa = etapaDaMeta(av.pct);
  const bateu = av.atingida;
  return {
    av,
    bateu,
    rotulo: bateu ? ["META BATIDA", "BATIDA", "OK"] : d.rotulo,
    valor: valorFormatado(meta, av.valor),
    apoio: bateu ? [`+${META_XP} XP · ${av.bruto}%`, `+${META_XP} XP`, `+${META_XP}`] : [`/ ${meta.alvo} ${d.un} · ${av.pct}%`, `/ ${meta.alvo} ${d.un}`, `/ ${meta.alvo}`],
    cor: bateu ? OURO : etapa.cor,
    etapa,
  };
}

function BarraMeta({ av, bateu, etapa, altura }) {
  return (
    <div className="rounded-full overflow-hidden bg-surface2" style={{ height: altura }} role="progressbar" aria-valuenow={av.pct} aria-valuemin={0} aria-valuemax={100} aria-label="Progresso da meta">
      <div className="h-full rounded-full transition-all duration-700" style={{ width: `${av.pct}%`, background: bateu ? "linear-gradient(90deg, #FFB020, #FFD23F)" : `linear-gradient(90deg, ${suave(etapa.cor, 70)}, ${etapa.cor})` }} />
    </div>
  );
}

// ---------- Cartão do aluno ----------

// Cartão baixo (muitos alunos numa tela curta): nome e zona numa linha, os dois números grandes e as barras.
function CartaoMicro({ p, w, h, meta }) {
  const cor = corDoCartao(p);
  const corTxt = corTexto(p, cor);
  const d = destaqueDoCartao(p, meta);
  const fNum = Math.round(lim(16, Math.min(h - 10 - 15 - 4 - (d.av ? 5 : 0) - 12 - 8, w * 0.3), 60));
  return (
    <div
      data-testid="card-aluno"
      data-tamanho="micro"
      data-meta-batida={d.bateu ? "sim" : undefined}
      className={`relative rounded-xl border overflow-hidden flex-shrink-0 ${p.alerta ? "animate-pulse" : ""}`}
      style={{ width: w, height: h, borderColor: p.alerta ? "#FF3B3B" : d.bateu ? OURO : suave(cor, p.semSinal ? 40 : 50), background: `linear-gradient(135deg, ${suave(cor, p.semSinal ? 24 : 20)}, rgb(var(--c-surface)) 68%)` }}
    >
      <div className="h-full flex flex-col" style={{ padding: 5, gap: 2 }}>
        <div className="flex items-center gap-1" style={{ height: 15 }}>
          <span className="rounded-full flex-shrink-0" style={{ width: 7, height: 7, background: cor }} />
          <div className="flex-1 min-w-0"><T textos={variantesDoNome(p.nome)} max={11.5} min={9.5} className="font-display font-bold" /></div>
          {d.bateu ? (
            <span data-testid="selo-meta-batida" className="pop flex-shrink-0 inline-flex" style={{ color: OURO }} aria-label="Meta batida"><IconTrophy size={13} /></span>
          ) : p.semSinal ? null : (
            <span className="font-extrabold flex-shrink-0" style={{ fontSize: 10.5, color: corTxt }}>Z{p.zona.zone}</span>
          )}
        </div>
        <div className="flex-1 min-h-0 grid items-center" style={{ gridTemplateColumns: "1fr 1fr", gap: 4 }}>
          <div className="min-w-0">
            <T textos={[p.semSinal ? "--" : String(p.bpm)]} max={fNum} min={12} className={`font-num leading-none tabular-nums ${p.semSinal ? "" : "batida"}`} style={{ color: corTxt, ...batida(p) }} />
            <T textos={["bpm", "FC"]} max={10} min={8.5} className="text-muted font-semibold" />
          </div>
          <div className="min-w-0 text-right">
            <T textos={[d.valor]} max={fNum} min={12} className="font-num leading-none tabular-nums text-right" style={{ color: d.cor }} />
            <T textos={d.av ? (d.bateu ? ["Meta batida", "OK"] : [`/ ${meta.alvo} ${DESTAQUE_META[meta.tipo].un}`, `/ ${meta.alvo}`]) : ["kcal"]} max={10} min={8.5} className="text-muted font-semibold text-right" />
          </div>
        </div>
        <BarraZonas zonasSeg={p.zonasSeg} altura={4} />
        {d.av && <BarraMeta av={d.av} bateu={d.bateu} etapa={d.etapa} altura={5} />}
      </div>
    </div>
  );
}

export function CartaoTelao({ p, w, h, meta }) {
  if (h < 100) return <CartaoMicro p={p} w={w} h={h} meta={meta} />;
  const s = lim(0.6, Math.min(w / 170, h / 140), 2.6);
  const pad = Math.round(lim(6, 8 * s, 18));
  const anel = Math.round(lim(32, 32 * s, 60));
  const traco = lim(2.5, 3 * s, 6);
  const fNome = lim(11, 12.5 * s, 24);
  const fPeq = lim(9.5, 10.5 * s, 16);
  const barZ = Math.round(lim(4, 5 * s, 10));
  const barM = Math.round(lim(5, 7 * s, 12));
  const cor = corDoCartao(p);
  const corTxt = corTexto(p, cor);
  const d = destaqueDoCartao(p, meta);
  const rodape = h >= 175;
  const linha = Math.round(fPeq * 1.3);
  // Os dois números (batimento e meta) ocupam o que sobra da altura, depois de reservar as outras linhas.
  const folga = h - 2 * pad - anel - barZ - (d.av ? barM : 0) - (rodape ? linha + 2 : 0) - 12 - 2 * linha;
  const fNum = Math.round(lim(18, Math.min(folga, 150), 150));
  const pct = p.semSinal ? null : Math.round(p.pct * 100);

  return (
    <div
      data-testid="card-aluno"
      data-tamanho="m"
      data-meta-batida={d.bateu ? "sim" : undefined}
      className={`relative rounded-2xl border overflow-hidden flex-shrink-0 ${p.alerta ? "animate-pulse" : ""}`}
      style={{
        width: w,
        height: h,
        borderColor: p.alerta ? "#FF3B3B" : d.bateu ? OURO : suave(cor, p.semSinal ? 40 : 50),
        background: `linear-gradient(135deg, ${suave(cor, p.semSinal ? 24 : 20)}, rgb(var(--c-surface)) 68%)`,
        boxShadow: d.bateu ? `0 8px 24px -14px ${OURO}` : p.semSinal ? undefined : `0 8px 24px -16px ${cor}`,
      }}
    >
      <div className="h-full flex flex-col" style={{ padding: pad, gap: 3 }}>
        <div className="flex items-center gap-1.5" style={{ height: anel }}>
          <div className="relative flex-shrink-0">
            <ProgressRing pct={p.semSinal ? 0 : Math.min(100, p.pct * 100)} size={anel} stroke={traco} color={cor}>
              <Avatar initials={p.iniciais || iniciaisDe(p.nome)} src={p.fotoUrl} color={cor} size={Math.round(anel - traco * 2 - 2)} />
            </ProgressRing>
            {p.posicao ? <MedalhaPosicao posicao={p.posicao} size={Math.round(lim(17, 17 * s, 26))} className="absolute -bottom-0.5 -left-1" /> : null}
          </div>
          <div className="min-w-0 flex-1">
            <T textos={variantesDoNome(p.nome)} max={fNome} min={10.5} className="font-display font-bold" />
            {p.semSinal ? (
              <T textos={semLeitura(p)} max={fPeq + 1} min={9} className="text-muted" />
            ) : (
              <T textos={[`Z${p.zona.zone} · ${p.zona.label}`, `Z${p.zona.zone}`]} max={fPeq + 1} min={9} className="font-extrabold" style={{ color: corTxt }} />
            )}
          </div>
          {d.bateu && (
            <span data-testid="selo-meta-batida" className="pop flex-shrink-0 rounded-full inline-flex items-center justify-center" style={{ width: anel * 0.6, height: anel * 0.6, background: OURO, color: "#1b1400" }} aria-label="Meta batida">
              <IconTrophy size={Math.round(anel * 0.38)} />
            </span>
          )}
        </div>

        {/* Os dois números grandes: frequência cardíaca e a meta escolhida. */}
        <div className="flex-1 min-h-0 grid items-center" style={{ gridTemplateColumns: "1.1fr 1fr", gap: 6 }}>
          <div className="min-w-0" data-testid="destaque-fc">
            <T textos={["FREQ. CARDÍACA", "FC"]} max={fPeq} min={8.5} className="font-extrabold tracking-wide text-muted" />
            <T textos={[p.semSinal ? "--" : String(p.bpm)]} max={fNum} min={14} className={`font-num leading-none tabular-nums ${p.semSinal ? "" : "batida"}`} style={{ color: corTxt, ...batida(p) }} />
            <T textos={pct == null ? ["bpm"] : [`bpm · ${pct}% da FC máx.`, `bpm · ${pct}%`, `${pct}%`]} max={fPeq} min={8.5} className="font-semibold text-muted" />
          </div>
          <div className="min-w-0 text-right" data-testid="meta-destaque" data-etapa={d.av ? (d.bateu ? "batida" : String(Math.floor(d.av.pct / 25) * 25)) : undefined}>
            <T textos={d.rotulo} max={fPeq} min={8.5} className="font-extrabold tracking-wide text-right" style={{ color: d.cor }} />
            <T textos={[d.valor]} max={fNum} min={14} className="font-num leading-none tabular-nums text-right" style={{ color: d.cor }} />
            <T textos={d.apoio} max={fPeq} min={8.5} className="font-semibold text-muted text-right" />
          </div>
        </div>

        <BarraZonas zonasSeg={p.zonasSeg} altura={barZ} />
        {d.av && <BarraMeta av={d.av} bateu={d.bateu} etapa={d.etapa} altura={barM} />}

        {rodape && (
          <T
            textos={[
              p.alerta ? "FC acima do limite: reduza a intensidade" : `${p.xp} XP · ${p.pontos} pts${p.bateria != null ? ` · bateria ${p.bateria}%` : ""}`,
              p.alerta ? "FC alta: reduza" : `${p.xp} XP · ${p.pontos} pts`,
              `${p.xp} XP`,
            ]}
            max={fPeq}
            min={8.5}
            className={`font-semibold ${p.alerta ? "text-[#FF3B3B] font-extrabold" : "text-muted"}`}
          />
        )}
      </div>
    </div>
  );
}

// ---------- Placar: energia, calorias, meta e zonas ----------

const fundoLaranja = "linear-gradient(135deg, rgb(255 122 69 / 0.18), rgb(var(--c-surface)) 70%)";

function Energia({ a, modo = "tile", k = 1 }) {
  const { pontos, presentes } = a.totais;
  const marcos = marcosDaTurma(presentes, a.energiaTurma.config);
  const m = marcoDaTurma(pontos, marcos);
  const borda = m.completa ? suave(OURO, 70) : "rgb(255 122 69 / 0.4)";
  const nomeMarco = m.atual ? m.atual.nome : "Esquentando";
  const prox = m.proximo ? [`Faltam ${m.proximo.pts - pontos} pts para “${m.proximo.nome}”`, `Faltam ${m.proximo.pts - pontos} pts · ${m.proximo.nome}`, `Faltam ${m.proximo.pts - pontos} pts`, `${m.proximo.pts - pontos} pts`] : ["Todos os marcos conquistados", "Marcos completos", "Completo"];
  const barra = (alt) => (
    <div className="relative w-full rounded-full overflow-hidden bg-surface2" style={{ height: alt }} role="progressbar" aria-valuenow={Math.round(m.pctTotal)} aria-valuemin={0} aria-valuemax={100} aria-label="Progresso da energia da turma">
      <div className="h-full rounded-full transition-all duration-700 relative overflow-hidden" style={{ width: `${m.pctTotal}%`, background: m.completa ? "linear-gradient(90deg, #FFB020, #FFD23F)" : "linear-gradient(90deg, #FF7A45, #FFD23F)" }}>
        <div className="absolute inset-0 brilho-xp" />
      </div>
      {marcos.slice(0, -1).map((x) => (
        <span key={x.pts} aria-hidden="true" className="absolute top-0 bottom-0 w-px" style={{ left: `${(x.pts / m.total) * 100}%`, background: "rgb(var(--c-bg) / 0.6)" }} />
      ))}
    </div>
  );
  const marco = (fs) => (
    <span data-testid="marco-da-turma" className="font-extrabold rounded-full flex-shrink-0 whitespace-nowrap" style={{ fontSize: fs, padding: `${fs * 0.15}px ${fs * 0.6}px`, background: m.completa ? suave(OURO, 24) : "rgb(255 122 69 / 0.18)", color: m.completa ? OURO : "#FFB089" }}>
      {nomeMarco}
    </span>
  );
  if (modo === "linha") {
    return (
      <div data-testid="energia-turma" data-completa={m.completa ? "sim" : undefined} className="rounded-xl border flex items-center gap-2 px-2.5 min-w-0 overflow-hidden" style={{ minHeight: 34, borderColor: borda, background: fundoLaranja }}>
        <IconFlame size={14} color="#FF9A6C" />
        <span className="font-num text-[1.0625rem] leading-none tabular-nums">{pontos}</span>
        <span className="text-[0.6875rem] text-muted font-semibold whitespace-nowrap">/{m.total}</span>
        <div className="flex-1 min-w-[28px]">{barra(7)}</div>
        {marco(10)}
        <span data-testid="proximo-marco" className="sr-only">{prox[0]}</span>
      </div>
    );
  }
  return (
    <div data-testid="energia-turma" data-completa={m.completa ? "sim" : undefined} className="rounded-xl border h-full min-w-0 overflow-hidden flex flex-col justify-between" style={{ borderColor: borda, background: fundoLaranja, padding: `${6 * k}px ${10 * k}px` }}>
      <div className="flex items-center justify-between gap-1.5">
        <span className="inline-flex flex-shrink-0" style={{ color: "#FF9A6C" }}><IconFlame size={Math.round(13 * k)} /></span>
        <div className="flex-1 min-w-0"><T textos={["Energia da turma", "Energia"]} max={11 * k} min={9.5} className="font-display font-bold" style={{ color: "#FF9A6C" }} /></div>
        {marco(9.5 * k)}
      </div>
      <div className="grid items-baseline gap-1" style={{ gridTemplateColumns: "auto 1fr" }}>
        <span className="font-num leading-none tabular-nums text-ink" style={{ fontSize: 28 * k }}>{pontos}</span>
        <T textos={[`/ ${m.total} pts`, `/ ${m.total}`]} max={10.5 * k} min={9} className="text-muted font-semibold" />
      </div>
      <div>{barra(Math.round(6 * k))}</div>
      <T textos={prox} max={10 * k} min={8.5} className="text-muted font-semibold" />
      <span data-testid="proximo-marco" className="sr-only">{prox[0]}</span>
    </div>
  );
}

function Calorias({ a, modo = "tile", k = 1 }) {
  const lista = a.participantes;
  const total = Math.round(lista.reduce((t, p) => t + (Number(p.calorias) || 0), 0));
  const n = lista.length;
  if (modo === "linha") {
    return (
      <div data-testid="calorias-totais" className="rounded-xl border flex items-center gap-1.5 px-2.5 min-w-0 overflow-hidden" style={{ minHeight: 34, borderColor: "rgb(255 122 69 / 0.4)", background: fundoLaranja }}>
        <IconFlame size={14} color="#FF9A6C" />
        <span data-testid="calorias-total-valor" className="font-num text-[1.0625rem] leading-none tabular-nums">{total}</span>
        <span className="text-[0.6875rem] text-muted font-bold">kcal</span>
      </div>
    );
  }
  return (
    <div data-testid="calorias-totais" className="rounded-xl border h-full min-w-0 overflow-hidden flex flex-col justify-between" style={{ borderColor: "rgb(255 122 69 / 0.4)", background: fundoLaranja, padding: `${6 * k}px ${10 * k}px` }}>
      <div className="flex items-center gap-1">
        <span className="inline-flex flex-shrink-0" style={{ color: "#FF9A6C" }}><IconFlame size={Math.round(13 * k)} /></span>
        <div className="flex-1 min-w-0"><T textos={["Calorias da turma", "Calorias", "Kcal"]} max={11 * k} min={9.5} className="font-display font-bold" style={{ color: "#FF9A6C" }} /></div>
      </div>
      <div className="grid items-baseline gap-1" style={{ gridTemplateColumns: "1fr auto" }}>
        <T textos={[String(total)]} max={28 * k} min={14} className="font-num leading-none tabular-nums text-ink" />
        <span className="text-muted font-bold" style={{ fontSize: 10.5 * k }}>kcal</span>
      </div>
      <T textos={[`${n} ${n === 1 ? "aluno" : "alunos"}${n > 1 ? ` · média ${Math.round(total / n)}` : ""}`, `${n} ${n === 1 ? "aluno" : "alunos"}`, `${n} al.`]} max={10 * k} min={8.5} className="text-muted font-semibold" />
    </div>
  );
}

function MetaTurma({ a, meta, modo = "tile", k = 1 }) {
  const itens = a.participantes.map((p) => ({ id: p.id, av: avaliarMeta(meta, { calorias: p.calorias, zonasSeg: p.zonasSeg }) }));
  const bateram = itens.filter((i) => i.av.atingida).length;
  const todos = bateram === itens.length && itens.length > 0;
  const borda = suave(OURO, todos ? 70 : 30);
  const fundo = `linear-gradient(135deg, ${suave(OURO, todos ? 20 : 10)}, rgb(var(--c-surface)) 70%)`;
  const un = TIPOS_META[meta.tipo].unidade;
  const rotuloCurto = meta.tipo === "intensa" ? `${meta.alvo} min intensos` : rotuloMeta(meta);
  const barras = (alt) => (
    <div className="grid gap-1 w-full" style={{ gridTemplateColumns: `repeat(${Math.max(1, Math.min(itens.length, 10))}, minmax(0, 1fr))` }}>
      {itens.map((i) => (
        <div key={i.id} className="rounded-full overflow-hidden bg-surface2" style={{ height: alt }}>
          <div className="h-full rounded-full transition-all duration-700" style={{ width: `${i.av.pct}%`, background: i.av.atingida ? "linear-gradient(90deg, #FFB020, #FFD23F)" : "rgb(var(--c-marca))" }} />
        </div>
      ))}
    </div>
  );
  if (modo === "linha") {
    return (
      <div data-testid="placar-metas" data-completa={todos ? "sim" : undefined} className="rounded-xl border flex items-center gap-1.5 px-2.5 min-w-0 overflow-hidden" style={{ minHeight: 34, borderColor: borda, background: fundo }}>
        {todos ? <IconCheck size={14} color={OURO} /> : <IconTrophy size={14} color={OURO} />}
        <span className="text-[0.6875rem] font-bold" style={{ color: OURO }}>Meta</span>
        <span data-testid="metas-batidas" className="font-num text-[1.0625rem] leading-none tabular-nums" style={{ color: todos ? OURO : undefined }}>{bateram}/{itens.length}</span>
        <div className="flex-1 min-w-[16px]">{barras(5)}</div>
      </div>
    );
  }
  return (
    <div data-testid="placar-metas" data-completa={todos ? "sim" : undefined} className="rounded-xl border h-full min-w-0 overflow-hidden flex flex-col justify-between" style={{ borderColor: borda, background: fundo, padding: `${6 * k}px ${10 * k}px` }}>
      <div className="flex items-center gap-1">
        <span className="inline-flex flex-shrink-0" style={{ color: OURO }}>{todos ? <IconCheck size={Math.round(13 * k)} /> : <IconTrophy size={Math.round(13 * k)} />}</span>
        <div className="flex-1 min-w-0"><T textos={[`Meta · ${rotuloCurto}`, `Meta · ${meta.alvo} ${un}`, `Meta ${meta.alvo} ${un}`, "Meta"]} max={11 * k} min={9.5} className="font-display font-bold" style={{ color: OURO }} /></div>
      </div>
      <div className="grid items-baseline gap-1" style={{ gridTemplateColumns: "auto 1fr" }}>
        <span data-testid="metas-batidas" className="font-num leading-none tabular-nums" style={{ fontSize: 28 * k, color: todos ? OURO : undefined }}>{bateram}/{itens.length}</span>
        <T textos={["bateram", "bat."]} max={10.5 * k} min={8.5} className="text-muted font-semibold" />
      </div>
      <div>{barras(Math.round(5 * k))}</div>
    </div>
  );
}

function Zonas({ lista, k = 1 }) {
  const ativos = lista.filter((p) => !p.semSinal);
  const total = ativos.length || 1;
  const fs = 10 * k;
  const semSinal = lista.length - ativos.length;
  return (
    <div className="rounded-xl border border-line bg-surface min-w-0" style={{ padding: `${5 * k}px ${8 * k}px` }}>
      <div aria-label="Alunos por zona">
        <div className="flex w-full rounded-full overflow-hidden bg-surface2" style={{ height: Math.round(5 * k) }} role="img" aria-label="Distribuição dos alunos por zona">
          {HR_ZONES.map((z) => {
            const n = ativos.filter((p) => p.zona?.zone === z.zone).length;
            return n ? <div key={z.zone} style={{ width: `${(n / total) * 100}%`, background: z.color }} className="transition-all duration-700" /> : null;
          })}
        </div>
        <div className="flex flex-nowrap items-center gap-1" style={{ marginTop: 4 * k }}>
          {HR_ZONES.map((z) => {
            const n = ativos.filter((p) => p.zona?.zone === z.zone).length;
            return (
              <span key={z.zone} className="flex-1 min-w-0 text-center font-bold rounded-full" style={{ color: z.color, background: suave(z.color, 14), opacity: n ? 1 : 0.4, padding: `${2 * k}px 0` }}>
                <T textos={[`Z${z.zone}·${n}`]} max={fs} min={8.5} className="text-center" />
              </span>
            );
          })}
          <span className="flex-[1.6] min-w-0 text-center font-bold rounded-full bg-surface2 text-muted" style={{ padding: `${2 * k}px 0` }}>
            <T textos={[`Sem sinal·${semSinal}`, `S/ sinal·${semSinal}`, `S/S·${semSinal}`]} max={fs} min={8.5} className="text-center" />
          </span>
        </div>
      </div>
    </div>
  );
}

// Placar empilhado que cresce com o espaço: energia, calorias e meta lado a lado, zonas embaixo.
function PlacarGrande({ a, meta, className = "", largura }) {
  const [ref, { h, w }] = useCaixa();
  const k = lim(0.9, Math.min(h / 260, w / 330), 2);
  // Pouca altura: o placar vira três faixas finas (as mesmas informações, sem folga); com espaço, vira blocos grandes.
  if (h > 0 && h < 215) {
    return (
      <div ref={ref} className={`min-h-0 min-w-0 flex flex-col justify-center gap-1.5 ${className}`} style={largura ? { width: largura } : undefined}>
        <Energia a={a} modo="linha" />
        <div className="grid gap-1.5" style={{ gridTemplateColumns: meta ? "1fr 1.3fr" : "1fr" }}>
          <Calorias a={a} modo="linha" />
          {meta && <MetaTurma a={a} meta={meta} modo="linha" />}
        </div>
        <Zonas lista={a.participantes} />
      </div>
    );
  }
  return (
    <div ref={ref} className={`min-h-0 min-w-0 flex flex-col gap-2 ${className}`} style={largura ? { width: largura } : undefined}>
      <div style={{ flex: 1.35, minHeight: 0 }}><Energia a={a} k={k} /></div>
      <div className="grid gap-2" style={{ flex: 1, minHeight: 0, gridTemplateColumns: meta ? "1fr 1fr" : "1fr" }}>
        <Calorias a={a} k={k} />
        {meta && <MetaTurma a={a} meta={meta} k={k} />}
      </div>
      <Zonas lista={a.participantes} k={k} />
    </div>
  );
}

// ---------- Área dos alunos ----------

function AreaCartoes({ lista, meta, gap = 8 }) {
  const [ref, { w, h }] = useCaixa();
  const g = melhorGrade(lista.length, w, h, gap);
  return (
    <div ref={ref} data-testid="grade-telao" className="flex-1 min-h-0 min-w-0 overflow-hidden">
      {w > 0 && h > 0 && (
        <div className="grid justify-center content-center" style={{ gap, height: h, gridTemplateColumns: `repeat(${g.cols}, ${g.cw}px)`, gridAutoRows: `${g.ch}px` }}>
          {lista.map((p) => <CartaoTelao key={p.id} p={p} w={g.cw} h={g.ch} meta={meta} />)}
        </div>
      )}
    </div>
  );
}

// ---------- Cabeçalho ----------

function Cabecalho({ a, comecou, onSair }) {
  const codigo = a.aula.roomCode ? <span className="text-muted tracking-widest font-bold"> · {a.aula.roomCode}</span> : null;
  return (
    <div className="flex items-center justify-between gap-2 flex-shrink-0">
      <div className="flex-1 min-w-0">
        {comecou ? (
          <span className="inline-flex items-center gap-1.5 text-[0.625rem] font-extrabold tracking-[0.16em] text-[#FF6B6B]"><span className="ponto-ao-vivo" /> AO VIVO{codigo}</span>
        ) : (
          <span data-testid="telao-preparacao" className="inline-flex items-center gap-1.5 text-[0.625rem] font-extrabold tracking-[0.16em] text-[#FFB020]"><span className="ponto-ao-vivo" style={{ background: "#FFB020", animation: "none" }} /> SALA DE PREPARAÇÃO{codigo}</span>
        )}
        <T textos={[a.aula.titulo]} max={16} min={12} quebrar className="font-display font-bold" />
      </div>
      <div className="flex items-center gap-2 flex-shrink-0">
        <div className="font-num leading-none tabular-nums text-[1.875rem]">{comecou ? mmss(a.elapsedSec) : "--:--"}</div>
        <button onClick={onSair} aria-label="Sair do telão" className="w-8 h-8 rounded-full border border-line text-muted flex items-center justify-center flex-shrink-0"><IconClose size={16} /></button>
      </div>
    </div>
  );
}

// ---------- Montagem ----------

function EmPe({ a, lista, meta }) {
  return (
    <>
      <div className="grid gap-2 flex-shrink-0" style={{ height: 82, gridTemplateColumns: meta ? "1.4fr 1fr 1fr" : "1.4fr 1fr" }}>
        <Energia a={a} />
        <Calorias a={a} />
        {meta && <MetaTurma a={a} meta={meta} />}
      </div>
      <div className="flex-shrink-0"><Zonas lista={a.participantes} /></div>
      <AreaCartoes lista={lista} meta={meta} />
    </>
  );
}

function Deitado({ a, lista, meta }) {
  return (
    <div className="flex-1 min-h-0 flex gap-2">
      <PlacarGrande a={a} meta={meta} className="flex-shrink-0" largura="37%" />
      <AreaCartoes lista={lista} meta={meta} />
    </div>
  );
}

export default function TelaoCompacto({ a, onSair, deitado }) {
  // A página por trás não pode rolar junto quando o dedo desliza sobre o telão.
  useEffect(() => {
    const antes = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = antes;
    };
  }, []);
  const comecou = !!a.aula.comecouEm;
  const meta = a.gamificacao ? a.aula?.meta || null : null;
  const Corpo = deitado ? Deitado : EmPe;
  return (
    <div
      data-testid="telao"
      data-formato={deitado ? "deitado" : "em-pe"}
      className="fixed inset-0 z-[70] flex flex-col gap-2 text-ink overflow-hidden"
      style={{ background: "rgb(var(--c-bg))", padding: "max(8px, env(safe-area-inset-top)) max(10px, env(safe-area-inset-right)) max(8px, env(safe-area-inset-bottom)) max(10px, env(safe-area-inset-left))" }}
      role="dialog"
      aria-modal="true"
      aria-label="Telão da aula"
    >
      <FaixaCelebracao eventos={a.celebracoes} />
      <Cabecalho a={a} comecou={comecou} onSair={onSair} />
      {!comecou && <div className="rounded-xl border border-[#FFB020]/50 bg-[#FFB020]/10 px-3 py-1.5 text-[0.6875rem] font-semibold leading-snug flex-shrink-0">A aula ainda não começou: só o batimento aparece. Pontos, calorias e tempo contam a partir do comando de iniciar.</div>}
      <Corpo a={a} lista={a.participantes} meta={meta} />
    </div>
  );
}
