import React from "react";
import { Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import BottomNav from "../../components/BottomNav";
import { IconShield, IconPeople, IconWallet, IconVideo, IconSettings, IconLogout } from "../../icons";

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
    <div className="min-h-screen bg-bg pb-24 max-w-[420px] mx-auto relative">
      <button onClick={handleLogout} className="absolute top-4 right-4 text-muted z-30 p-1">
        <IconLogout size={18} />
      </button>
      <Outlet />
      <BottomNav items={NAV_ITEMS} />
    </div>
  );
}
