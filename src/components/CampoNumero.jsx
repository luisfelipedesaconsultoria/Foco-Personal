import React from "react";

// Número com botões de menos e mais (alvo de 44 px) e o campo no meio para digitar. O valor é texto, como nos outros campos.
// `opcional`: abaixo do mínimo o campo fica vazio (carga e descanso podem não ter valor).
export default function CampoNumero({ rotulo, valor, onChange, passo = 1, min = 0, max = 9999, opcional = false, placeholder = "—", sufixo }) {
  const ajustar = (delta) => {
    const atual = parseFloat(String(valor).replace(",", "."));
    const base = Number.isFinite(atual) ? atual : opcional ? 0 : min;
    const novo = Math.round((base + delta) * 100) / 100;
    if (opcional && delta < 0 && novo <= min) return onChange("");
    onChange(String(Math.min(max, Math.max(min, novo))));
  };
  const botao = "w-11 h-11 flex-shrink-0 flex items-center justify-center text-[1.25rem] font-bold text-greenText rounded-[12px] bg-surface2 active:scale-95 transition-transform";
  return (
    <div className="min-w-0">
      <div className="text-[0.75rem] font-bold text-muted mb-1">
        {rotulo}
        {sufixo ? <span className="font-semibold"> · {sufixo}</span> : null}
      </div>
      <div className="flex items-center gap-1">
        <button type="button" className={botao} onClick={() => ajustar(-passo)} aria-label={`Diminuir ${rotulo}`}>−</button>
        <input
          className="flex-1 min-w-0 h-11 bg-surface2 border-2 border-line rounded-[12px] text-ink text-[0.9375rem] font-bold text-center outline-none focus:border-green"
          type="number"
          inputMode="decimal"
          min={min}
          max={max}
          step="any"
          placeholder={placeholder}
          aria-label={rotulo}
          value={valor}
          onChange={(e) => onChange(e.target.value)}
        />
        <button type="button" className={botao} onClick={() => ajustar(passo)} aria-label={`Aumentar ${rotulo}`}>+</button>
      </div>
    </div>
  );
}
