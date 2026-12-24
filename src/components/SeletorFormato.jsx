import React from "react";
import { FORMATOS } from "../lib/formatoAtendimento";

// Escolha de como o aluno treina: presencial, consultoria de musculação ou de corrida. Uma linha por opção (alvo de 52 px),
// só uma marcada por vez. Serve ao cadastro do aluno e ao cadastro feito pelo personal.
export default function SeletorFormato({ valor, onChange, rotulo = "Como você vai treinar" }) {
  return (
    <div role="radiogroup" aria-label={rotulo} className="space-y-1.5" data-testid="seletor-formato">
      {FORMATOS.map((f) => {
        const ativo = valor === f.id;
        return (
          <button
            key={f.id}
            type="button"
            role="radio"
            aria-checked={ativo}
            onClick={() => onChange(f.id)}
            data-formato={f.id}
            className={`w-full min-h-[52px] rounded-controle border-[1.5px] px-3.5 py-2 flex items-center gap-3 text-left transition-colors ${ativo ? "border-marca bg-marca-fraca" : "border-linha bg-superficie"}`}
          >
            <span className={`w-5 h-5 rounded-full border-2 flex-shrink-0 flex items-center justify-center ${ativo ? "border-marca" : "border-linha"}`} aria-hidden="true">
              {ativo && <span className="w-2.5 h-2.5 rounded-full bg-marca" />}
            </span>
            <span className="min-w-0">
              <span className="block font-bold text-corpo leading-snug">{f.rotulo}</span>
              <span className="block text-legenda text-texto-2 leading-snug">{f.apoio}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
