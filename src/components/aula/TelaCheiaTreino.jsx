import { useSempreEscuro } from "../../hooks/useSempreEscuro";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { EscadaZonas } from "./PainelBPM";
import { StatTile, COR_SEM_LEITURA } from "./AulaUI";
import { MetaDestaque } from "./MetaUI";
import { ZonasBarra } from "../HistoricoCardio";
import { ProgressRing } from "../ui";
import TextoAjustado from "../TextoAjustado";
import { mmss } from "../../lib/aoVivo";
import { manterTelaAcesa } from "../../lib/telaAcesa";
import { suave } from "../../lib/tema";
import { IconBattery, IconFlame, IconBolt, IconHeartbeat, IconClose } from "../../icons";
import { CORES } from "../../lib/cores";

// Tela cheia do treino individual (aluno no cardio dele, ou o bracelete de um aluno no atendimento do personal). É o MESMO
// cartão do treino ao vivo (PainelBPM e o cartão do cardio do aluno: anel com os batimentos, zona, escada de zonas, quadros de
// kcal, tempo, pontos e XP, meta e barra de tempo por zona), esticado para ocupar a tela toda: o anel cresce com o espaço que
// sobra e os quadros ficam em grade, em pé ou deitado, sem rolagem. Fundo cheio (nada da página aparece por baixo). Mantém a
// tela acesa (Wake Lock, ou o vídeo mudo onde não existe) e pede tela cheia ao navegador; onde ele não oferece (iPhone), a
// própria tela cobre tudo. Sai pelo X, pela tecla Esc ou ao sair da tela cheia do navegador. Não finaliza nada: o treino segue
// igual por baixo.

// Tamanho do anel: o maior quadrado que cabe no espaço livre do cartão (acompanha a rotação do aparelho).
function useQuadrado() {
  const ref = useRef(null);
  const [lado, setLado] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const medir = () => setLado(Math.floor(Math.min(el.clientWidth, el.clientHeight)));
    medir();
    if (typeof ResizeObserver === "undefined") return undefined;
    const o = new ResizeObserver(medir);
    o.observe(el);
    return () => o.disconnect();
  }, []);
  return [ref, lado];
}

export default function TelaCheiaTreino({ t, gam = true, onSair: aoSair }) {
  useSempreEscuro();
  const x = t.treino;
  // A função de sair é recriada a cada atualização da tela; sem isto, a tela cheia e a tela acesa seriam pedidas de novo a cada segundo.
  const sairRef = useRef(aoSair);
  sairRef.current = aoSair;
  const onSair = useCallback(() => sairRef.current(), []);
  const [areaAnel, lado] = useQuadrado();

  useEffect(() => {
    const soltarTela = manterTelaAcesa();
    let entrou = false;
    const pedido = document.documentElement.requestFullscreen?.();
    if (pedido?.then) pedido.then(() => { entrou = true; }).catch(() => {});
    const aoTecla = (e) => e.key === "Escape" && onSair();
    // Saiu da tela cheia do navegador (gesto do sistema, botão voltar): fecha também a nossa.
    const aoMudar = () => { if (entrou && !document.fullscreenElement) onSair(); };
    // A página por trás não rola junto quando o dedo desliza sobre a tela cheia.
    const overflowAntes = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", aoTecla);
    document.addEventListener("fullscreenchange", aoMudar);
    return () => {
      document.removeEventListener("keydown", aoTecla);
      document.removeEventListener("fullscreenchange", aoMudar);
      document.body.style.overflow = overflowAntes;
      soltarTela();
      if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    };
  }, [onSair]);

  const conectado = x.status === "connected" || x.status === "reconnecting";
  const reconectando = x.status === "reconnecting";
  const pausado = !conectado && x.status !== "connecting";
  const cor = pausado ? COR_SEM_LEITURA : x.zone?.color || "rgb(var(--cor-marca))";
  const batida = x.bpm && !pausado ? { animationDuration: `${Math.max(0.35, 60 / x.bpm)}s` } : undefined;
  const meta = gam ? t.meta || null : null;
  // Cabeçalho: aula ao vivo, treino do aluno ou (no atendimento do personal) o nome de quem está medindo.
  const titulo = String(t.naAula ? t.sala?.titulo || "" : t.titulo || "").toUpperCase();
  const base = t.naAula ? "AULA" : t.rotulo || "TREINO";
  const cabecalho = titulo ? `${base} · ${titulo}` : base;
  const estado = reconectando ? " · RECONECTANDO" : pausado ? " · PAUSADO" : "";
  const anel = Math.max(120, lado);

  return (
    <div
      data-testid="tela-cheia-treino"
      className="fixed inset-0 z-[80] text-texto overflow-hidden"
      style={{ background: "rgb(var(--cor-fundo))", padding: "max(8px, env(safe-area-inset-top)) max(8px, env(safe-area-inset-right)) max(8px, env(safe-area-inset-bottom)) max(8px, env(safe-area-inset-left))" }}
      role="dialog"
      aria-modal="true"
      aria-label="Treino em tela cheia"
    >
      <div className="h-full rounded-folha border p-3 flex flex-col gap-2 overflow-hidden" style={{ borderColor: suave(cor, 55), background: suave(cor, 20) }}>
        <div className="flex items-center justify-between gap-2 flex-shrink-0">
          <span className="inline-flex items-center gap-2 text-selo font-extrabold tracking-[0.16em] min-w-0 flex-1" style={{ color: pausado ? CORES.alerta : CORES.erro }}>
            <span className="ponto-ao-vivo flex-shrink-0" style={pausado ? { background: CORES.alerta, animation: "none" } : undefined} />
            <span className="flex-1 min-w-0"><TextoAjustado textos={[`${cabecalho}${estado}`, `${base}${estado}`, base]} max={11} min={9} /></span>
          </span>
          <span className="inline-flex items-center gap-2 flex-shrink-0">
            {x.battery != null && <span className="inline-flex items-center gap-1 text-legenda text-texto-2"><IconBattery size={14} /> {x.battery}%</span>}
            <button onClick={onSair} aria-label="Sair da tela cheia" data-testid="sair-tela-cheia" className="w-11 h-11 rounded-controle border border-linha text-texto-2 flex items-center justify-center"><IconClose size={18} /></button>
          </span>
        </div>

        {/* Em pé: o anel em cima e o resto embaixo. Deitado: o anel à esquerda e o resto à direita. */}
        <div className="flex-1 min-h-0 flex flex-col landscape:flex-row gap-2 landscape:gap-4">
          <div className="flex-1 min-h-0 min-w-0 flex flex-col items-center justify-center gap-2">
            <div ref={areaAnel} className="flex-1 min-h-0 w-full flex items-center justify-center">
              <ProgressRing pct={Math.min(100, (x.pct || 0) * 100)} size={anel} stroke={Math.max(10, Math.round(anel * 0.0625))} color={cor}>
                <div data-testid="destaque-fc" className="flex flex-col items-center">
                  <span className="font-num leading-none batida" style={{ fontSize: Math.round(anel * 0.42), color: cor, ...batida }}>{x.bpm ?? "--"}</span>
                  <span className="text-apoio text-texto-2 font-semibold -mt-1">bpm</span>
                  {!pausado && x.bpm ? <span className="text-apoio font-extrabold mt-1" style={{ color: cor }}>{Math.round((x.pct || 0) * 100)}% da FC máx.</span> : null}
                </div>
              </ProgressRing>
            </div>
            {x.bpm && !pausado && x.zone ? (
              <span className="inline-block text-corpo font-extrabold rounded-selo px-3.5 py-1 flex-shrink-0" style={{ color: cor, background: suave(cor, 18) }}>Zona {x.zone.zone} · {x.zone.label}</span>
            ) : null}
          </div>

          <div className="flex flex-col gap-2 flex-shrink-0 landscape:flex-1 landscape:min-w-0 landscape:justify-center">
            <EscadaZonas atual={!pausado && x.bpm && x.zone ? x.zone.zone : 0} />
            <div className={`grid gap-2 grid-cols-2 ${gam ? "landscape:grid-cols-4" : ""}`}>
              <StatTile icone={IconFlame} valor={x.calories} rotulo="kcal" cor={CORES.alerta} grande idValor="tela-cheia-kcal" />
              <StatTile icone={IconHeartbeat} valor={mmss(x.elapsedSec)} rotulo="tempo" grande idValor="tela-cheia-tempo" />
              {gam && <StatTile icone={IconFlame} valor={x.pontos} rotulo="pontos de esforço" cor={CORES.alerta} grande />}
              {gam && <StatTile icone={IconBolt} valor={x.xp} rotulo="XP deste treino" grande />}
            </div>
            {meta && <MetaDestaque tamanho="m" meta={meta} medido={{ calorias: x.calories, zonasSeg: x.zonasSeg }} />}
            <ZonasBarra zonasSeg={x.zonasSeg} altura={10} />
          </div>
        </div>
      </div>
    </div>
  );
}
