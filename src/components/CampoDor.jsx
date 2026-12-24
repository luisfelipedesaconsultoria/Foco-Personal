import React from "react";
import { inputCls } from "./ui";

// "Alguma dor ou lesão?": a linha inteira é o interruptor (alvo grande) e, ligado, pede o local. Serve ao check-in de chegada
// do atendimento e ao check-in rápido do aluno.
export default function CampoDor({ dor, onDor, local, onLocal, dica = "O treino considera o que você marcar." }) {
  return (
    <div>
      <button type="button" onClick={() => onDor(!dor)} role="switch" aria-checked={dor} className="w-full min-h-[44px] flex items-center gap-3.5 text-left toque">
        <span className="flex-1"><b className="block text-corpo">Alguma dor ou lesão?</b><span className="block text-legenda text-texto-2">{dica}</span></span>
        <span className="relative w-[50px] h-[30px] rounded-selo flex-shrink-0" style={{ background: dor ? "rgb(var(--cor-marca))" : "rgb(var(--cor-texto) / 0.14)" }}>
          <span className="absolute top-1 w-[22px] h-[22px] rounded-selo" style={{ left: dor ? 24 : 4, background: dor ? "rgb(var(--cor-on-marca))" : "rgb(var(--cor-texto) / 0.55)" }} />
        </span>
      </button>
      {dor && <input className={`${inputCls} mt-2`} placeholder="Onde? Ex.: ombro direito" aria-label="Local da dor" maxLength={60} value={local} onChange={(e) => onLocal(e.target.value)} />}
    </div>
  );
}
