import React, { useCallback, useEffect, useRef } from "react";
import { ProgressRing } from "../ui";
import { ZonasBarra } from "../HistoricoCardio";
import { MetaDestaque } from "./MetaUI";
import { COR_SEM_LEITURA } from "./AulaUI";
import { HR_ZONES } from "../../lib/calorieCalc";
import { mmss } from "../../lib/aoVivo";
import { manterTelaAcesa } from "../../lib/telaAcesa";
import { suave } from "../../lib/tema";
import useCaixa from "../../lib/useCaixa";
import TextoAjustado from "../TextoAjustado";
import { IconBattery, IconFlame, IconBolt, IconClose } from "../../icons";

// Tela cheia do treino do aluno: só o que importa durante o esforço, em tamanho grande, para olhar de longe (bracelete no braço,
// celular apoiado). Tudo cabe na tela, sem rolagem: o placar (zonas, números e meta) ocupa o mínimo e o anel do batimento
// ganha todo o espaço que sobra, em pé ou deitado. Igual ao telão da aula ao vivo, mantém a tela acesa (Wake Lock, ou o vídeo
// mudo onde não existe) e pede tela cheia ao navegador; onde ele não oferece (iPhone), a própria tela cobre tudo. Sai pelo X,
// pela tecla Esc ou ao sair da tela cheia do navegador. Não finaliza nada: o treino segue igual por baixo.

function Numero({ rotulo, icone, cor, children }) {
  return (
    <div className="rounded-xl border border-line bg-surface2/70 px-2 py-1.5 min-w-0">
      <div className="flex items-center gap-1 text-[0.625rem] font-bold" style={{ color: cor }}>{icone}<span className="break-words">{rotulo}</span></div>
      <div className="font-num leading-none tabular-nums mt-0.5 text-[1.5rem]">{children}</div>
    </div>
  );
}

export default function TelaCheiaTreino({ t, gam = true, onSair: aoSair }) {
  const x = t.treino;
  // A função de sair é recriada a cada atualização da tela; sem isto, a tela cheia e a tela acesa seriam pedidas de novo a cada segundo.
  const sairRef = useRef(aoSair);
  sairRef.current = aoSair;
  const onSair = useCallback(() => sairRef.current(), []);
  const [areaAnel, { w: larguraAnel, h: alturaAnel }] = useCaixa();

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
  const cor = pausado ? COR_SEM_LEITURA : x.zone?.color || "rgb(var(--c-marca))";
  const batida = x.bpm && !pausado ? { animationDuration: `${Math.max(0.35, 60 / x.bpm)}s` } : undefined;
  const zonaAtual = !pausado && x.bpm ? x.zone?.zone : 0;
  // Cabeçalho: aula ao vivo, treino do aluno ou (no atendimento do personal) o nome de quem está medindo.
  const titulo = String(t.naAula ? t.sala?.titulo || "" : t.titulo || "").toUpperCase();
  const base = t.naAula ? "AULA" : t.rotulo || "TREINO";
  const cabecalho = titulo ? `${base} · ${titulo}` : base;
  const cabecalhoCurto = base;
  const estado = reconectando ? " · RECONECTANDO" : pausado ? " · PAUSADO" : "";

  // O anel ocupa a caixa do meio (menos a linha da zona), sem passar da largura.
  const reservaZona = 36;
  const anel = Math.max(96, Math.min(larguraAnel * 0.96, alturaAnel - reservaZona, 420));
  const fonteBpm = Math.round(anel * 0.4);

  return (
    <div
      data-testid="tela-cheia-treino"
      className="fixed inset-0 z-[80] overflow-hidden text-ink flex flex-col gap-2"
      style={{
        backgroundColor: "rgb(var(--c-bg))",
        backgroundImage: `radial-gradient(120% 90% at 50% 0%, ${suave(cor, 22)}, transparent 62%)`,
        padding: "max(10px, env(safe-area-inset-top)) max(12px, env(safe-area-inset-right)) max(10px, env(safe-area-inset-bottom)) max(12px, env(safe-area-inset-left))",
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Treino em tela cheia"
    >
      <div className="flex items-center justify-between gap-3 flex-shrink-0">
        <span className="inline-flex items-center gap-2 text-[0.6875rem] font-extrabold tracking-[0.16em] min-w-0 flex-1" style={{ color: pausado ? "#FFB020" : "#FF6B6B" }}>
          <span className="ponto-ao-vivo flex-shrink-0" style={pausado ? { background: "#FFB020", animation: "none" } : undefined} />
          <span className="flex-1 min-w-0"><TextoAjustado textos={[`${cabecalho}${estado}`, `${cabecalhoCurto}${estado}`, cabecalhoCurto]} max={11} min={8.5} /></span>
        </span>
        <div className="flex items-center gap-2.5 flex-shrink-0">
          {x.battery != null && <span className="inline-flex items-center gap-1 text-[0.75rem] text-muted"><IconBattery size={14} /> {x.battery}%</span>}
          <button onClick={onSair} aria-label="Sair da tela cheia" data-testid="sair-tela-cheia" className="w-8 h-8 rounded-full border border-line text-muted flex items-center justify-center"><IconClose size={16} /></button>
        </div>
      </div>

      {/* Em pé: o anel em cima e o placar embaixo. Deitado: o anel à esquerda e o placar à direita. */}
      <div className="flex-1 min-h-0 flex flex-col landscape:flex-row gap-2 landscape:gap-4">
        <div ref={areaAnel} className="flex-1 min-h-0 min-w-0 flex flex-col items-center justify-center gap-1.5">
          {larguraAnel > 0 && (
            <>
              <ProgressRing pct={Math.min(100, (x.pct || 0) * 100)} size={Math.round(anel)} stroke={Math.max(9, Math.round(anel * 0.05))} color={cor}>
                <span data-testid="tela-cheia-bpm" className="font-num leading-none batida" style={{ fontSize: fonteBpm, color: cor, ...batida }}>{x.bpm ?? "--"}</span>
                <span className="text-[0.8125rem] text-muted font-semibold -mt-0.5">bpm</span>
                {!pausado && x.bpm ? <span className="text-[0.875rem] font-extrabold" style={{ color: cor }}>{Math.round((x.pct || 0) * 100)}% da FC máx.</span> : null}
              </ProgressRing>
              <div className="h-[28px] flex items-center">
                {x.bpm && !pausado ? (
                  <span className="inline-block text-[0.9375rem] font-extrabold rounded-full px-3.5 py-0.5" style={{ color: cor, background: suave(cor, 18) }}>Zona {x.zone.zone} · {x.zone.label}</span>
                ) : pausado ? (
                  <span className="text-[0.75rem] font-semibold text-[#FFB020] text-center">Bracelete desconectado. Saia para reconectar.</span>
                ) : null}
              </div>
            </>
          )}
        </div>

        <div className="landscape:flex-1 min-w-0 flex flex-col justify-center gap-2 flex-shrink-0">
          <div className="grid grid-cols-5 gap-1.5" aria-label="Zonas de frequência cardíaca">
            {HR_ZONES.map((z) => {
              const ligada = zonaAtual === z.zone;
              return (
                <div key={z.zone} className="rounded-lg py-1 text-center transition-all" style={{ background: ligada ? z.color : suave(z.color, 14), color: ligada ? "#0b0f0c" : z.color, transform: ligada ? "scale(1.05)" : undefined }}>
                  <div className="font-num text-[1.0625rem] leading-none">Z{z.zone}</div>
                </div>
              );
            })}
          </div>
          <div className={`grid gap-1.5 ${gam ? "grid-cols-4 landscape:grid-cols-2" : "grid-cols-2"}`}>
            <Numero rotulo="kcal" icone={<IconFlame size={12} />} cor="#FF9A6C"><span data-testid="tela-cheia-kcal">{x.calories}</span></Numero>
            <Numero rotulo="tempo" cor="rgb(var(--c-muted))"><span data-testid="tela-cheia-tempo">{mmss(x.elapsedSec)}</span></Numero>
            {gam && (
              <>
                <Numero rotulo="pontos" cor="#FFB020">{x.pontos}</Numero>
                <Numero rotulo="XP" icone={<IconBolt size={12} />} cor="rgb(var(--c-marca-texto))">{x.xp}</Numero>
              </>
            )}
          </div>
          {gam && t.meta && <MetaDestaque tamanho="p" meta={t.meta} medido={{ calorias: x.calories, zonasSeg: x.zonasSeg }} />}
          <ZonasBarra zonasSeg={x.zonasSeg} altura={10} />
        </div>
      </div>
    </div>
  );
}
