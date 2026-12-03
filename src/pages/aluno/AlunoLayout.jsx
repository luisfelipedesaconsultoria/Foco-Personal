import React from "react";
import { Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { usePagamentos } from "../../hooks/useData";
import { demoAluno } from "../../lib/demoData";
import { hojeISO } from "../../lib/format";
import BottomNav from "../../components/BottomNav";
import TopBar from "../../components/TopBar";
import { Spinner } from "../../components/ui";
import { IconFeed, IconDumbbell, IconTrend, IconCard, IconAthlete } from "../../icons";

const NAV_ITEMS = [
  { to: "/aluno", icon: IconFeed, label: "Início", end: true },
  { to: "/aluno/treino", icon: IconDumbbell, label: "Treino" },
  { to: "/aluno/avaliacao", icon: IconTrend, label: "Avaliação" },
  { to: "/aluno/pagamentos", icon: IconCard, label: "Pagamentos" },
  { to: "/aluno/perfil", icon: IconAthlete, label: "Perfil" },
];

export default function AlunoLayout() {
  const { isDemo, profile, logout } = useAuth();
  const navigate = useNavigate();
  const { data: pagamentos, loading } = usePagamentos();

  const aluno = isDemo ? demoAluno : profile?.aluno;
  // Só bloqueia cobrança já vencida: pendente com vencimento futuro ainda é "a vencer".
  const hoje = hojeISO();
  const isBlocked = !isDemo && (pagamentos || []).some((p) => p.status === "pendente" && String(p.data).slice(0, 10) < hoje);

  if (!aluno) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spinner size={24} color="rgb(var(--c-marca))" />
      </div>
    );
  }

  const handleLogout = async () => {
    await logout();
    navigate("/", { replace: true });
  };

  return (
    <div className="min-h-screen bg-bg pt-[env(safe-area-inset-top)] pb-[calc(6rem+env(safe-area-inset-bottom))] max-w-[420px] mx-auto relative md:border-x md:border-line">
      <TopBar papel="aluno" onSair={handleLogout} />
      {loading ? (
        <div className="min-h-screen flex items-center justify-center">
          <Spinner size={24} color="rgb(var(--c-marca))" />
        </div>
      ) : (
        <Outlet context={{ aluno, isBlocked }} />
      )}
      <BottomNav items={NAV_ITEMS} />
    </div>
  );
}
