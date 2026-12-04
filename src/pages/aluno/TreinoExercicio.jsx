import React from "react";
import { Navigate, useParams } from "react-router-dom";

// A tela antiga de um exercício só virou parte da sessão de treino: vídeo, séries, método, feedback e
// gravação da técnica ficam todos na mesma tela. Quem abre um exercício aqui cai direto nele na sessão.
export default function TreinoExercicio() {
  const { exercicioId } = useParams();
  return <Navigate to={`/sessao?ex=${encodeURIComponent(exercicioId || "")}`} replace />;
}
