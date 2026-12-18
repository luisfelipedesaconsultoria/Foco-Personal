import React, { Suspense } from "react";
import { Spinner } from "./ui";

// Envolve a tela de dentro de um layout (aluno, personal, admin): enquanto o pacote da aba carrega, só o miolo mostra o carregando.
// Sem isso o carregamento da aba cai no Suspense do app inteiro e o topo e a barra de baixo somem e voltam.
export default function AbaCarregando({ children }) {
  return (
    <Suspense
      fallback={
        <div className="min-h-[60vh] flex items-center justify-center" role="status" aria-label="Carregando">
          <Spinner size={24} color="rgb(var(--c-marca))" />
        </div>
      }
    >
      {children}
    </Suspense>
  );
}
