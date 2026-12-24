import React, { useLayoutEffect, useRef, useState } from "react";
import { Sheet, PrimaryButton } from "../ui";
import VideoExercicio from "../VideoExercicio";
import VideoCinema from "./VideoCinema";
import CaixaInfo from "./CaixaInfo";
import { GravarTecnica } from "./TreinoUI";
import CapturaMetodo from "./CapturaMetodo";
import { UltimaVez } from "./BlocoTreino";
import { METODOS, guiaDoMetodo, nomeLimpo } from "../../lib/metodos";
import { ehVertical, youtubeId, miniatura } from "../../lib/youtube";
import { IconClose, IconCheck, IconPlay, IconHeartbeat, IconList, IconSwap, IconInfo, IconSkip, IconBolt, IconExpand, IconVideo } from "../../icons";

// Tela do exercício (aluno, treino em andamento), no estilo "Atleta": números enormes, um botão grande no polegar e
// NENHUMA rolagem. A tela tem a altura do celular; o vídeo é a única peça flexível (ocupa o que sobra, e some para um
// botão "Vídeo" quando sobra pouco). O que é raro de usar (como executar, método, gravar técnica, bracelete, histórico
// completo) fica no painel "Detalhes", a um toque.

const num = { fontStretch: "70%", fontWeight: 800, letterSpacing: "-0.01em" };
const kg = (n) => String(Math.round(Number(n) * 100) / 100).replace(".", ",");

// Barra de progresso do treino: um segmento por exercício (cheio = feito, meio = em andamento). Com muitos exercícios vira uma barra só.
export function Segmentos({ itens, atualId, progressoDe }) {
  if (itens.length > 14) {
    const pct = (itens.reduce((t, i) => t + progressoDe(i), 0) / itens.length) * 100;
    return (
      <span className="block h-[7px] w-full rounded-full bg-linha overflow-hidden">
        <span className="block h-full rounded-full bg-marca transition-all" style={{ width: `${pct}%` }} />
      </span>
    );
  }
  return (
    <span className="flex w-full gap-[5px]">
      {itens.map((i) => {
        const p = progressoDe(i);
        return (
          <span key={i.id} className={`relative h-[7px] flex-1 rounded-full overflow-hidden ${i.id === atualId ? "bg-marca/30" : "bg-linha"}`}>
            <span className="absolute inset-y-0 left-0 bg-marca rounded-full transition-all" style={{ width: `${p * 100}%` }} />
          </span>
        );
      })}
    </span>
  );
}

// O vídeo ocupa o espaço que sobrou. Se sobrar pouco, não aparece (e a tela mostra o botão "Ver como se faz").
// Vídeo na horizontal (16:9): largura toda, com os controles do YouTube.
// Vídeo na vertical (9:16): "palco dividido". O quadro fica à esquerda, na altura máxima, e à direita (onde antes sobrava
// espaço vazio) entram as informações do exercício (`lateral`). O toque no quadro abre o modo cinema, em tela cheia.
const FRACAO_VIDEO_VERTICAL = 0.55; // o quadro vertical ocupa até 55% da largura; o resto é do painel ao lado
export function EspacoVideo({ url, titulo, onAbrir, lateral, onLateral }) {
  const ref = useRef(null);
  const [cabe, setCabe] = useState(true);
  const [caixa, setCaixa] = useState(null);
  const [dividido, setDividido] = useState(false);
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
      const teto = vertical && lateral ? el.clientWidth * FRACAO_VIDEO_VERTICAL : el.clientWidth;
      const largura = Math.floor(Math.min(teto, el.clientHeight * razao));
      setCaixa({ largura, altura: Math.floor(largura / razao) });
      setDividido(vertical && ok && !!lateral);
    };
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [minimo, !!lateral]);
  useLayoutEffect(() => {
    onLateral?.(dividido && !!lateral);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dividido, !!lateral]);
  return (
    <div ref={ref} className="relative flex-1 min-h-[48px] [@media(max-height:690px)]:min-h-[40px] my-2.5 [@media(max-height:690px)]:my-1" data-testid={vertical ? "palco-vertical" : "palco-horizontal"}>
      {cabe && caixa ? (
        <div className={`absolute inset-0 flex items-center ${dividido && lateral ? "gap-3" : "justify-center"}`}>
          <VideoExercicio url={url} titulo={titulo} autoplay encaixar={caixa} onAmpliar={vertical ? onAbrir : undefined} />
          {dividido && lateral && <div className="flex-1 min-w-0 h-full flex flex-col justify-center gap-2 overflow-hidden" data-testid="palco-lateral">{lateral}</div>}
        </div>
      ) : (
        <button onClick={onAbrir} aria-label={`Assistir ao vídeo: ${titulo}`} className="absolute inset-0 rounded-cartao overflow-hidden border border-linha bg-black group">
          {youtubeId(url) && <img src={miniatura(youtubeId(url))} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover opacity-60" />}
          <span className="absolute inset-0 flex items-center justify-center gap-2.5 text-white font-extrabold text-corpo">
            <span className="w-10 h-10 rounded-controle bg-marca flex items-center justify-center"><IconPlay size={16} color="rgb(var(--cor-on-marca))" filled /></span>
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
    <div className="flex-1 min-w-0 rounded-cartao bg-superficie-2 border border-linha px-2.5 pt-2 pb-2.5">
      <div className="text-selo font-extrabold tracking-[0.16em] uppercase text-texto-2">{rotulo}</div>
      <div className="flex items-baseline justify-center gap-1.5 h-[44px] [@media(max-height:690px)]:h-[38px]">
        <span className="font-display leading-none text-[2.5rem]" style={num} aria-live="polite">{valor != null ? kg(valor) : placeholder}</span>
        {unidade && <span className="text-apoio font-bold text-texto-2">{unidade}</span>}
      </div>
      <div className="flex gap-2 mt-1">
        <button onClick={onMenos} aria-label={`Diminuir ${rotulo}`} className="flex-1 h-[44px] [@media(max-height:690px)]:h-[40px] rounded-controle bg-superficie border border-linha text-titulo font-bold toque">−</button>
        <button onClick={onMais} aria-label={`Aumentar ${rotulo}`} className="flex-1 h-[44px] [@media(max-height:690px)]:h-[40px] rounded-controle bg-superficie border border-linha text-titulo font-bold toque">+</button>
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
            className={`flex-1 min-w-0 rounded-controle px-1.5 h-[38px] flex flex-col items-center justify-center border-2 ${f ? "border-marca/50 bg-marca-fraca" : e ? "border-marca bg-superficie" : "border-linha bg-superficie-2/60"}`}
          >
            <span className={`text-selo font-extrabold tracking-wider leading-none flex items-center gap-0.5 ${f || e ? "text-marca-texto" : "text-texto-2"}`}>
              {f ? <IconCheck size={10} /> : null}S{i + 1}
            </span>
            <span className="font-num text-apoio leading-tight mt-0.5 truncate max-w-full">
              {f?.reps ?? s.reps ?? "—"}
              {f?.extras ? <span className="text-marca-texto" aria-label="com registro do método">+</span> : null}
              {carga ? <span className="text-texto-2 font-bold"> ×{kg(carga)}</span> : <span className="text-texto-2 text-selo font-bold"> {unidade}</span>}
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
    <button onClick={onClick} aria-label={rotuloAria} className="relative flex-1 min-w-0 h-[48px] [@media(max-height:690px)]:h-[42px] rounded-cartao bg-superficie-2 border border-linha flex flex-col items-center justify-center gap-0.5 text-selo font-bold toque">
      <Icone size={17} />
      <span className="truncate max-w-full px-1">{rotulo}</span>
      {aviso && <span aria-hidden="true" className="absolute top-1.5 right-2.5 w-2 h-2 rounded-controle bg-marca" />}
    </button>
  );
}

// "Última vez" e a sugestão de hoje, numa linha. Toque abre o histórico completo, com o motivo da sugestão.
const SUG = { subir: "Hoje tente", manter: "Mantenha", reduzir: "Hoje use", trocar: "Com dor, vá com" };
function LinhaUltimaVez({ ultima, rodada, sugestao, onToque }) {
  if (!ultima?.series?.length) return null;
  const s = ultima.series[rodada] || ultima.series[ultima.series.length - 1];
  return (
    <button onClick={onToque} className="w-full min-h-[34px] flex items-center gap-2 text-left text-apoio mb-2" aria-label="Última vez neste exercício. Toque para ver o histórico">
      <span className="font-extrabold flex-shrink-0" style={{ color: "rgb(var(--cor-marca-texto))" }}>Última vez</span>
      <span className="font-semibold text-texto-2 truncate">{s?.carga != null ? `${kg(s.carga)} kg × ${s.reps ?? "—"}` : `${s?.reps ?? "—"}`}</span>
      {sugestao && (
        <span className="ml-auto flex-shrink-0 rounded-selo px-2.5 py-0.5 text-legenda font-extrabold bg-marca-fraca text-marca-texto">
          {SUG[sugestao.acao] || SUG.subir} {kg(sugestao.cargaSugerida)} kg
        </span>
      )}
    </button>
  );
}

// Painel ao lado do vídeo vertical: última vez e sugestão, recado (ou como executar) e o botão de ampliar.
// Só entra quando há espaço ao lado do quadro; sem ele, essas informações ficam no lugar de sempre, abaixo do vídeo.
function PainelLateral({ ultima, rodada, sugestao, obs, dica, onDetalhes, onAmpliar }) {
  const s = ultima?.series?.length ? ultima.series[rodada] || ultima.series[ultima.series.length - 1] : null;
  const texto = obs ? ["Recado", obs] : dica ? ["Como fazer", dica] : null;
  return (
    <>
      {s && (
        <button onClick={onDetalhes} aria-label="Última vez neste exercício. Toque para ver o histórico" className="rounded-controle bg-superficie-2 px-3 py-2 text-left">
          <div className="text-selo font-extrabold tracking-[0.14em] uppercase" style={{ color: "rgb(var(--cor-marca-texto))" }}>Última vez</div>
          <div className="font-num text-secao leading-tight mt-0.5">{s.carga != null ? `${kg(s.carga)} kg × ${s.reps ?? "—"}` : `${s.reps ?? "—"}`}</div>
          {sugestao && <div className="mt-1 inline-block rounded-selo px-2 py-0.5 text-selo font-extrabold bg-marca-fraca text-marca-texto">{SUG[sugestao.acao] || SUG.subir} {kg(sugestao.cargaSugerida)} kg</div>}
        </button>
      )}
      {texto && (
        <button onClick={onDetalhes} aria-label={`${texto[0]}. Toque para ler`} className="rounded-controle bg-superficie-2 px-3 py-2 text-left">
          <div className="text-selo font-extrabold tracking-[0.14em] uppercase" style={{ color: "rgb(var(--cor-marca-texto))" }}>{texto[0]}</div>
          <div className="text-legenda font-semibold text-texto-2 leading-snug mt-0.5" style={{ display: "-webkit-box", WebkitBoxOrient: "vertical", WebkitLineClamp: s ? 3 : 5, overflow: "hidden" }}>{texto[1]}</div>
        </button>
      )}
      <button onClick={onAmpliar} data-testid="ampliar-lateral" className="min-h-[44px] rounded-controle bg-superficie-2 border border-linha flex items-center justify-center gap-2 text-apoio font-bold toque flex-shrink-0">
        <IconExpand size={15} /> Ampliar vídeo
      </button>
    </>
  );
}

export default function TelaExercicio({
  ex, indice, total, itens, progressoDe, atualId, tempo, atendimento, guardadas = 0, faixaMesa, kicker, titulo,
  serieIdx, series, serieFeita, cargaDe, un, valores, ajustar, ultima, sugestao,
  podeFinalizar, rotuloBotao, onFinalizar, onFechar, onRoteiro,
  abas, onAba, onTrocar, acaoEncerrar, onEncerrar, onMetodo, gravarTecnica, sessaoId, cardio, faixaCardio, bpm, kcal, rotuloRodada, captura,
}) {
  const [detalhes, setDetalhes] = useState(false);
  const [tecnica, setTecnica] = useState(false);
  const [videoAberto, setVideoAberto] = useState(false);
  const [lateral, setLateral] = useState(false);
  const metodo = ex.metodo && ex.metodo !== "normal" && METODOS[ex.metodo];
  const faixa = ex.faixa ? (ex.faixa[0] === ex.faixa[1] ? `${ex.faixa[0]}` : `${ex.faixa[0]}–${ex.faixa[1]}`) : null;
  const meta = [
    faixa ? `Meta ${faixa} ${un.curto}` : null,
    `Descanso ${ex.descanso || 90} s`,
    ex.rir != null ? (ex.rir === 0 ? "Até a falha" : `${ex.rir} na reserva`) : null,
  ].filter(Boolean);
  const tamanhoTitulo = titulo.length > 34 ? "1.2rem" : titulo.length > 22 ? "1.45rem" : "1.7rem";
  const guia = metodo ? guiaDoMetodo(ex.metodo, { carga: valores.carga, reps: valores.reps, ultimaSerie: serieIdx >= series.length - 1 }) : null;
  const temDetalhe = !!(ex.dica || ex.obs || ultima || metodo || cardio);
  const painelLateral = ex.videoUrl && ehVertical(ex.videoUrl)
    ? <PainelLateral ultima={ultima} rodada={serieIdx} sugestao={sugestao} obs={ex.obs} dica={ex.dica} onDetalhes={() => setDetalhes(true)} onAmpliar={() => setVideoAberto(true)} />
    : null;

  return (
    <div data-tela-exercicio className="h-[100dvh] max-w-[420px] mx-auto px-4 pt-[calc(0.5rem+env(safe-area-inset-top))] pb-[calc(0.75rem+env(safe-area-inset-bottom))] [@media(max-height:690px)]:pb-[calc(0.5rem+env(safe-area-inset-bottom))] flex flex-col overflow-hidden page-enter">
      {/* atendimento com vários alunos: os botões dos alunos, no alto */}
      {faixaMesa}
      {/* topo: sair, progresso (toque abre a lista) e tempo */}
      <div className="flex items-center gap-2 flex-shrink-0">
        <button onClick={onFechar} aria-label="Sair ou encerrar o treino" className="w-11 h-11 -ml-2 flex items-center justify-center text-texto-2 rounded-controle flex-shrink-0">
          <IconClose size={22} />
        </button>
        <button onClick={onRoteiro} aria-label="Ver todos os exercícios do treino" className="flex-1 min-w-0 min-h-[44px] flex items-center gap-2.5">
          <Segmentos itens={itens} atualId={atualId} progressoDe={progressoDe} />
          <span className="font-num text-legenda text-texto-2 flex-shrink-0">{indice}/{total}</span>
        </button>
        <span className="font-num text-corpo text-texto-2 w-[46px] text-right flex-shrink-0" aria-label="Tempo de treino">{tempo}</span>
      </div>

      {/* nome e meta */}
      <div className="flex-shrink-0 mt-0.5">
        <div className="text-selo font-extrabold tracking-[0.16em] uppercase flex items-center gap-1.5" style={{ color: "rgb(var(--cor-marca-texto))" }}>
          <span className="ponto-ao-vivo" />
          <span className="truncate">{kicker}</span>
          {bpm && !faixaCardio ? <span aria-label="Frequência cardíaca do bracelete" className="ml-auto inline-flex items-center gap-1 flex-shrink-0 text-texto"><IconHeartbeat size={13} /> <b className="font-num">{bpm}</b>{kcal ? <span className="text-texto-2 font-bold normal-case tracking-normal">· {kcal} kcal</span> : null}</span> : null}
        </div>
        {atendimento && <div className="text-legenda font-extrabold text-marca-texto mt-0.5 break-words">Atendimento · {atendimento}</div>}
        {guardadas > 0 && <div role="status" data-testid="treino-guardado" className="text-legenda font-extrabold text-erro mt-0.5">Sem sinal: {guardadas} {guardadas === 1 ? "marcação guardada" : "marcações guardadas"} no aparelho</div>}
        {/* Bloco (bi-set, circuito, super-série): todos os exercícios ficam à vista, para organizar os aparelhos. O ativo fica em destaque. */}
        <h1 className={abas ? "sr-only" : "font-display uppercase leading-[1.02] mt-1 break-words"} style={abas ? undefined : { ...num, fontSize: tamanhoTitulo }}>{titulo}</h1>
        {abas && titulo.length > 22 && <div className="font-display uppercase leading-tight mt-1.5 text-corpo truncate" style={num} aria-hidden="true">{titulo}</div>}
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
                className={`min-w-0 h-[44px] rounded-controle border-2 px-1.5 flex items-center gap-1.5 text-left ${a.ativo ? "bg-marca text-sobre-marca border-marca" : a.feito ? "border-marca/50 bg-marca-fraca text-marca-texto" : "border-linha bg-superficie text-texto"}`}
              >
                <span className={`w-5 h-5 rounded-selo flex-shrink-0 flex items-center justify-center text-selo font-extrabold ${a.ativo ? "bg-black/15" : a.feito ? "bg-marca/25" : "bg-superficie-2 text-texto-2"}`}>
                  {a.feito ? <IconCheck size={11} /> : a.letra}
                </span>
                <span className="min-w-0 flex-1 text-selo font-bold leading-[1.15]" style={{ display: "-webkit-box", WebkitBoxOrient: "vertical", WebkitLineClamp: 2, overflow: "hidden" }}>{a.nome}</span>
              </button>
            ))}
          </div>
        )}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-1.5 text-apoio font-semibold text-texto-2">
          {meta.map((m, i) => (
            <span key={m} className="inline-flex items-center gap-2 whitespace-nowrap">{i > 0 && <span aria-hidden="true" className="w-1 h-1 rounded-full bg-linha" />}{m}</span>
          ))}
        </div>
        {metodo && !abas && (
          <CaixaInfo tom="metodo" icone={IconBolt} rotulo={metodo.nome} onClick={() => onMetodo(ex.metodo)} aria={`Método ${metodo.nome}. Toque para ver como fazer`} testid="guia-metodo" className="mt-1.5">
            {guia || "Toque para ver como fazer"}
          </CaixaInfo>
        )}
        {!metodo && ex.metodoPausado && METODOS[ex.metodoPausado] && (
          <CaixaInfo rotulo="Semana leve" testid="metodo-pausado" className="mt-1.5">
            sem {METODOS[ex.metodoPausado].nome.toLowerCase()} desta vez
          </CaixaInfo>
        )}
      </div>

      {faixaCardio}

      {ex.videoUrl ? <EspacoVideo url={ex.videoUrl} titulo={ex.nome} onAbrir={() => setVideoAberto(true)} lateral={painelLateral} onLateral={setLateral} /> : (
        <div className="flex-1 min-h-[6px] flex flex-col items-center justify-center" aria-hidden="true">
          <span className="text-selo font-extrabold tracking-[0.2em] uppercase text-texto-2">Série</span>
          <span className="font-display leading-none text-[4.5rem] text-marca" style={num}>{Math.min(serieIdx + 1, series.length)}<span className="text-texto-2">/{series.length}</span></span>
        </div>
      )}

      <div className="flex-shrink-0">
        {!lateral && <LinhaUltimaVez ultima={ultima} rodada={serieIdx} sugestao={sugestao} onToque={() => setDetalhes(true)} />}
        {ex.obs && !lateral && (
          <CaixaInfo rotulo="Recado" onClick={() => setDetalhes(true)} aria="Recado do treinador. Toque para ler" className="mb-2 [@media(max-height:690px)]:mb-1">{ex.obs}</CaixaInfo>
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
          {gravarTecnica && <BotaoAcao icone={IconVideo} onClick={() => setTecnica(true)} rotulo="Vídeo" rotuloAria="Correção de técnica: gravar um vídeo deste exercício para seu personal" />}
          <BotaoAcao icone={IconSkip} onClick={onEncerrar} rotulo={acaoEncerrar} />
        </div>
        <PrimaryButton onClick={onFinalizar} disabled={!podeFinalizar} className="!min-h-[60px] [@media(max-height:690px)]:!min-h-[52px] !text-secao !mt-2 !rounded-cartao uppercase tracking-wide">
          <IconCheck size={21} color="rgb(var(--cor-on-marca))" className="flex-shrink-0" /> <span className="truncate min-w-0">{rotuloBotao}</span>
        </PrimaryButton>
      </div>

      {videoAberto && <VideoCinema url={ex.videoUrl} titulo={nomeLimpo(ex.nome)} onFechar={() => setVideoAberto(false)} />}

      {detalhes && (
        <Sheet title="Detalhes do exercício" onClose={() => setDetalhes(false)}>
          <div className="space-y-3">
            <div className="text-corpo font-bold">{nomeLimpo(ex.nome)}</div>
            <div className="text-apoio text-texto-2">{meta.join(" · ")}</div>
            {ultima && <UltimaVez ultima={ultima} rodada={serieIdx} sugestao={sugestao} />}
            {ex.obs && (
              <div className="rounded-controle bg-superficie-2 px-3 py-2 text-apoio leading-snug">
                <span className="font-extrabold text-marca-texto">Recado do treinador: </span>{ex.obs}
              </div>
            )}
            {ex.dica && (
              <div className="rounded-controle bg-superficie-2 px-3 py-2 text-apoio leading-snug">
                <div className="font-extrabold text-marca-texto mb-0.5">Como executar</div>
                <p className="text-texto-2">{ex.dica}</p>
              </div>
            )}
            {metodo && <CaixaInfo tom="metodo" icone={IconBolt} rotulo={metodo.nome} onClick={() => { setDetalhes(false); onMetodo(ex.metodo); }}>como fazer</CaixaInfo>}
            {cardio}
          </div>
        </Sheet>
      )}

      {tecnica && (
        <Sheet title="Correção de técnica" onClose={() => setTecnica(false)}>
          <div className="text-apoio text-texto-2 leading-snug mb-3">Grave ou escolha um vídeo de {nomeLimpo(ex.nome)}. Seu personal assiste e responde em Evolução, Meus vídeos.</div>
          <GravarTecnica exercicioNome={ex.nome} sessaoId={sessaoId} />
        </Sheet>
      )}
    </div>
  );
}

const ROTULO = { reps: "Repetições", min: "Minutos", s: "Segundos", m: "Metros" };
