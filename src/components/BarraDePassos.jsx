import React from "react";

// Barra de passos de um assistente: uma faixa por passo, o atual destacado. Serve à montagem da periodização e ao diagnóstico do aluno.
//   passos  nomes dos passos, na ordem · atual  passo em que a pessoa está (começa em 1)
export default function BarraDePassos({ passos, atual, className = "mb-5" }) {
  return (
    <div className={`flex items-center gap-2 ${className}`} aria-label={`Passo ${atual} de ${passos.length}`}>
      {passos.map((p, i) => (
        <div key={p} className="flex-1">
          <div className="h-1.5 rounded-full" style={{ background: i + 1 <= atual ? "rgb(var(--cor-marca))" : "rgb(var(--cor-linha))" }} />
          <div className={`text-selo font-extrabold tracking-wider uppercase mt-1.5 ${i + 1 === atual ? "text-marca-texto" : "text-texto-2"}`}>{p}</div>
        </div>
      ))}
    </div>
  );
}
