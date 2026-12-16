import React, { useLayoutEffect, useRef, useState } from "react";
import { Sheet, PrimaryButton } from "../ui";
import VideoExercicio from "../VideoExercicio";
import { MetodoChip, GravarTecnica } from "./TreinoUI";
import CapturaMetodo from "./CapturaMetodo";
import { UltimaVez } from "./BlocoTreino";
import { METODOS, guiaDoMetodo, nomeLimpo } from "../../lib/metodos";
import { ehVertical, youtubeId, miniatura } from "../../lib/youtube";
import { suave } from "../../lib/tema";
import { IconClose, IconCheck, IconPlay, IconHeartbeat, IconList, IconSwap, IconInfo, IconSkip } from "../../icons";

// Tela do exercício (aluno, treino em andamento), no estilo "Atleta": números enormes, um botão grande no polegar e
// NENHUMA rolagem. A tela tem a altura do celular; o vídeo é a única peça flexível (ocupa o que sobra, e some para um
// botão "Vídeo" quando sobra pouco). O que é raro de usar (como executar, método, gravar técnica, bracelete, histórico
// completo) fica no painel "Detalhes", a um toque.

const num = { fontStretch: "70%", fontWeight: 800, letterSpacing: "-0.01em" };
const kg = (n) => String(Math.round(Number(n) * 100) / 100).replace(".", ",");

// Barra de progresso do treino: um segmento por exercício (cheio = feito, meio = em andamento). Com muitos exercícios vira uma barra só.
function Segmentos({ itens, atualId, progressoDe }) {
  if (itens.length > 14) {
    const pct = (itens.reduce((t, i) => t + progressoDe(i), 0) / itens.length) * 100;
    return (
      <span className="block h-[7px] w-full rounded-full bg-line overflow-hidden">
        <span className="block h-full rounded-full bg-green transition-all" style={{ width: `${pct}%` }} />
      </span>
    );
  }
  return (
    <span className="flex w-full gap-[5px]">
      {itens.map((i) => {
        const p = progressoDe(i);
        return (
          <span key={i.id} className={`relative h-[7px] flex-1 rounded-full overflow-hidden ${i.id === atualId ? "bg-green/30" : "bg-line"}`}>
            <span className="absolute inset-y-0 left-0 bg-green rounded-full transition-all" style={{ width: `${p * 100}%` }} />
          </span>
        );
      })}
    </span>
  );
}

// O vídeo ocupa o espaço que sobrou. Se sobrar pouco, não aparece (e a tela mostra o botão "Vídeo").
function EspacoVideo({ url, titulo, onAbrir }) {
  const ref = useRef(null);
  const [cabe, setCabe] = useState(true);
  const [caixa, setCaixa] = useState(null);
  const vertical = ehVertical(url);
  const minimo = vertical ? 150 : 92;
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const medir = () => {
      const ok = el.clientHeight >= minimo;
      setCabe(ok);
      // O maior quadro com a proporção do vídeo (16:9 ou 9:16) que cabe no espaço.
      const razao = vertical ? 9 / 16 : 16 / 9;
      const largura = Math.min(el.clientWidth, el.clientHeight * razao);
      setCaixa({ largura: Math.floor(largura), altura: Math.floor(largura / razao) });
    };
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [minimo]);
  return (
    <div ref={ref} className="relative flex-1 min-h-[48px] my-2.5">
      {cabe && caixa ? (
        <div className="absolute inset-0 flex items-center justify-center">
          <VideoExercicio url={url} titulo={titulo} autoplay encaixar={caixa} />
        </div>
      ) : (
        <button onClick={onAbrir} aria-label={`Assistir ao vídeo: ${titulo}`} className="absolute inset-0 rounded-[14px] overflow-hidden border border-line bg-black group">
          {youtubeId(url) && <img src={miniatura(youtubeId(url))} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover opacity-60" />}
          <span className="absolute inset-0 flex items-center justify-center gap-2.5 text-white font-extrabold text-[0.875rem]">
            <span className="w-10 h-10 rounded-[12px] bg-green flex items-center justify-center"><IconPlay size={16} color="rgb(var(--c-on-marca))" filled /></span>
            Ver como se faz
          </span>
        </button>
      )}
    </div>
  );
}

// Um contador grande: o número é o herói; − e + com 52 px de altura, fáceis de acertar suado.
function Contador({ rotulo, valor, unidade, onMenos, onMais, placeholder = "0" }) {
  return (
    <div className="flex-1 min-w-0 rounded-[14px] bg-surface2 border border-line px-2.5 pt-2 pb-2.5">
      <div className="text-[0.625rem] font-extrabold tracking-[0.16em] uppercase text-muted">{rotulo}</div>
      <div className="flex items-baseline justify-center gap-1.5 h-[44px]">
        <span className="font-display leading-none text-[2.5rem]" style={num} aria-live="polite">{valor != null ? kg(valor) : placeholder}</span>
        {unidade && <span className="text-[0.8125rem] font-bold text-muted">{unidade}</span>}
      </div>
      <div className="flex gap-2 mt-1">
        <button onClick={onMenos} aria-label={`Diminuir ${rotulo}`} className="flex-1 h-[44px] rounded-xl bg-surface border border-line text-[1.375rem] font-bold toque">−</button>
        <button onClick={onMais} aria-label={`Aumentar ${rotulo}`} className="flex-1 h-[44px] rounded-xl bg-surface border border-line text-[1.375rem] font-bold toque">+</button>
      </div>
    </div>
  );
}

// Séries do exercício numa linha só: feita (✓ e o que fez), a da vez (destaque) e as que faltam (com a carga que valerá).
function Series({ series, feita, atual, unidade, cargaDe }) {
  return (
    <div className="flex gap-1.5" role="list" aria-label="Séries do exercício">
      {series.map((s, i) => {
        const f = feita(i);
        const e = i === atual;
        const carga = f?.carga ?? cargaDe?.(i) ?? s.carga;
        return (
          <div
            key={i}
            role="listitem"
            aria-label={`Série ${i + 1}${f ? " feita" : e ? " atual" : ""}`}
            className={`flex-1 min-w-0 rounded-xl px-1.5 h-[38px] flex flex-col items-center justify-center border-2 ${f ? "border-green/50 bg-greenDim" : e ? "border-green bg-surface" : "border-line bg-surface2/60"}`}
          >
            <span className={`text-[0.625rem] font-extrabold tracking-wider leading-none flex items-center gap-0.5 ${f || e ? "text-greenText" : "text-muted"}`}>
              {f ? <IconCheck size={10} /> : null}S{i + 1}
            </span>
            <span className="font-num text-[0.8125rem] leading-tight mt-0.5 truncate max-w-full">
              {f?.reps ?? s.reps ?? "—"}
              {f?.extras ? <span className="text-greenText" aria-label="com registro do método">+</span> : null}
              {carga ? <span className="text-muted font-bold"> ×{kg(carga)}</span> : <span className="text-muted text-[0.625rem] font-bold"> {unidade}</span>}
            </span>
          </div>
        );
      })}
    </div>
  );
}

// Botão de ação secundária: ícone e nome, com 48 px de altura, sempre visível (nada de texto solto).
function BotaoAcao({ icone: Icone, rotulo, onClick, aviso = false, rotuloAria }) {
  return (
    <button onClick={onClick} aria-label={rotuloAria} className="relative flex-1 min-w-0 h-[48px] rounded-[14px] bg-surface2 border border-line flex flex-col items-center justify-center gap-0.5 text-[0.6875rem] font-bold toque">
      <Icone size={17} />
      <span className="truncate max-w-full px-1">{rotulo}</span>
      {aviso && <span aria-hidden="true" className="absolute top-1.5 right-2.5 w-2 h-2 rounded-[12px] bg-green" />}
    </button>
  );
}

// "Última vez" e a sugestão de hoje, numa linha. Toque abre o histórico completo, com o motivo da sugestão.
const SUG = { subir: "Hoje tente", manter: "Mantenha", reduzir: "Hoje use", trocar: "Com dor, vá com" };
function LinhaUltimaVez({ ultima, rodada, sugestao, onToque }) {
  if (!ultima?.series?.length) return null;
  const s = ultima.series[rodada] || ultima.series[ultima.series.length - 1];
  return (
    <button onClick={onToque} className="w-full min-h-[34px] flex items-center gap-2 text-left text-[0.8125rem] mb-2" aria-label="Última vez neste exercício. Toque para ver o histórico">
      <span className="font-extrabold flex-shrink-0" style={{ color: "rgb(var(--c-marca-texto))" }}>Última vez</span>
      <span className="font-semibold text-muted truncate">{s?.carga != null ? `${kg(s.carga)} kg × ${s.reps ?? "—"}` : `${s?.reps ?? "—"}`}</span>
      {sugestao && (
        <span className="ml-auto flex-shrink-0 rounded-[7px] px-2.5 py-0.5 text-[0.75rem] font-extrabold bg-greenDim text-greenText">
          {SUG[sugestao.acao] || SUG.subir} {kg(sugestao.cargaSugerida)} kg
        </span>
      )}
    </button>
  );
}

export default function TelaExercicio({
  ex, indice, total, itens, progressoDe, atualId, tempo, atendimento, kicker, titulo,
  serieIdx, series, serieFeita, cargaDe, un, valores, ajustar, ultima, sugestao,
  podeFinalizar, rotuloBotao, onFinalizar, onFechar, onRoteiro,
  abas, onAba, onTrocar, acaoEncerrar, onEncerrar, onMetodo, gravarTecnica, sessaoId, cardio, faixaCardio, bpm, kcal, rotuloRodada, captura,
}) {
  const [detalhes, setDetalhes] = useState(false);
  const [videoAberto, setVideoAberto] = useState(false);
  const metodo = ex.metodo && ex.metodo !== "normal" && METODOS[ex.metodo];
  const faixa = ex.faixa ? (ex.faixa[0] === ex.faixa[1] ? `${ex.faixa[0]}` : `${ex.faixa[0]}–${ex.faixa[1]}`) : null;
  const meta = [
    faixa ? `Meta ${faixa} ${un.curto}` : null,
    `Descanso ${ex.descanso || 90} s`,
    ex.rir != null ? (ex.rir === 0 ? "Até a falha" : `Deixe ${ex.rir} na reserva`) : null,
  ].filter(Boolean);
  const tamanhoTitulo = titulo.length > 34 ? "1.2rem" : titulo.length > 22 ? "1.45rem" : "1.7rem";
  const guia = metodo ? guiaDoMetodo(ex.metodo, { carga: valores.carga, reps: valores.reps, ultimaSerie: serieIdx >= series.length - 1 }) : null;
  const temDetalhe = !!(ex.dica || ex.obs || ultima || metodo || cardio);

  return (
    <div data-tela-exercicio className="h-[100dvh] max-w-[420px] mx-auto px-4 pt-[calc(0.5rem+env(safe-area-inset-top))] pb-[calc(0.75rem+env(safe-area-inset-bottom))] flex flex-col overflow-hidden page-enter">
      {/* topo: sair, progresso (toque abre a lista) e tempo */}
      <div className="flex items-center gap-2 flex-shrink-0">
        <button onClick={onFechar} aria-label="Sair ou encerrar o treino" className="w-11 h-11 -ml-2 flex items-center justify-center text-muted rounded-[12px] flex-shrink-0">
          <IconClose size={22} />
        </button>
        <button onClick={onRoteiro} aria-label="Ver todos os exercícios do treino" className="flex-1 min-w-0 min-h-[44px] flex items-center gap-2.5">
          <Segmentos itens={itens} atualId={atualId} progressoDe={progressoDe} />
          <span className="font-num text-[0.75rem] text-muted flex-shrink-0">{indice}/{total}</span>
        </button>
        <span className="font-num text-[0.9375rem] text-muted w-[46px] text-right flex-shrink-0" aria-label="Tempo de treino">{tempo}</span>
      </div>

      {/* nome e meta */}
      <div className="flex-shrink-0 mt-0.5">
        <div className="text-[0.6875rem] font-extrabold tracking-[0.16em] uppercase flex items-center gap-1.5" style={{ color: "rgb(var(--c-marca-texto))" }}>
          <span className="ponto-ao-vivo" />
          <span className="truncate">{kicker}</span>
          {bpm && !faixaCardio ? <span aria-label="Frequência cardíaca do bracelete" className="ml-auto inline-flex items-center gap-1 flex-shrink-0 text-ink"><IconHeartbeat size={13} /> <b className="font-num">{bpm}</b>{kcal ? <span className="text-muted font-bold normal-case tracking-normal">· {kcal} kcal</span> : null}</span> : null}
        </div>
        {atendimento && <div className="text-[0.75rem] font-extrabold text-greenText mt-0.5 break-words">Atendimento · {atendimento}</div>}
        {/* Bloco (bi-set, circuito, super-série): todos os exercícios ficam à vista, para organizar os aparelhos. O ativo fica em destaque. */}
        <h1 className={abas ? "sr-only" : "font-display uppercase leading-[1.02] mt-1 break-words"} style={abas ? undefined : { ...num, fontSize: tamanhoTitulo }}>{titulo}</h1>
        {abas && (
          <div className={`grid gap-1.5 mt-1.5 ${abas.length === 2 || abas.length === 4 ? "grid-cols-2" : "grid-cols-3"}`} role="tablist" aria-label={rotuloRodada}>
            {abas.map((a) => (
              <button
                key={a.id}
                role="tab"
                aria-selected={a.ativo}
                disabled={!a.escolhivel}
                onClick={() => onAba(a.id)}
                aria-label={`${a.letra}: ${a.nome}`}
                className={`min-w-0 min-h-[40px] rounded-xl border-2 px-1.5 py-1 flex items-center gap-1.5 text-left ${a.ativo ? "bg-green text-onGreen border-green" : a.feito ? "border-green/50 bg-greenDim text-greenText" : "border-line bg-surface text-ink"}`}
              >
                <span className={`w-5 h-5 rounded-md flex-shrink-0 flex items-center justify-center text-[0.6875rem] font-extrabold ${a.ativo ? "bg-black/15" : a.feito ? "bg-green/25" : "bg-surface2 text-muted"}`}>
                  {a.feito ? <IconCheck size={11} /> : a.letra}
                </span>
                <span className="min-w-0 flex-1 text-[0.75rem] font-bold leading-tight break-words">{a.nome}</span>
              </button>
            ))}
          </div>
        )}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-1.5 text-[0.8125rem] font-semibold text-muted">
          {meta.map((m, i) => (
            <span key={m} className="inline-flex items-center gap-2">{i > 0 && <span aria-hidden="true" className="w-1 h-1 rounded-full bg-line" />}{m}</span>
          ))}
          {metodo && !abas && <MetodoChip chave={ex.metodo} onClick={() => onMetodo(ex.metodo)} />}
        </div>
        {metodo && !abas && guia && (
          <div className="mt-1.5 rounded-xl px-3 py-1.5 text-[0.8125rem] leading-snug font-semibold" style={{ background: suave("#FFB020", 12), color: "rgb(var(--c-ink))" }} data-testid="guia-metodo">
            {guia}
          </div>
        )}
        {!metodo && ex.metodoPausado && METODOS[ex.metodoPausado] && (
          <div className="mt-1.5 rounded-xl px-3 py-1.5 text-[0.75rem] leading-snug text-muted bg-surface2" data-testid="metodo-pausado">
            Semana leve: sem {METODOS[ex.metodoPausado].nome.toLowerCase()} desta vez. Série normal.
          </div>
        )}
      </div>

      {faixaCardio}

      {ex.videoUrl ? <EspacoVideo url={ex.videoUrl} titulo={ex.nome} onAbrir={() => setVideoAberto(true)} /> : (
        <div className="flex-1 min-h-[6px] flex flex-col items-center justify-center" aria-hidden="true">
          <span className="text-[0.6875rem] font-extrabold tracking-[0.2em] uppercase text-muted">Série</span>
          <span className="font-display leading-none text-[4.5rem] text-green" style={num}>{Math.min(serieIdx + 1, series.length)}<span className="text-muted">/{series.length}</span></span>
        </div>
      )}

      <div className="flex-shrink-0">
        <LinhaUltimaVez ultima={ultima} rodada={serieIdx} sugestao={sugestao} onToque={() => setDetalhes(true)} />
        {ex.obs && (
          <button onClick={() => setDetalhes(true)} className="w-full mb-2 rounded-xl bg-surface2 px-3 min-h-[36px] flex items-center gap-2 text-left text-[0.75rem]" aria-label="Recado do treinador. Toque para ler">
            <span className="font-extrabold text-greenText flex-shrink-0">Recado</span>
            <span className="truncate text-muted font-semibold">{ex.obs}</span>
          </button>
        )}
        <Series series={series} feita={serieFeita} atual={serieIdx} unidade={un.curto} cargaDe={cargaDe} />
        <div className="flex gap-2.5 mt-2">
          <Contador rotulo={ROTULO[un.chave]} valor={valores.reps} unidade={un.curto} onMenos={ajustar("reps", -1, un.passo, 1)} onMais={ajustar("reps", 1, un.passo, 1)} />
          {!un.sem_carga && <Contador rotulo="Carga" valor={valores.carga} unidade="kg" onMenos={ajustar("carga", -1, 2.5, 0)} onMais={ajustar("carga", 1, 2.5, 0)} />}
        </div>
        {captura && <CapturaMetodo captura={captura.dados} extras={captura.extras} onMudar={captura.onMudar} onAbrir={captura.onAbrir} />}
        <div className="flex gap-2 mt-2" role="group" aria-label="Ações do exercício">
          <BotaoAcao icone={IconList} onClick={onRoteiro} rotulo="Exercícios" rotuloAria="Ver todos os exercícios do treino e escolher outro" />
          {onTrocar && <BotaoAcao icone={IconSwap} onClick={onTrocar} rotulo="Trocar" />}
          <BotaoAcao icone={IconInfo} onClick={() => setDetalhes(true)} rotulo="Detalhes" aviso={temDetalhe} />
          <BotaoAcao icone={IconSkip} onClick={onEncerrar} rotulo={acaoEncerrar} />
        </div>
        <PrimaryButton onClick={onFinalizar} disabled={!podeFinalizar} className="!min-h-[60px] !text-[1.0625rem] !mt-2 !rounded-[14px] uppercase tracking-wide">
          <IconCheck size={21} color="rgb(var(--c-on-marca))" /> {rotuloBotao}
        </PrimaryButton>
      </div>

      {videoAberto && (
        <Sheet title={`Vídeo: ${nomeLimpo(ex.nome)}`} onClose={() => setVideoAberto(false)}>
          <VideoExercicio url={ex.videoUrl} titulo={ex.nome} autoplay />
        </Sheet>
      )}

      {detalhes && (
        <Sheet title="Detalhes do exercício" onClose={() => setDetalhes(false)}>
          <div className="space-y-3">
            <div className="text-[0.9375rem] font-bold">{nomeLimpo(ex.nome)}</div>
            <div className="text-[0.8125rem] text-muted">{meta.join(" · ")}</div>
            {ultima && <UltimaVez ultima={ultima} rodada={serieIdx} sugestao={sugestao} />}
            {ex.obs && (
              <div className="rounded-[14px] border-2 border-line bg-surface2 px-4 py-3 text-[0.875rem] leading-relaxed">
                <span className="font-extrabold text-greenText">Recado do treinador: </span>{ex.obs}
              </div>
            )}
            {ex.dica && (
              <div className="rounded-[14px] bg-surface2/70 px-4 py-3 text-[0.875rem] leading-relaxed">
                <div className="font-bold mb-1">Como executar</div>
                <p className="text-muted">{ex.dica}</p>
              </div>
            )}
            {metodo && <MetodoChip chave={ex.metodo} onClick={() => { setDetalhes(false); onMetodo(ex.metodo); }} />}
            {cardio}
            {gravarTecnica && <GravarTecnica exercicioNome={ex.nome} sessaoId={sessaoId} />}
          </div>
        </Sheet>
      )}
    </div>
  );
}

const ROTULO = { reps: "Repetições", min: "Minutos", s: "Segundos", m: "Metros" };
