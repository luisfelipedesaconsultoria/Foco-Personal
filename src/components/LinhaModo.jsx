import React from "react";
import { inputCls } from "./ui";
import { MODOS_ASSISTENTE } from "../lib/regras";

// Uma ação do assistente com a escolha de como o app age: perguntar (aparece em "O que o sistema preparou"), sozinho ou desligado.
// `sozinho: false` esconde "Sozinho" (agenda e ciclo sempre esperam o toque). Com `geral` (exceção por aluno), `valor` null = "Como no geral".
export default function LinhaModo({ id, nome, texto, valor, geral, sozinho = true, onChange, desabilitado }) {
  const rotulo = (m) => MODOS_ASSISTENTE.find(([v]) => v === m)?.[1] || m;
  return (
    <div className="py-3 border-t border-linha first:border-t-0">
      <div className="flex items-center justify-between gap-3">
        <label htmlFor={id} className="text-corpo font-bold flex-1 min-w-0">{nome}</label>
        <select id={id} className={`${inputCls} !w-auto !min-h-[44px] !py-2 text-apoio`} disabled={desabilitado} value={valor === null ? "geral" : valor} onChange={(e) => onChange(e.target.value === "geral" ? null : e.target.value)}>
          {geral !== undefined && <option value="geral">Como no geral ({rotulo(geral)})</option>}
          {MODOS_ASSISTENTE.filter(([v]) => sozinho || v !== "sozinho").map(([v, r]) => <option key={v} value={v}>{r}</option>)}
        </select>
      </div>
      {texto && <div className="text-legenda text-texto-2 mt-0.5 leading-relaxed">{texto}</div>}
    </div>
  );
}
