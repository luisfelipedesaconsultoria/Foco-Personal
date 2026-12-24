import React from "react";
import { CORES } from "../lib/cores";

const ROTULOS = { adesao: "Adesão à rotina", energia: "Energia/disposição", satisfacao: "Satisfação", dieta: "Alimentação / dieta" };
const ALCOOL = { nao: "Não bebeu", pouco: "Bebeu pouco", frequente: "Bebeu com frequência" };

// Respostas do check-in do período: notas de 1 a 5 em bolinhas e a pergunta sobre bebida alcoólica.
// Check-ins antigos não têm dieta nem álcool: essas linhas só aparecem quando foram respondidas.
export default function NotasDoCheckin({ ratings }) {
  const r = ratings || {};
  const campos = ["adesao", "energia", "satisfacao", ...(r.dieta ? ["dieta"] : [])];
  return (
    <div data-testid="notas-checkin" className="space-y-2.5">
      {campos.map((k) => {
        const v = r[k] || 0;
        return (
          <div key={k} className="flex items-center justify-between">
            <span className="text-legenda">{ROTULOS[k]}</span>
            <div className="flex gap-1" role="img" aria-label={`${v} de 5`}>
              {Array.from({ length: 5 }, (_, i) => (
                <span key={i} className="w-2 h-2 rounded-full" style={{ background: i < v ? "rgb(var(--cor-marca))" : CORES.neutro }} />
              ))}
            </div>
          </div>
        );
      })}
      {r.alcool && (
        <div className="flex items-center justify-between">
          <span className="text-legenda">Bebida alcoólica</span>
          <span className={`text-legenda font-bold ${r.alcool === "frequente" ? "text-erro" : "text-texto-2"}`}>{ALCOOL[r.alcool] || r.alcool}</span>
        </div>
      )}
    </div>
  );
}
