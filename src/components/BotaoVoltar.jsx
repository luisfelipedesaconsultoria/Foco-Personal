import React from "react";
import { IconChevronLeft } from "../icons";

// Botão de voltar do sistema: mesmo tamanho, peso e área de toque em todas as telas.
//   sobreCampo  o botão está sobre o campo colorido do topo (usa a cor de texto do campo)
export default function BotaoVoltar({ onClick, children = "Voltar", sobreCampo = false, className = "" }) {
  return (
    <button type="button" onClick={onClick} className={`inline-flex items-center gap-1 min-h-[44px] -ml-1 pr-3 text-[0.8125rem] font-bold toque ${sobreCampo ? "text-onGreen opacity-80" : "text-muted"} ${className}`}>
      <IconChevronLeft size={14} /> {children}
    </button>
  );
}
