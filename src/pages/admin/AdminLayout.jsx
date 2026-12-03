import React from "react";
import { Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import BottomNav from "../../components/BottomNav";
import TopBar from "../../components/TopBar";
import { IconShield, IconPeople, IconWallet, IconVideo, IconSettings } from "../../icons";

const NAV_ITEMS = [
  { to: "/admin", icon: IconShield, label: "Início", end: true },
  { to: "/admin/treinadores", icon: IconPeople, label: "Treinadores" },
  { to: "/admin/faturamento", icon: IconWallet, label: "Faturamento" },
  { to: "/admin/biblioteca", icon: IconVideo, label: "Biblioteca" },
  { to: "/admin/configuracoes", icon: IconSettings, label: "Config" },
];

export default function AdminLayout() {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/", { replace: true });
  };

  return (
    <div className="min-h-screen bg-bg pt-[env(safe-area-inset-top)] pb-[calc(6rem+env(safe-area-inset-bottom))] max-w-[420px] mx-auto relative md:border-x md:border-line">
      <TopBar papel="admin" onSair={handleLogout} />
      <Outlet />
      <BottomNav items={NAV_ITEMS} />
    </div>
  );
}
