import React from "react";
import { Chip } from "./ui";
import { MODALIDADES, NIVEIS } from "../lib/modalidades";

// Botões fixos de modalidade (todas sempre à vista, rolam de lado) e escolha do nível, no topo da biblioteca de treinos.
// `porModalidade` e `porNivel` trazem a quantidade de cada opção já considerando os outros filtros.
export default function FiltroModelos({ modalidade, nivel, porModalidade, porNivel, onModalidade, onNivel }) {
  const total = Object.values(porModalidade).reduce((a, b) => a + b, 0);
  return (
    <div>
      <div className="fileira mt-3 !pb-1" role="group" aria-label="Modalidade">
        <Chip ativo={modalidade === "todos"} onClick={() => onModalidade("todos")}>Todas ({total})</Chip>
        {MODALIDADES.map(([k, rotulo]) => (
          <Chip key={k} ativo={modalidade === k} onClick={() => onModalidade(k)}>{rotulo} ({porModalidade[k] || 0})</Chip>
        ))}
      </div>
      <div className="grid grid-cols-4 gap-1 mt-2 p-1 rounded-cartao bg-superficie-2" role="group" aria-label="Nível">
        {[["todos", "Todos"], ...NIVEIS].map(([k, rotulo]) => (
          <button
            key={k}
            type="button"
            aria-pressed={nivel === k}
            onClick={() => onNivel(k)}
            className={`min-h-[44px] rounded-controle text-legenda font-bold leading-tight px-1 transition-colors ${nivel === k ? "bg-marca text-sobre-marca" : "text-texto-2"}`}
          >
            {rotulo}
            <span className="block text-selo font-semibold">{k === "todos" ? Object.values(porNivel).reduce((a, b) => a + b, 0) : porNivel[k] || 0}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
