import React from "react";
import { Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { demoTreinador } from "../../lib/demoData";
import BottomNav from "../../components/BottomNav";
import TopBar from "../../components/TopBar";
import AvisoAssinatura from "../../components/AvisoAssinatura";
import { IconFeed, IconPeople, IconHeartbeat, IconWallet, IconAthlete } from "../../icons";

const NAV_ITEMS = [
  { to: "/treinador", icon: IconFeed, label: "Início", end: true },
  { to: "/treinador/comunidade", icon: IconPeople, label: "Comunidade" },
  { to: "/treinador/cardio", icon: IconHeartbeat, label: "Cardio" },
  { to: "/treinador/financeiro", icon: IconWallet, label: "Financeiro" },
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
    <div className="min-h-screen bg-bg pt-[env(safe-area-inset-top)] pb-[calc(6rem+env(safe-area-inset-bottom))] max-w-[420px] mx-auto relative md:border-x md:border-line">
      <TopBar papel="treinador" onSair={handleLogout} />
      {!isDemo && <AvisoAssinatura treinador={treinador} />}
      <Outlet context={{ treinador }} />
      <BottomNav items={NAV_ITEMS} />
    </div>
  );
}
