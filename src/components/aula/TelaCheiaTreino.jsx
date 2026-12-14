import React, { useCallback, useEffect, useRef } from "react";
import { ProgressRing } from "../ui";
import { ZonasBarra } from "../HistoricoCardio";
import { MetaDestaque } from "./MetaUI";
import { COR_SEM_LEITURA } from "./AulaUI";
import { HR_ZONES } from "../../lib/calorieCalc";
import { mmss } from "../../lib/aoVivo";
import { manterTelaAcesa } from "../../lib/telaAcesa";
import { suave } from "../../lib/tema";
import { IconBattery, IconFlame, IconBolt, IconClose } from "../../icons";

// Tela cheia do treino do aluno: só o que importa durante o esforço, em tamanho grande, para olhar de longe (bracelete no braço,
// celular apoiado). Igual ao telão da aula ao vivo, mantém a tela acesa (Wake Lock, ou o vídeo mudo onde não existe) e pede
// tela cheia ao navegador; onde ele não oferece (iPhone), a própria tela cobre tudo. Sai pelo X, pela tecla Esc ou ao sair da
// tela cheia do navegador. Não finaliza nada: o treino segue igual por baixo.
// Deitado, o anel ocupa a altura; em pé, a largura (com um teto, para não passar de metade da altura).
const tamanhoDoAnel = () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  return Math.round(w > h ? Math.min(h * 0.6, w * 0.42, 420) : Math.min(w * 0.78, h * 0.4, 360));
};

export default function TelaCheiaTreino({ t, gam = true, onSair: aoSair }) {
  const x = t.treino;
  // A função de sair é recriada a cada atualização da tela; sem isto, a tela cheia e a tela acesa seriam pedidas de novo a cada segundo.
  const sairRef = useRef(aoSair);
  sairRef.current = aoSair;
  const onSair = useCallback(() => sairRef.current(), []);

  useEffect(() => {
    const soltarTela = manterTelaAcesa();
    let entrou = false;
    const pedido = document.documentElement.requestFullscreen?.();
    if (pedido?.then) pedido.then(() => { entrou = true; }).catch(() => {});
    const aoTecla = (e) => e.key === "Escape" && onSair();
    // Saiu da tela cheia do navegador (gesto do sistema, botão voltar): fecha também a nossa.
    const aoMudar = () => { if (entrou && !document.fullscreenElement) onSair(); };
    document.addEventListener("keydown", aoTecla);
    document.addEventListener("fullscreenchange", aoMudar);
    return () => {
      document.removeEventListener("keydown", aoTecla);
      document.removeEventListener("fullscreenchange", aoMudar);
      soltarTela();
      if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    };
  }, [onSair]);

  const conectado = x.status === "connected" || x.status === "reconnecting";
  const reconectando = x.status === "reconnecting";
  const pausado = !conectado && x.status !== "connecting";
  const cor = pausado ? COR_SEM_LEITURA : x.zone?.color || "rgb(var(--c-marca))";
  const batida = x.bpm && !pausado ? { animationDuration: `${Math.max(0.35, 60 / x.bpm)}s` } : undefined;
  const zonaAtual = !pausado && x.bpm ? x.zone?.zone : 0;

  return (
    <div
      data-testid="tela-cheia-treino"
      className="fixed inset-0 z-[80] overflow-y-auto text-ink"
      style={{ backgroundColor: "rgb(var(--c-bg))", backgroundImage: `radial-gradient(120% 90% at 50% 0%, ${suave(cor, 22)}, transparent 62%)` }}
      role="dialog"
      aria-modal="true"
      aria-label="Treino em tela cheia"
    >
      <div className="min-h-full flex flex-col p-4 pt-[calc(1rem+env(safe-area-inset-top))] pb-[calc(1rem+env(safe-area-inset-bottom))]">
        <div className="flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2 text-[0.75rem] font-extrabold tracking-[0.16em] min-w-0" style={{ color: pausado ? "#FFB020" : "#FF6B6B" }}>
            <span className="ponto-ao-vivo flex-shrink-0" style={pausado ? { background: "#FFB020", animation: "none" } : undefined} />
            <span className="truncate">{t.naAula ? `AULA · ${String(t.sala?.titulo || "").toUpperCase()}` : "TREINO"}{reconectando ? " · RECONECTANDO" : pausado ? " · PAUSADO" : ""}</span>
          </span>
          <div className="flex items-center gap-3 flex-shrink-0">
            {x.battery != null && <span className="inline-flex items-center gap-1 text-[0.8125rem] text-muted"><IconBattery size={15} /> {x.battery}%</span>}
            <button onClick={onSair} aria-label="Sair da tela cheia" data-testid="sair-tela-cheia" className="p-3 rounded-full border border-line text-muted"><IconClose size={20} /></button>
          </div>
        </div>

        {/* Em pé: tudo empilhado. Deitado: batimento à esquerda, números à direita. */}
        <div className="flex-1 flex flex-col landscape:flex-row landscape:items-center gap-4 landscape:gap-8 justify-center mt-3">
          <div className="flex flex-col items-center justify-center landscape:flex-1 min-w-0">
            <ProgressRing pct={Math.min(100, (x.pct || 0) * 100)} size={tamanhoDoAnel()} stroke={16} color={cor}>
              <span data-testid="tela-cheia-bpm" className="font-num leading-none batida" style={{ fontSize: "clamp(5rem, min(26vw, 18vh), 10rem)", color: cor, ...batida }}>{x.bpm ?? "--"}</span>
              <span className="text-[0.9375rem] text-muted font-semibold -mt-1">bpm</span>
              {!pausado && x.bpm ? <span className="text-[0.9375rem] font-extrabold mt-1" style={{ color: cor }}>{Math.round((x.pct || 0) * 100)}% da FC máx.</span> : null}
            </ProgressRing>
            {x.bpm && !pausado ? (
              <span className="mt-3 inline-block text-[1.0625rem] font-extrabold rounded-full px-4 py-1.5" style={{ color: cor, background: suave(cor, 18) }}>Zona {x.zone.zone} · {x.zone.label}</span>
            ) : pausado ? (
              <span className="mt-3 text-[0.875rem] font-semibold text-[#FFB020] text-center">Bracelete desconectado. Saia da tela cheia para reconectar.</span>
            ) : null}
          </div>

          <div className="landscape:flex-1 min-w-0 space-y-3">
            <div className="grid grid-cols-5 gap-1.5" aria-label="Zonas de frequência cardíaca">
              {HR_ZONES.map((z) => {
                const ligada = zonaAtual === z.zone;
                return (
                  <div key={z.zone} className="rounded-xl py-2 text-center transition-all" style={{ background: ligada ? z.color : suave(z.color, 14), color: ligada ? "#0b0f0c" : z.color, transform: ligada ? "scale(1.06)" : undefined }}>
                    <div className="font-num text-[1.25rem] leading-none">Z{z.zone}</div>
                  </div>
                );
              })}
            </div>
            <div className="grid grid-cols-2 landscape:grid-cols-4 gap-3 landscape:gap-2">
              <div className="rounded-2xl border border-line bg-surface2/70 px-4 py-3 landscape:px-3 landscape:py-2 min-w-0">
                <div className="flex items-center gap-1.5 text-[0.8125rem] font-bold" style={{ color: "#FF9A6C" }}><IconFlame size={15} /> kcal</div>
                <div data-testid="tela-cheia-kcal" className="font-num leading-none tabular-nums mt-1" style={{ fontSize: "clamp(1.625rem, min(12vw, 7vh), 4.5rem)" }}>{x.calories}</div>
              </div>
              <div className="rounded-2xl border border-line bg-surface2/70 px-4 py-3 landscape:px-3 landscape:py-2 min-w-0">
                <div className="text-[0.8125rem] font-bold text-muted truncate">tempo</div>
                <div data-testid="tela-cheia-tempo" className="font-num leading-none tabular-nums mt-1" style={{ fontSize: "clamp(1.625rem, min(12vw, 7vh), 4.5rem)" }}>{mmss(x.elapsedSec)}</div>
              </div>
              {gam && (
                <>
                  <div className="rounded-2xl border border-line bg-surface2/70 px-4 py-3 landscape:px-3 landscape:py-2 min-w-0">
                    <div className="text-[0.8125rem] font-bold truncate" style={{ color: "#FFB020" }}>pontos de esforço</div>
                    <div className="font-num leading-none tabular-nums mt-1" style={{ fontSize: "clamp(1.625rem, min(9vw, 6vh), 3.5rem)" }}>{x.pontos}</div>
                  </div>
                  <div className="rounded-2xl border border-line bg-surface2/70 px-4 py-3 landscape:px-3 landscape:py-2 min-w-0">
                    <div className="flex items-center gap-1.5 text-[0.8125rem] font-bold text-greenText truncate"><IconBolt size={15} /> XP do treino</div>
                    <div className="font-num leading-none tabular-nums mt-1" style={{ fontSize: "clamp(1.625rem, min(9vw, 6vh), 3.5rem)" }}>{x.xp}</div>
                  </div>
                </>
              )}
            </div>
            {gam && t.meta && <MetaDestaque tamanho="g" meta={t.meta} medido={{ calorias: x.calories, zonasSeg: x.zonasSeg }} />}
            <ZonasBarra zonasSeg={x.zonasSeg} altura={14} />
          </div>
        </div>
      </div>
    </div>
  );
}
