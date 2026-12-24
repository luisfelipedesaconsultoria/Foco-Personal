import React from "react";

// Liga/desliga de um toque (acessível como "switch").
export default function Interruptor({ ligado, onChange, rotulo, desabilitado }) {
  return (
    <button type="button" role="switch" aria-checked={ligado} aria-label={rotulo} onClick={onChange} disabled={desabilitado} className={`relative w-12 h-7 rounded-full flex-shrink-0 transition-colors disabled:opacity-50 before:content-[''] before:absolute before:-inset-x-1 before:-inset-y-2 ${ligado ? "bg-marca" : "bg-linha"}`}>
      <span className={`absolute top-0.5 w-6 h-6 rounded-full bg-white transition-all ${ligado ? "left-[22px]" : "left-0.5"}`} />
    </button>
  );
}
