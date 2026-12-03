import React, { useEffect, useState } from "react";
import { Card, Avatar } from "./ui";
import { getHRZone, estimateMaxHR, HR_ZONES } from "../lib/calorieCalc";
import { formatDuration } from "../lib/format";
import { IconClose, IconHeartbeat } from "../icons";

const SEM_SINAL_MS = 10000; // sem leitura há mais de 10 s = "sem sinal"
const LIMITE_ALERTA = 0.92; // acima de 92% da FC máxima = alerta

// Normaliza um participante (vindo do Bluetooth deste aparelho ou da sala
// remota) e calcula zona, % da FC máxima, alerta e sinal.
export function interpretar(p, agora) {
  const fcMax = p.fcMax || estimateMaxHR(p.idade);
  const semLeitura = p.fonte === "entrada" || !p.bpm;
  const semSinal = semLeitura || (p.ts ? agora - p.ts > SEM_SINAL_MS : false);
  const pct = !semSinal && fcMax ? p.bpm / fcMax : 0;
  return {
    ...p,
    fcMax,
    semSinal,
    aguardando: semLeitura,
    pct,
    zona: semSinal ? null : getHRZone(p.bpm, fcMax),
    alerta: !semSinal && pct >= LIMITE_ALERTA,
  };
}

function useAgora(intervalo = 2000) {
  const [agora, setAgora] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setAgora(Date.now()), intervalo);
    return () => clearInterval(t);
  }, [intervalo]);
  return agora;
}

function ordenar(lista) {
  // Alertas primeiro, depois quem está mais forte, depois quem está sem sinal.
  return [...lista].sort((a, b) => Number(b.alerta) - Number(a.alerta) || Number(a.semSinal) - Number(b.semSinal) || (b.pct || 0) - (a.pct || 0));
}

function ResumoZonas({ lista }) {
  const ativos = lista.filter((p) => !p.semSinal);
  return (
    <div className="flex flex-wrap gap-1.5 mb-3" aria-label="Alunos por zona">
      {HR_ZONES.map((z) => {
        const n = ativos.filter((p) => p.zona?.zone === z.zone).length;
        return (
          <span key={z.zone} className="text-[0.75rem] font-bold px-2.5 py-1 rounded-full" style={{ color: z.color, background: `${z.color}22`, opacity: n ? 1 : 0.45 }}>
            Z{z.zone} · {n}
          </span>
        );
      })}
      <span className="text-[0.75rem] font-bold px-2.5 py-1 rounded-full bg-surface2 text-muted">Sem sinal · {lista.length - ativos.length}</span>
    </div>
  );
}

function CardAluno({ p, grande, acao }) {
  const cor = p.alerta ? "#FF3B3B" : p.zona?.color || "rgb(var(--c-muted))";
  return (
    <Card
      className={`${grande ? "!p-5" : "!p-3.5"} flex items-center gap-3 ${p.alerta ? "animate-pulse" : ""}`}
      style={{ borderColor: p.alerta ? "#FF3B3B" : undefined, borderTopColor: cor, borderTopWidth: 3 }}
    >
      <Avatar initials={p.iniciais || p.nome?.slice(0, 2).toUpperCase()} color={cor} size={grande ? 52 : 40} />
      <div className="flex-1 min-w-0">
        <div className={`font-bold truncate ${grande ? "text-[1.125rem]" : "text-[0.8125rem]"}`}>{p.nome}</div>
        {p.semSinal ? (
          <div className={`text-muted mt-0.5 ${grande ? "text-[0.875rem]" : "text-[0.75rem]"}`}>{p.aguardando ? "Aguardando a primeira leitura…" : "Sem sinal"}</div>
        ) : (
          <div className={`text-muted mt-0.5 ${grande ? "text-[0.875rem]" : "text-[0.75rem]"}`}>
            {p.zona.label} · {Math.round(p.pct * 100)}% da FC máx.
            {p.calorias != null ? ` · ${p.calorias} kcal` : ""}
            {p.elapsedSec != null ? ` · ${formatDuration(p.elapsedSec)}` : ""}
          </div>
        )}
        {p.alerta && <div className="text-[0.75rem] font-extrabold text-[#FF3B3B] mt-1">FC muito alta: reduza a intensidade</div>}
      </div>
      <div className="text-right flex-shrink-0">
        <div className="font-num leading-none" style={{ color: cor, fontSize: grande ? 64 : 34 }}>
          {p.semSinal ? "--" : p.bpm}
        </div>
        {!grande && <div className="text-[0.75rem] text-muted">bpm</div>}
      </div>
      {acao}
    </Card>
  );
}

// Telão: tela cheia para projetar no estúdio. Mantém a tela acesa quando o
// navegador permite.
function Telao({ lista, onSair }) {
  useEffect(() => {
    let trava = null;
    navigator.wakeLock?.request("screen").then((t) => (trava = t)).catch(() => {});
    document.documentElement.requestFullscreen?.().catch(() => {});
    const aoTecla = (e) => e.key === "Escape" && onSair();
    document.addEventListener("keydown", aoTecla);
    return () => {
      document.removeEventListener("keydown", aoTecla);
      trava?.release?.().catch(() => {});
      if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    };
  }, [onSair]);

  return (
    <div className="fixed inset-0 z-[70] bg-black overflow-y-auto p-4" role="dialog" aria-modal="true" aria-label="Telão da aula">
      <div className="flex items-center justify-between mb-3">
        <ResumoZonas lista={lista} />
        <button onClick={onSair} aria-label="Sair do telão" className="p-3 rounded-full border border-line text-muted flex-shrink-0 ml-3">
          <IconClose size={22} />
        </button>
      </div>
      <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 xl:grid-cols-3">
        {lista.map((p) => (
          <CardAluno key={p.id} p={p} grande />
        ))}
      </div>
    </div>
  );
}

// Painel único da aula: serve para os braceletes deste aparelho e para a sala remota.
export default function PainelAoVivo({ participantes, vazio, renderAcao }) {
  const agora = useAgora();
  const [telao, setTelao] = useState(false);
  const lista = ordenar(participantes.map((p) => interpretar(p, agora)));
  const emAlerta = lista.filter((p) => p.alerta);

  if (!lista.length) return vazio || null;

  return (
    <div>
      <ResumoZonas lista={lista} />
      {emAlerta.length > 0 && (
        <div role="alert" className="mb-3 rounded-2xl border border-[#FF3B3B] bg-[#FF3B3B]/10 p-3 text-[0.78125rem] font-bold text-[#FF3B3B]">
          {emAlerta.length === 1 ? `${emAlerta[0].nome} está` : `${emAlerta.length} alunos estão`} acima de {Math.round(LIMITE_ALERTA * 100)}% da FC máxima.
        </div>
      )}
      <div className="space-y-2.5">
        {lista.map((p) => (
          <CardAluno key={p.id} p={p} acao={renderAcao?.(p)} />
        ))}
      </div>
      <button onClick={() => setTelao(true)} className="mt-4 w-full flex items-center justify-center gap-2 border border-green text-greenText font-bold text-[0.8125rem] py-3 rounded-2xl">
        <IconHeartbeat size={16} /> Abrir telão da aula
      </button>
      {telao && <Telao lista={lista} onSair={() => setTelao(false)} />}
    </div>
  );
}
