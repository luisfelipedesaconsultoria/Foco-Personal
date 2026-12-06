import React, { useEffect, useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { useCaixa, useRevisoesVideo } from "../../hooks/useData";
import { AcoesRapidasTreinador } from "../../components/AcoesRapidas";
import { demoTreinador } from "../../lib/demoData";
import BottomNav from "../../components/BottomNav";
import TopBar from "../../components/TopBar";
import AvisoAssinatura from "../../components/AvisoAssinatura";
import { AulaTreinadorProvider, useAulaTreinador } from "../../context/AulaTreinador";
import { AulaGlobaisTreinador } from "../../components/aula/AulaGlobais";
import { precarregar } from "../../lib/precarga";
import { Logo } from "../../components/ui";
import { IconHome, IconPeople, IconDumbbell, IconWallet, IconCalendar, IconAthlete, IconCamera, IconVideo, IconMegaphone, IconReport, IconHeartbeat, IconBell, IconSettings, IconCheckin, IconPlus } from "../../icons";

// No celular: um menu por assunto, com o botão de ações rápidas (+) no meio.
//   Hoje (com o financeiro fixo) · Alunos (treino, evolução e avaliações de cada um) · + · Comunicar · Agenda
// Perfil e configurações ficam no menu da conta (avatar do topo).
const montarNavCelular = (badgeComunicar) => [
  { to: "/treinador", icon: IconHome, label: "Hoje", end: true, tambem: ["/treinador/financeiro", "/treinador/recibo"] },
  { to: "/treinador/alunos", icon: IconPeople, label: "Alunos", tambem: ["/treinador/treinos", "/treinador/modelos", "/treinador/atendimento"] },
  { to: "/treinador/comunicar", icon: IconMegaphone, label: "Comunicar", badge: badgeComunicar, tambem: ["/treinador/caixa", "/treinador/notificacao", "/treinador/recados", "/treinador/videos", "/treinador/publicar-relatorio", "/treinador/automacoes"] },
  { to: "/treinador/agenda", icon: IconCalendar, label: "Agenda" },
];

// No computador: menu lateral com tudo, para quem gerencia dezenas de alunos em tela grande.
const NAV_COMPUTADOR = [
  { to: "/treinador", icon: IconHome, label: "Hoje", end: true },
  { to: "/treinador/alunos", icon: IconPeople, label: "Alunos" },
  { to: "/treinador/agenda", icon: IconCalendar, label: "Agenda" },
  { to: "/treinador/treinos", icon: IconDumbbell, label: "Treinos" },
  { to: "/treinador/modelos", icon: IconCheckin, label: "Modelos de avaliação" },
  { to: "/treinador/caixa", icon: IconBell, label: "Caixa de entrada" },
  { to: "/treinador/recados", icon: IconCamera, label: "Recado em vídeo" },
  { to: "/treinador/videos", icon: IconVideo, label: "Correções" },
  { to: "/treinador/financeiro", icon: IconWallet, label: "Financeiro" },
  { to: "/treinador/notificacao", icon: IconMegaphone, label: "Avisar alunos" },
  { to: "/treinador/publicar-relatorio", icon: IconReport, label: "Relatório" },
  { to: "/treinador/automacoes", icon: IconSettings, label: "Avisos e automações" },
  { to: "/treinador/cardio", icon: IconHeartbeat, label: "Aula ao vivo" },
  { to: "/treinador/perfil", icon: IconAthlete, label: "Perfil" },
];

export default function TreinadorLayout() {
  const { isDemo, profile } = useAuth();
  const treinador = isDemo ? demoTreinador : profile?.treinador;
  // A aula ao vivo mora acima das telas: continua ligada quando o personal troca de menu.
  return (
    <AulaTreinadorProvider treinador={treinador}>
      <LayoutCorpo treinador={treinador} />
    </AulaTreinadorProvider>
  );
}

function LayoutCorpo({ treinador }) {
  const { isDemo, logout } = useAuth();
  const aula = useAulaTreinador();
  const navigate = useNavigate();
  const [rapidas, setRapidas] = useState(false);
  useEffect(() => precarregar("treinador"), []);
  const { data: caixa } = useCaixa();
  const { data: revisoes } = useRevisoesVideo();
  const badgeComunicar = (caixa?.naoLidos || 0) + (revisoes || []).filter((r) => r.status === "pendente").length;

  const handleLogout = async () => {
    await logout();
    navigate("/", { replace: true });
  };

  return (
    <div className="min-h-screen bg-bg pt-[env(safe-area-inset-top)] md:flex md:max-w-[1180px] md:mx-auto">
      <aside aria-label="Menu lateral" className="nao-imprimir hidden md:flex flex-col gap-1 w-[220px] flex-shrink-0 sticky top-0 h-screen overflow-y-auto border-r border-line px-3 py-5">
        <div className="px-2 pb-3">
          <Logo size={30} />
        </div>
        <button onClick={() => setRapidas(true)} className="btn-3d flex items-center justify-center gap-2 min-h-[44px] mb-2 rounded-xl bg-green text-onGreen font-extrabold text-[0.875rem]">
          <IconPlus size={17} /> Ações rápidas
        </button>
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
      <BottomNav items={montarNavCelular(badgeComunicar)} className="md:hidden" centro={{ rotulo: "Ações rápidas", onClick: () => setRapidas(true), indicador: !!aula?.ativa }} />
      {rapidas && <AcoesRapidasTreinador onClose={() => setRapidas(false)} />}
      <AulaGlobaisTreinador />
    </div>
  );
}
