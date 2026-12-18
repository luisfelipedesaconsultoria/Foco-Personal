import React from "react";
import { inputCls } from "./ui";
import { CATEGORIAS } from "../lib/dicas";

// Filtro por assunto das listas de dicas: "Todos os assuntos" ou um assunto, cada um com a quantidade. Só aparece quando
// há dicas de mais de um assunto. `valor` vazio = todos.
export default function FiltroAssunto({ dicas, valor, onChange, rotulo = "Filtrar dicas por assunto" }) {
  const contagem = {};
  for (const d of dicas) contagem[d.categoria] = (contagem[d.categoria] || 0) + 1;
  const assuntos = CATEGORIAS.filter(([v]) => contagem[v]);
  if (assuntos.length < 2) return null;
  return (
    <select className={`${inputCls} !min-h-[44px]`} aria-label={rotulo} value={contagem[valor] ? valor : ""} onChange={(e) => onChange(e.target.value)}>
      <option value="">Todos os assuntos ({dicas.length})</option>
      {assuntos.map(([v, r]) => <option key={v} value={v}>{r} ({contagem[v]})</option>)}
    </select>
  );
}
