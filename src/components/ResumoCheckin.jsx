import React from "react";
import { alertasDoCheckin, resumoDoCheckin } from "../lib/checkin";

// Como o aluno chegou para treinar: linha de resumo + pontos de atenção (dor, álcool, sono ruim...).
export default function ResumoCheckin({ checkin, className = "" }) {
  if (!checkin) return null;
  const alertas = alertasDoCheckin(checkin);
  const resumo = resumoDoCheckin(checkin);
  return (
    <div data-testid="resumo-checkin" className={className}>
      {resumo && <div className="text-apoio leading-relaxed">{resumo}</div>}
      {alertas.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mt-1.5">
          {alertas.map((a) => (
            <span key={a.id} className={`text-selo font-extrabold px-2 py-1 rounded-controle ${a.grave ? "bg-erro/15 text-erro" : "bg-superficie text-texto-2 border border-linha"}`}>
              {a.texto}
            </span>
          ))}
        </div>
      )}
      {checkin.obs && <div className="text-apoio text-texto-2 mt-1.5">"{checkin.obs}"</div>}
    </div>
  );
}
