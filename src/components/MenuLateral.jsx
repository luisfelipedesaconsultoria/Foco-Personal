import React from "react";
import { NavLink, useLocation } from "react-router-dom";
import { IconPlus } from "../icons";

// Menu lateral do computador (220 px), com os mesmos destinos do menu de baixo do celular (D1). Serve ao personal e à administração.
// `topo`: a marca de quem está logado; `acao` ({ rotulo, onClick }): o atalho de ações rápidas, quando o papel tem.
export default function MenuLateral({ itens, topo, acao }) {
  const { pathname } = useLocation();
  return (
    <aside aria-label="Menu lateral" className="nao-imprimir hidden md:flex flex-col gap-1 w-[220px] flex-shrink-0 sticky top-0 h-screen overflow-y-auto border-r border-linha px-3 py-5">
      {topo && <div className="px-2 pb-3">{topo}</div>}
      {acao && (
        <button onClick={acao.onClick} className="btn-3d flex items-center justify-center gap-2 min-h-[44px] mb-2 rounded-controle bg-marca text-sobre-marca font-extrabold text-corpo">
          <IconPlus size={17} /> {acao.rotulo}
        </button>
      )}
      {itens.map(({ to, icon: Icon, label, end, tambem, badge }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) => `flex items-center gap-3 min-h-[44px] px-3 rounded-controle text-corpo font-bold transition-colors ${isActive || (tambem || []).some((p) => pathname.startsWith(p)) ? "bg-marca-fraca text-marca-texto" : "text-texto-2 hover:bg-superficie-2"}`}
        >
          <Icon size={19} />
          {label}
          {badge > 0 && <span className="ml-auto min-w-[20px] h-5 px-1.5 rounded-controle bg-erro-fill text-fundo text-selo font-extrabold flex items-center justify-center" aria-label={`${badge} novos`}>{badge > 9 ? "9+" : badge}</span>}
        </NavLink>
      ))}
    </aside>
  );
}
