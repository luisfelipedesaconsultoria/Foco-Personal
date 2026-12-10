import React from "react";
import { Campo, inputCls } from "../ui";

// O personal dá o nome que quiser ao programa e a cada treino, para não parecer montado em série.
export default function NomesDoPrograma({ programa, onPrograma, dias, onDias, original }) {
  return (
    <div className="space-y-3.5">
      <Campo rotulo="Nome do programa" dica="É o que o aluno vê no topo do treino.">
        <input className={inputCls} value={programa} maxLength={120} placeholder={original || "Ex.: Projeto verão da Rebeca"} onChange={(e) => onPrograma(e.target.value)} />
      </Campo>
      {dias.map((d, i) => (
        <Campo key={i} rotulo={`Treino ${i + 1} de ${dias.length}`}>
          <input className={inputCls} value={d.nome} maxLength={80} placeholder={d.original || `Treino ${String.fromCharCode(65 + i)}`} onChange={(e) => onDias(dias.map((x, k) => (k === i ? { ...x, nome: e.target.value } : x)))} />
        </Campo>
      ))}
      {!dias.length && <div className="text-[0.8125rem] text-muted">Escolha o treino abaixo para dar nome a cada dia.</div>}
    </div>
  );
}
