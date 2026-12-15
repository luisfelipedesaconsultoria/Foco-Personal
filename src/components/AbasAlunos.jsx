import React from "react";
import { NavLink } from "react-router-dom";
import { NoCampo } from "./Campo";

// Abas do menu "Alunos": a lista, os treinos (biblioteca e modelos) e os modelos de avaliação. Ficam no campo do topo, sublinhadas.
const ABAS = [
  ["/treinador/alunos", "Alunos"],
  ["/treinador/treinos", "Treinos"],
  ["/treinador/modelos", "Avaliações"],
];

export default function AbasAlunos() {
  return (
    <NoCampo>
      <nav aria-label="Seções de Alunos" className="abas-campo -mb-1">
        {ABAS.map(([to, rotulo]) => (
          <NavLink key={to} to={to} end className="relative py-3 font-bold text-[0.875rem] min-h-[44px] flex items-center">
            {rotulo}
          </NavLink>
        ))}
      </nav>
    </NoCampo>
  );
}
