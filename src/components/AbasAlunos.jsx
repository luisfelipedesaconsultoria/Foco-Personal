import React from "react";
import { NavLink } from "react-router-dom";
import { NoCampo } from "./Campo";

// Abas do menu "Alunos": a lista, a biblioteca de treinos (com a biblioteca de exercícios) e os modelos de avaliação. Ficam no campo do topo, sublinhadas.
const ABAS = [
  ["/treinador/alunos", "Alunos"],
  ["/treinador/treinos", "Biblioteca de treinos"],
  ["/treinador/modelos", "Modelos de avaliação"],
];

export default function AbasAlunos() {
  return (
    <NoCampo>
      <nav aria-label="Seções de Alunos" className="abas-campo abas-quebra -mb-1">
        {ABAS.map(([to, rotulo]) => (
          <NavLink key={to} to={to} end className="relative py-3 font-bold text-corpo min-h-[44px] flex items-center">
            {rotulo}
          </NavLink>
        ))}
      </nav>
    </NoCampo>
  );
}
