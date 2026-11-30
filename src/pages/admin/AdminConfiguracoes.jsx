import React from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { Card, OutlineButton, SectionLabel } from "../../components/ui";

export default function AdminConfiguracoes() {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/", { replace: true });
  };

  return (
    <div className="px-[18px] pt-6 pb-4 page-enter">
      <div className="font-display text-[21px] font-bold">Configurações</div>
      <div className="text-[11.5px] text-muted mt-0.5">Padrões da plataforma</div>

      <SectionLabel>Trial padrão</SectionLabel>
      <Card className="!p-3.5">
        <div className="font-bold text-[12.5px]">14 dias</div>
        <div className="text-[11px] text-muted mt-1">Duração do período de teste para novos treinadores cadastrados.</div>
      </Card>

      <SectionLabel>Conta</SectionLabel>
      <OutlineButton onClick={handleLogout}>Sair</OutlineButton>
    </div>
  );
}
