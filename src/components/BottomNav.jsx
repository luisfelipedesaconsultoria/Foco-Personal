import React from "react";
import { NavLink, useLocation } from "react-router-dom";
import { IconPlus } from "../icons";

// Menu inferior: o item ativo ganha uma "pílula" atrás do ícone (estilo de app,
// não de site) e cada alvo de toque tem pelo menos 56 px de altura.
// `centro` ({ rotulo, onClick }) põe o botão de ações rápidas no meio da barra, com 2 itens de cada lado.
export default function BottomNav({ items, className = "", centro }) {
  const { pathname } = useLocation();
  const metade = Math.ceil(items.length / 2);
  const esquerda = centro ? items.slice(0, metade) : items;
  const direita = centro ? items.slice(metade) : [];
  // `tambem`: outras telas que pertencem a este menu (ex.: Treinos fica dentro de Alunos).
  const renderItem = ({ to, icon: Icon, label, end, badge, tambem }) => (
    <NavLink
      key={to}
      to={to}
      end={end}
      className={({ isActive }) => `flex-1 flex flex-col items-center justify-center gap-0.5 min-h-[56px] text-[0.75rem] font-bold transition-colors ${isActive || (tambem || []).some((p) => pathname.startsWith(p)) ? "text-greenText" : "text-muted"}`}
    >
      {({ isActive: ativoPadrao }) => {
        const isActive = ativoPadrao || (tambem || []).some((p) => pathname.startsWith(p));
        return (
        <>
          <span className={`relative flex items-center justify-center h-8 px-4 rounded-full transition-all ${isActive ? "bg-greenDim scale-105" : ""}`}>
            <Icon size={21} />
            {badge > 0 && <span className="absolute -top-0.5 right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-coral text-white text-[0.625rem] font-extrabold flex items-center justify-center">{badge > 9 ? "9+" : badge}</span>}
          </span>
          <span className="leading-none">{label}</span>
        </>
        );
      }}
    </NavLink>
  );
  return (
    <nav
      aria-label="Menu principal"
      className={`nao-imprimir fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[420px] bg-surface/92 backdrop-blur-xl border-t border-line flex items-center px-1.5 pb-[calc(0.4rem+env(safe-area-inset-bottom))] pt-1.5 z-40 ${className}`}
    >
      {esquerda.map(renderItem)}
      {centro && (
        <button onClick={centro.onClick} aria-label={centro.rotulo || "Ações rápidas"} aria-haspopup="dialog" className="btn-3d relative -mt-7 mx-1.5 w-[58px] h-[58px] rounded-full bg-green text-onGreen flex items-center justify-center flex-shrink-0">
          <IconPlus size={26} />
          {centro.indicador && <span className="ponto-ao-vivo absolute top-0.5 right-0.5 ring-2 ring-surface" aria-label="Treino ao vivo em andamento" />}
        </button>
      )}
      {direita.map(renderItem)}
    </nav>
  );
}
