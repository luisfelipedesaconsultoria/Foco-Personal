import React from "react";
import { NIVEIS_NOTA } from "../lib/checkinDiario";

// Nota de 1 a 5 (energia, sono, humor) em cinco botões; tocar de novo na nota escolhida desmarca. Serve ao check-in rápido
// do aluno e ao check-in de chegada do atendimento.
export default function EscalaNota({ rotulo, valor, onChange }) {
  return (
    <div>
      <div className="f-lab">{rotulo}</div>
      <div className="f-esc" role="radiogroup" aria-label={rotulo}>
        {NIVEIS_NOTA.map((n, i) => (
          <button key={n} type="button" role="radio" aria-checked={valor === i + 1} aria-label={`${i + 1} · ${n}`} onClick={() => onChange(valor === i + 1 ? null : i + 1)}>
            {i + 1}
          </button>
        ))}
      </div>
    </div>
  );
}
