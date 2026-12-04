import React from "react";
import { NavLink } from "react-router-dom";

// Abas do menu "Alunos": a lista, os treinos (biblioteca e modelos) e os modelos de avaliação.
const ABAS = [
  ["/treinador/alunos", "Alunos"],
  ["/treinador/treinos", "Treinos"],
  ["/treinador/modelos", "Avaliações"],
];

export default function AbasAlunos() {
  return (
    <nav aria-label="Seções de Alunos" className="fileira mb-4">
      {ABAS.map(([to, rotulo]) => (
        <NavLink
          key={to}
          to={to}
          end
          className={({ isActive }) => `flex-shrink-0 min-h-[40px] px-4 rounded-full border-2 text-[0.8125rem] font-bold flex items-center transition-colors ${isActive ? "bg-green border-green text-onGreen" : "border-line text-muted bg-surface"}`}
        >
          {rotulo}
        </NavLink>
      ))}
    </nav>
  );
}
