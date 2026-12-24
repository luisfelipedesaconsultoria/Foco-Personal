import React from "react";
import { suave } from "../../lib/tema";
import { IconChevronRight } from "../../icons";
import { CORES } from "../../lib/cores";

// Caixa de informação da tela do exercício: UM padrão para método, recado, semana leve e avisos.
// Altura fixa (34 px), uma linha só, rótulo em negrito + texto cortado com "…"; o conteúdo inteiro fica a um toque
// (onClick abre o painel certo). Nada de caixa que cresce e empurra a tela.
// tom: "neutro" (cinza), "metodo" (âmbar), "tracejado" (aviso opcional, como o bracelete).
const AMBAR = CORES.alerta;

export default function CaixaInfo({ rotulo, children, tom = "neutro", icone: Icone, onClick, testid, aria, linhas = 1, className = "" }) {
  const Raiz = onClick ? "button" : "div";
  const estilo = tom === "metodo" ? { background: suave(AMBAR, 13), border: `1px solid ${suave(AMBAR, 38)}` } : undefined;
  const base = tom === "tracejado" ? "border border-dashed border-linha" : tom === "neutro" ? "bg-superficie-2" : "";
  const corRotulo = tom === "metodo" ? { color: "rgb(var(--cor-texto))" } : { color: "rgb(var(--cor-marca-texto))" };
  const corpo = linhas === 1
    ? "truncate"
    : "leading-snug";
  return (
    <Raiz
      onClick={onClick}
      aria-label={aria}
      data-testid={testid}
      style={estilo}
      className={`w-full min-h-[40px] rounded-controle px-3 flex items-center gap-2 text-left text-legenda ${linhas === 1 ? "" : "py-1.5"} ${base} ${className}`}
    >
      {Icone && <span className="flex-shrink-0" style={tom === "metodo" ? { color: AMBAR } : undefined}><Icone size={14} /></span>}
      {rotulo && <span className="font-extrabold flex-shrink-0" style={corRotulo}>{rotulo}</span>}
      <span
        className={`min-w-0 flex-1 font-semibold ${tom === "metodo" ? "" : "text-texto-2"} ${corpo}`}
        style={linhas === 1 ? undefined : { display: "-webkit-box", WebkitBoxOrient: "vertical", WebkitLineClamp: linhas, overflow: "hidden" }}
      >
        {children}
      </span>
      {onClick && <IconChevronRight size={13} className="flex-shrink-0 text-texto-2" />}
    </Raiz>
  );
}
