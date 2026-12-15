import React from "react";
import { alertasDoCheckin, resumoDoCheckin } from "../lib/checkin";

// Como o aluno chegou para treinar: linha de resumo + pontos de atenção (dor, álcool, sono ruim...).
export default function ResumoCheckin({ checkin, className = "" }) {
  if (!checkin) return null;
  const alertas = alertasDoCheckin(checkin);
  const resumo = resumoDoCheckin(checkin);
  return (
    <div data-testid="resumo-checkin" className={className}>
      {resumo && <div className="text-[0.8125rem] leading-relaxed">{resumo}</div>}
      {alertas.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mt-1.5">
          {alertas.map((a) => (
            <span key={a.id} className={`text-[0.6875rem] font-extrabold px-2 py-1 rounded-[12px] ${a.grave ? "bg-[#FF6B6B]/15 text-[#FF6B6B]" : "bg-surface text-muted border border-line"}`}>
              {a.texto}
            </span>
          ))}
        </div>
      )}
      {checkin.obs && <div className="text-[0.8125rem] text-muted mt-1.5">"{checkin.obs}"</div>}
    </div>
  );
}
