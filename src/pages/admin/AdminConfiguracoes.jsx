import React from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { Card, OutlineButton, SectionLabel } from "../../components/ui";
import RedefinirSenha from "../../components/RedefinirSenha";
import FotoPerfil from "../../components/FotoPerfil";

export default function AdminConfiguracoes() {
  const { logout, profile, firebaseUser } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/", { replace: true });
  };

  return (
    <div className="px-[18px] pt-6 pb-4 page-enter">
      <div className="font-display text-[1.3125rem] font-bold">Configurações</div>
      <div className="text-[0.75rem] text-muted mt-0.5">Padrões da plataforma</div>

      <SectionLabel>Minha foto</SectionLabel>
      <Card>
        <FotoPerfil nome={firebaseUser?.email || "Administração"} fotoUrl={profile?.admin?.fotoUrl} />
      </Card>

      <SectionLabel>Trial padrão</SectionLabel>
      <Card className="!p-3.5">
        <div className="font-bold text-[0.78125rem]">14 dias</div>
        <div className="text-[0.75rem] text-muted mt-1">Duração do período de teste para novos treinadores cadastrados.</div>
      </Card>

      <SectionLabel>Conta</SectionLabel>
      <RedefinirSenha />
      <OutlineButton onClick={handleLogout}>Sair</OutlineButton>
    </div>
  );
}
