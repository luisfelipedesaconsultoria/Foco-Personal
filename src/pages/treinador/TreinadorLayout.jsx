import React from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { demoTreinador } from "../../lib/demoData";
import BottomNav from "../../components/BottomNav";
import TopBar from "../../components/TopBar";
import AvisoAssinatura from "../../components/AvisoAssinatura";
import { Logo } from "../../components/ui";
import { IconFeed, IconPeople, IconDumbbell, IconWallet, IconAthlete, IconCamera, IconVideo, IconMegaphone, IconReport, IconHeartbeat } from "../../icons";

// No celular: 5 itens na barra de baixo. A ferramenta principal do personal (Treinos) ganhou lugar
// na barra; o que é de uso eventual (Cardio, Recados, Correções...) fica no Início.
const NAV_CELULAR = [
  { to: "/treinador", icon: IconFeed, label: "Início", end: true },
  { to: "/treinador/alunos", icon: IconPeople, label: "Alunos" },
  { to: "/treinador/treinos", icon: IconDumbbell, label: "Treinos" },
  { to: "/treinador/financeiro", icon: IconWallet, label: "Financeiro" },
  { to: "/treinador/perfil", icon: IconAthlete, label: "Perfil" },
];

// No computador: menu lateral com tudo, para quem gerencia dezenas de alunos em tela grande.
const NAV_COMPUTADOR = [
  { to: "/treinador", icon: IconFeed, label: "Início", end: true },
  { to: "/treinador/alunos", icon: IconPeople, label: "Alunos" },
  { to: "/treinador/treinos", icon: IconDumbbell, label: "Treinos" },
  { to: "/treinador/recados", icon: IconCamera, label: "Recado em vídeo" },
  { to: "/treinador/videos", icon: IconVideo, label: "Correções" },
  { to: "/treinador/financeiro", icon: IconWallet, label: "Financeiro" },
  { to: "/treinador/notificacao", icon: IconMegaphone, label: "Avisar alunos" },
  { to: "/treinador/publicar-relatorio", icon: IconReport, label: "Relatório" },
  { to: "/treinador/cardio", icon: IconHeartbeat, label: "Sala de cardio" },
  { to: "/treinador/perfil", icon: IconAthlete, label: "Perfil" },
];

export default function TreinadorLayout() {
  const { isDemo, profile, logout } = useAuth();
  const navigate = useNavigate();
  const treinador = isDemo ? demoTreinador : profile?.treinador;

  const handleLogout = async () => {
    await logout();
    navigate("/", { replace: true });
  };

  return (
    <div className="min-h-screen bg-bg pt-[env(safe-area-inset-top)] md:flex md:max-w-[1180px] md:mx-auto">
      <aside aria-label="Menu lateral" className="nao-imprimir hidden md:flex flex-col gap-1 w-[220px] flex-shrink-0 sticky top-0 h-screen overflow-y-auto border-r border-line px-3 py-5">
        <div className="px-2 pb-4">
          <Logo size={30} />
        </div>
        {NAV_COMPUTADOR.map(({ to, icon: Icon, label, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) => `flex items-center gap-3 min-h-[44px] px-3 rounded-xl text-[0.875rem] font-bold transition-colors ${isActive ? "bg-greenDim text-greenText" : "text-muted hover:bg-surface2"}`}
          >
            <Icon size={19} />
            {label}
          </NavLink>
        ))}
      </aside>

      <div className="relative flex-1 min-w-0 max-w-[420px] mx-auto md:max-w-none md:mx-0 pb-[calc(6rem+env(safe-area-inset-bottom))] md:pb-10 md:border-0 border-line">
        <TopBar papel="treinador" onSair={handleLogout} />
        {!isDemo && <AvisoAssinatura treinador={treinador} />}
        <div className="md:max-w-[900px]">
          <Outlet context={{ treinador }} />
        </div>
      </div>
      <BottomNav items={NAV_CELULAR} className="md:hidden" />
    </div>
  );
}
