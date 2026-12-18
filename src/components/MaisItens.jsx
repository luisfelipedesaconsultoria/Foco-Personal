import React from "react";
import { OutlineButton } from "./ui";

// "Ver mais N" no fim de uma lista longa que mostra poucos itens de cada vez (as dicas não têm limite de quantidade).
export default function MaisItens({ restantes, passo, onMais }) {
  if (restantes <= 0) return null;
  return <OutlineButton className="!mt-3" onClick={onMais} data-testid="ver-mais">Ver mais {Math.min(restantes, passo)}</OutlineButton>;
}
