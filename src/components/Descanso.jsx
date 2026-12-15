import React, { useEffect, useState } from "react";

const OPCOES = [45, 60, 90, 120];
const CHAVE = "descansoSeg";

export function descansoPadrao() {
  const salvo = Number(window.localStorage.getItem(CHAVE));
  return OPCOES.includes(salvo) ? salvo : 90;
}

function avisar() {
  try {
    navigator.vibrate?.([200, 100, 200]);
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) {
      const ctx = new Ctx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = 880;
      gain.gain.value = 0.15;
      osc.connect(gain).connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.35);
    }
  } catch {
    /* sem som/vibração neste aparelho */
  }
}

// Barra fixa acima do menu: contagem regressiva do descanso entre séries.
// `inicio` muda a cada série marcada e reinicia a contagem.
export default function Descanso({ inicio }) {
  const [duracao, setDuracao] = useState(descansoPadrao);
  const [restante, setRestante] = useState(0);
  const [terminou, setTerminou] = useState(false);

  useEffect(() => {
    if (!inicio) return undefined;
    setTerminou(false);
    setRestante(duracao);
    const fim = inicio + duracao * 1000;
    const t = setInterval(() => {
      const r = Math.max(0, Math.ceil((fim - Date.now()) / 1000));
      setRestante(r);
      if (r === 0) {
        clearInterval(t);
        setTerminou(true);
        avisar();
      }
    }, 250);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inicio]);

  if (!inicio || (restante === 0 && !terminou)) return null;

  const escolher = (d) => {
    window.localStorage.setItem(CHAVE, String(d));
    setDuracao(d);
  };
  const mmss = `${Math.floor(restante / 60)}:${String(restante % 60).padStart(2, "0")}`;

  return (
    <div
      role="timer"
      aria-live="off"
      className="fixed left-1/2 -translate-x-1/2 w-[calc(100%-24px)] max-w-[396px] z-30 rounded-[14px] border px-4 py-3 flex items-center gap-3"
      style={{ bottom: "calc(5.2rem + env(safe-area-inset-bottom))", background: "rgb(var(--c-surface))", borderColor: terminou ? "rgb(var(--c-marca))" : "rgb(var(--c-line))", boxShadow: terminou ? "0 0 24px rgb(var(--c-marca) / 0.35)" : "none" }}
    >
      <div className="flex-1">
        <div className="text-[0.75rem] text-muted font-bold">{terminou ? "Descanso terminou" : "Descansando"}</div>
        <div className="font-num text-[2.125rem] leading-none" style={{ color: terminou ? "rgb(var(--c-marca))" : "rgb(var(--c-ink))" }}>
          {terminou ? "Bora!" : mmss}
        </div>
      </div>
      <div className="flex gap-1.5" role="group" aria-label="Tempo de descanso">
        {OPCOES.map((d) => (
          <button
            key={d}
            onClick={() => escolher(d)}
            aria-pressed={d === duracao}
            className={`min-w-[44px] min-h-[44px] rounded-xl text-[0.75rem] font-bold border ${d === duracao ? "bg-greenDim border-green text-greenText" : "border-line text-muted"}`}
          >
            {d}s
          </button>
        ))}
      </div>
    </div>
  );
}
