import React, { Suspense } from "react";
import { useLocation } from "react-router-dom";
import { Spinner } from "./ui";
import ErrorBoundary from "./ErrorBoundary";

// Envolve a tela de dentro de um layout (aluno, personal, admin): enquanto o pacote da aba carrega, só o miolo mostra o carregando.
// Sem isso o carregamento da aba cai no Suspense do app inteiro e o topo e a barra de baixo somem e voltam.
// Também é a barreira de erro da área ("aluno" | "treinador" | "admin"): se uma tela quebra, só o miolo mostra "Tentar de novo".
export default function AbaCarregando({ children, area }) {
  const { pathname } = useLocation();
  return (
    <ErrorBoundary area={area} chave={pathname}>
    <Suspense
      fallback={
        <div className="min-h-[60vh] flex items-center justify-center" role="status" aria-label="Carregando">
          <Spinner size={24} color="rgb(var(--cor-marca))" />
        </div>
      }
    >
      {children}
    </Suspense>
    </ErrorBoundary>
  );
}
