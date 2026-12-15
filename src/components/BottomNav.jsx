import React, { useEffect, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { IconPlus } from "../icons";

// Menu inferior: o item ativo ganha a cor da marca e um traço no topo (sem bloco de fundo) e cada alvo de toque tem
// pelo menos 56 px de altura.
// `centro` ({ rotulo, onClick }) põe o botão de ações rápidas no meio da barra, com 2 itens de cada lado.
export default function BottomNav({ items, className = "", centro }) {
  const { pathname } = useLocation();
  const metade = Math.ceil(items.length / 2);
  const esquerda = centro ? items.slice(0, metade) : items;
  const direita = centro ? items.slice(metade) : [];
  // `tambem`: outras telas que pertencem a este menu (ex.: Treinos fica dentro de Alunos).
  // Resposta imediata ao toque: o item já fica marcado antes de a tela nova abrir (a troca de tela pode levar um instante).
  const [tocado, setTocado] = useState(null);
  useEffect(() => setTocado(null), [pathname]);
  const renderItem = ({ to, icon: Icon, label, end, badge, tambem }) => (
    <NavLink
      key={to}
      to={to}
      end={end}
      onPointerDown={() => setTocado(to)}
      className={({ isActive }) => `relative flex-1 min-w-0 flex flex-col items-center justify-center gap-1 min-h-[56px] pt-1 text-[0.65625rem] font-extrabold select-none [touch-action:manipulation] active:opacity-70 ${(tocado ? tocado === to : isActive || (tambem || []).some((p) => pathname.startsWith(p))) ? "text-ink" : "text-muted"}`}
    >
      {({ isActive: ativoPadrao }) => {
        const isActive = tocado ? tocado === to : ativoPadrao || (tambem || []).some((p) => pathname.startsWith(p));
        return (
        <>
          <span className="relative flex items-center justify-center h-7">
            <Icon size={24} duo={isActive} />
            {badge > 0 && <span className="absolute -top-0.5 -right-2.5 min-w-[17px] h-[17px] px-1 rounded-[5px] bg-coral text-white text-[0.625rem] font-extrabold flex items-center justify-center">{badge > 9 ? "9+" : badge}</span>}
          </span>
          <span className="leading-none truncate max-w-full" data-ativo={isActive ? "1" : undefined}>{label}</span>
        </>
        );
      }}
    </NavLink>
  );
  return (
    <nav
      aria-label="Menu principal"
      className={`nao-imprimir fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[420px] bg-surface border-t border-line z-40 flex items-center px-1.5 pb-[env(safe-area-inset-bottom)] ${className}`}
    >
      {esquerda.map(renderItem)}
      {centro && (
        <button onClick={centro.onClick} aria-label={centro.rotulo || "Ações rápidas"} aria-haspopup="dialog" className="btn-3d relative mx-1.5 w-[52px] h-[46px] rounded-[14px] bg-green text-onGreen flex items-center justify-center flex-shrink-0">
          <IconPlus size={24} strokeWidth={2.4} />
          {centro.indicador && <span className="ponto-ao-vivo absolute -top-1 -right-1 ring-2 ring-surface" aria-label="Treino ao vivo em andamento" />}
        </button>
      )}
      {direita.map(renderItem)}
    </nav>
  );
}
