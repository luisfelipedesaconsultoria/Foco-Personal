import React from "react";
import { IconChevronLeft } from "../icons";

// Botão de voltar do sistema: mesmo tamanho, peso e área de toque em todas as telas.
//   sobreCampo  o botão está sobre o campo colorido do topo (usa a cor de texto do campo)
export default function BotaoVoltar({ onClick, children = "Voltar", sobreCampo = false, soIcone = false, className = "" }) {
  // soIcone: só a seta (alvo de 44 px), para linhas apertadas do campo; o texto vira o nome do botão.
  if (soIcone) {
    return (
      <button type="button" onClick={onClick} aria-label={typeof children === "string" ? children : "Voltar"} className={`w-11 h-11 -ml-2.5 flex-shrink-0 inline-flex items-center justify-center toque ${sobreCampo ? "text-sobre-marca" : "text-texto-2"} ${className}`}>
        <IconChevronLeft size={22} />
      </button>
    );
  }
  return (
    <button type="button" onClick={onClick} className={`inline-flex items-center gap-1 min-h-[44px] -ml-1 pr-3 text-apoio font-bold toque ${sobreCampo ? "text-sobre-marca opacity-80" : "text-texto-2"} ${className}`}>
      <IconChevronLeft size={14} /> {children}
    </button>
  );
}
