import React from "react";
import { suave } from "../lib/tema";

// Como foi o ciclo anterior do aluno, no começo da renovação: aderência, a decisão sugerida e o motivo escrito.
// Só aparece quando o ciclo terminou. O personal decide: "recomeçar mais leve" usa o modelo de retorno que a montagem já tem.
//   ciclo     o que o servidor devolve (useCicloDoAluno)
//   leve      se a montagem já está marcada para recomeçar mais leve
//   onLeve    alterna o recomeço mais leve (só aparece quando a sugestão é reconstruir)
export default function CicloDoAluno({ ciclo, leve = false, onLeve, className = "" }) {
  if (!ciclo || !ciclo.temPeriodizacao || !ciclo.encerrado) return null;
  const reconstruir = ciclo.decisao === "reconstruir";
  const cor = reconstruir ? "rgb(var(--c-atencao-texto))" : "rgb(var(--c-marca))";
  return (
    <div data-testid="ciclo-do-aluno" className={`rounded-[12px] p-3 text-[0.8125rem] leading-relaxed ${className}`} style={{ background: suave(cor, 12), border: `1px solid ${suave(cor, 40)}` }}>
      <div className="font-bold" style={{ color: cor }}>
        Como foi o ciclo{ciclo.nome ? ` · ${ciclo.nome}` : ""}
      </div>
      <div className="mt-0.5">{ciclo.texto}</div>
      {reconstruir && onLeve && (
        <button type="button" onClick={onLeve} aria-pressed={leve} data-testid="ciclo-recomecar-leve" className="mt-2 min-h-[44px] px-4 rounded-full text-[0.8125rem] font-bold" style={leve ? { background: cor, color: "rgb(var(--c-on-marca))" } : { border: `1px solid ${suave(cor, 60)}`, color: cor }}>
          {leve ? "Recomeçando mais leve" : "Recomeçar mais leve"}
        </button>
      )}
    </div>
  );
}
