import React from "react";
import { Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import BottomNav from "../../components/BottomNav";
import MenuLateral from "../../components/MenuLateral";
import TopBar from "../../components/TopBar";
import { CampoLayout } from "../../components/Campo";
import AbaCarregando from "../../components/AbaCarregando";
import { useSuporteResumo } from "../../hooks/useData";
import { IconShield, IconPeople, IconWallet, IconBlocks, IconInfo } from "../../icons";

const montarNav = (naoLidos) => [
  { to: "/admin", icon: IconShield, label: "Início", end: true },
  { to: "/admin/treinadores", icon: IconPeople, label: "Treinadores" },
  { to: "/admin/faturamento", icon: IconWallet, label: "Faturamento" },
  { to: "/admin/suporte", icon: IconInfo, label: "Suporte", badge: naoLidos },
  { to: "/admin/mais", icon: IconBlocks, label: "Mais", tambem: ["/admin/biblioteca", "/admin/configuracoes", "/admin/registro", "/admin/tutorial"] },
];

export default function AdminLayout() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const { data: resumo } = useSuporteResumo();
  const menu = montarNav(resumo?.naoLidos || 0);

  const handleLogout = async () => {
    await logout();
    navigate("/", { replace: true });
  };

  return (
    <div className="min-h-screen bg-fundo md:flex md:max-w-[1180px] md:mx-auto" data-densidade="admin">
      <MenuLateral itens={menu} topo={<span className="font-display text-secao">Administração</span>} />
      <div className="relative flex-1 min-w-0 max-w-[420px] mx-auto md:max-w-none md:mx-0 pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:pb-10">
        <CampoLayout topo={<TopBar papel="admin" onSair={handleLogout} />}>
          <div className="md:max-w-[900px]">
            <AbaCarregando area="admin"><Outlet /></AbaCarregando>
          </div>
        </CampoLayout>
      </div>
      <BottomNav items={menu} className="md:hidden" />
    </div>
  );
}
