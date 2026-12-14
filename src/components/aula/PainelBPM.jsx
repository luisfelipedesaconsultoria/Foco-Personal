import React from "react";
import { StatTile, COR_SEM_LEITURA } from "./AulaUI";
import { ZonasBarra } from "../HistoricoCardio";
import { ProgressRing } from "../ui";
import TextoAjustado, { variantesDoNome } from "../TextoAjustado";
import { HR_ZONES } from "../../lib/calorieCalc";
import { mmss } from "../../lib/aoVivo";
import { suave } from "../../lib/tema";
import { IconBattery, IconFlame, IconBolt, IconHeartbeat, IconExpand } from "../../icons";

export function EscadaZonas({ atual }) {
  return (
    <div className="grid grid-cols-5 gap-1.5" aria-label="Zonas de frequência cardíaca">
      {HR_ZONES.map((z) => {
        const ligada = atual === z.zone;
        return (
          <div key={z.zone} className="rounded-xl py-1.5 text-center transition-all" style={{ background: ligada ? z.color : suave(z.color, 14), color: ligada ? "#0b0f0c" : z.color, transform: ligada ? "scale(1.06)" : "none" }}>
            <div className="font-num text-[1.125rem] leading-none">Z{z.zone}</div>
          </div>
        );
      })}
    </div>
  );
}

// A mesma tela de treino ao vivo que o aluno vê (anel com os batimentos, zona, escada de zonas, calorias, tempo, pontos e XP),
// agora também usada pelo personal no atendimento individual. `x`: { bpm, pct, zone, calories, elapsedSec, pontos, xp,
// zonasSeg, status, battery }.
export default function PainelBPM({ x, rotulo = "TREINO", gam = true, nome = null, onTelaCheia = null, children }) {
  const conectado = x.status === "connected" || x.status === "reconnecting";
  const reconectando = x.status === "reconnecting";
  const pausado = !conectado && x.status !== "connecting";
  const cor = pausado ? COR_SEM_LEITURA : x.zone?.color || "rgb(var(--c-marca))";
  const batida = x.bpm && !pausado ? { animationDuration: `${Math.max(0.35, 60 / x.bpm)}s` } : undefined;

  return (
    <div className="rounded-[26px] border p-5 relative overflow-hidden" style={{ borderColor: suave(cor, 55), background: `linear-gradient(150deg, ${suave(cor, 20)}, rgb(var(--c-surface)) 62%)`, boxShadow: `0 18px 44px -28px ${cor}` }}>
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-2 text-[0.6875rem] font-extrabold tracking-[0.16em]" style={{ color: pausado ? "#FFB020" : "#FF6B6B" }}>
          <span className="ponto-ao-vivo" style={pausado ? { background: "#FFB020", animation: "none" } : undefined} />
          {rotulo}
          {reconectando ? " · RECONECTANDO" : pausado ? " · PAUSADO" : ""}
        </span>
        <span className="inline-flex items-center gap-2.5">
          {x.battery != null && (
            <span className="inline-flex items-center gap-1 text-[0.75rem] text-muted">
              <IconBattery size={14} /> {x.battery}%
            </span>
          )}
          {onTelaCheia && (
            <button onClick={onTelaCheia} data-testid="abrir-tela-cheia" aria-label="Abrir em tela cheia" className="inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-full border border-line text-[0.75rem] font-extrabold text-greenText"><IconExpand size={14} /> Tela cheia</button>
          )}
        </span>
      </div>
      {nome && <TextoAjustado textos={variantesDoNome(nome)} max={20} min={13} quebrar className="font-display font-bold mt-1.5" />}

      <div className="flex justify-center mt-3">
        <ProgressRing pct={Math.min(100, (x.pct || 0) * 100)} size={208} stroke={13} color={cor}>
          <span className="font-num leading-none batida" style={{ fontSize: 88, color: cor, ...batida }}>
            {x.bpm ?? "--"}
          </span>
          <span className="text-[0.8125rem] text-muted font-semibold -mt-1">bpm</span>
          {!pausado && x.bpm ? (
            <span className="text-[0.8125rem] font-extrabold mt-1" style={{ color: cor }}>
              {Math.round(x.pct * 100)}% da FC máx.
            </span>
          ) : null}
        </ProgressRing>
      </div>
      {x.bpm && !pausado && x.zone ? (
        <div className="text-center mt-2.5">
          <span className="inline-block text-[0.875rem] font-extrabold rounded-full px-3.5 py-1" style={{ color: cor, background: suave(cor, 18) }}>
            Zona {x.zone.zone} · {x.zone.label}
          </span>
        </div>
      ) : null}
      <div className="mt-4">
        <EscadaZonas atual={!pausado && x.bpm && x.zone ? x.zone.zone : 0} />
      </div>

      {pausado && (
        <div className="mt-4 rounded-2xl border border-[#FFB020]/50 bg-[#FFB020]/10 p-3 text-[0.8125rem] leading-relaxed">O bracelete desconectou. O que já foi medido está guardado: retome ou finalize para salvar.</div>
      )}

      <div className="grid grid-cols-2 gap-2.5 mt-4">
        <StatTile icone={IconFlame} valor={x.calories} rotulo="kcal" cor="#FF7A45" grande />
        <StatTile icone={IconHeartbeat} valor={mmss(x.elapsedSec)} rotulo="tempo" grande />
        {gam && <StatTile icone={IconFlame} valor={x.pontos} rotulo="pontos de esforço" cor="#FFB020" grande />}
        {gam && <StatTile icone={IconBolt} valor={x.xp} rotulo="XP deste treino" grande />}
      </div>
      <div className="mt-3.5">
        <ZonasBarra zonasSeg={x.zonasSeg} altura={10} />
      </div>
      {children}
    </div>
  );
}
