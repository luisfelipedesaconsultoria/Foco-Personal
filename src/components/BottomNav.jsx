import React from "react";
import { NavLink } from "react-router-dom";

// Menu inferior: o item ativo ganha uma "pílula" atrás do ícone (estilo de app,
// não de site) e cada alvo de toque tem pelo menos 56 px de altura.
export default function BottomNav({ items, className = "" }) {
  return (
    <nav
      aria-label="Menu principal"
      className={`nao-imprimir fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[420px] bg-surface/92 backdrop-blur-xl border-t border-line flex px-1.5 pb-[calc(0.4rem+env(safe-area-inset-bottom))] pt-1.5 z-40 ${className}`}
    >
      {items.map(({ to, icon: Icon, label, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) => `flex-1 flex flex-col items-center justify-center gap-0.5 min-h-[56px] text-[0.75rem] font-bold transition-colors ${isActive ? "text-greenText" : "text-muted"}`}
        >
          {({ isActive }) => (
            <>
              <span className={`flex items-center justify-center h-8 px-4 rounded-full transition-all ${isActive ? "bg-greenDim scale-105" : ""}`}>
                <Icon size={21} />
              </span>
              <span className="leading-none">{label}</span>
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );
}
