import React, { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { useAtencao } from "../../hooks/useAtencao";
import { AcoesRapidasTreinador } from "../../components/AcoesRapidas";
import { demoTreinador } from "../../lib/demoData";
import BottomNav from "../../components/BottomNav";
import TopBar from "../../components/TopBar";
import AvisoAssinatura from "../../components/AvisoAssinatura";
import { AulaTreinadorProvider, useAulaTreinador } from "../../context/AulaTreinador";
import { AulaGlobaisTreinador } from "../../components/aula/AulaGlobais";
import { precarregar } from "../../lib/precarga";
import { Logo } from "../../components/ui";
import { IconHome, IconPeople, IconSettings, IconAlert, IconPlus } from "../../icons";

// No celular: três superfícies e o botão de ações rápidas (+) no meio.
//   Hoje (agenda e presença) · Atenção (quem precisa de você) · + · Alunos (treino, evolução e pagamento de cada um) · Mais
// Tudo o que não pede o personal todo dia fica em Mais.
const montarNavCelular = (badgeAtencao) => [
  { to: "/treinador", icon: IconHome, label: "Hoje", end: true, tambem: ["/treinador/financeiro", "/treinador/recibo", "/treinador/agenda"] },
  { to: "/treinador/atencao", icon: IconAlert, label: "Atenção", badge: badgeAtencao, tambem: ["/treinador/ajustes", "/treinador/caixa", "/treinador/videos"] },
  { to: "/treinador/alunos", icon: IconPeople, label: "Alunos", tambem: ["/treinador/atendimento"] },
  { to: "/treinador/mais", icon: IconSettings, label: "Mais", tambem: ["/treinador/comunicar", "/treinador/notificacao", "/treinador/recados", "/treinador/publicar-relatorio", "/treinador/automacoes", "/treinador/combinados", "/treinador/pagina", "/treinador/treinos", "/treinador/modelos", "/treinador/cardio", "/treinador/perfil"] },
];

// No computador: o mesmo menu curto na lateral.
const NAV_COMPUTADOR = [
  { to: "/treinador", icon: IconHome, label: "Hoje", end: true, tambem: ["/treinador/financeiro", "/treinador/recibo", "/treinador/agenda"] },
  { to: "/treinador/atencao", icon: IconAlert, label: "Atenção", tambem: ["/treinador/ajustes", "/treinador/caixa", "/treinador/videos"] },
  { to: "/treinador/alunos", icon: IconPeople, label: "Alunos", tambem: ["/treinador/atendimento"] },
  { to: "/treinador/mais", icon: IconSettings, label: "Mais", tambem: ["/treinador/comunicar", "/treinador/notificacao", "/treinador/recados", "/treinador/publicar-relatorio", "/treinador/automacoes", "/treinador/combinados", "/treinador/pagina", "/treinador/treinos", "/treinador/modelos", "/treinador/cardio", "/treinador/perfil"] },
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
  const atencao = useAtencao();
  const { pathname } = useLocation();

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
        {NAV_COMPUTADOR.map(({ to, icon: Icon, label, end, tambem }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) => `flex items-center gap-3 min-h-[44px] px-3 rounded-xl text-[0.875rem] font-bold transition-colors ${isActive || (tambem || []).some((p) => pathname.startsWith(p)) ? "bg-greenDim text-greenText" : "text-muted hover:bg-surface2"}`}
          >
            <Icon size={19} />
            {label}
            {label === "Atenção" && atencao.total > 0 && <span className="ml-auto min-w-[20px] h-5 px-1.5 rounded-full bg-coral text-white text-[0.6875rem] font-extrabold flex items-center justify-center">{atencao.total > 9 ? "9+" : atencao.total}</span>}
          </NavLink>
        ))}
      </aside>

      <div className="relative flex-1 min-w-0 max-w-[420px] mx-auto md:max-w-none md:mx-0 pb-[calc(6rem+env(safe-area-inset-bottom))] md:pb-10 md:border-0 border-line">
        <TopBar papel="treinador" onSair={handleLogout} />
        {!isDemo && <AvisoAssinatura treinador={treinador} />}
        <div className="md:max-w-[900px]">
          <Outlet context={{ treinador, atencao }} />
        </div>
      </div>
      <BottomNav items={montarNavCelular(atencao.total)} className="md:hidden" centro={{ rotulo: "Ações rápidas", onClick: () => setRapidas(true), indicador: !!aula?.ativa }} />
      {rapidas && <AcoesRapidasTreinador onClose={() => setRapidas(false)} />}
      <AulaGlobaisTreinador />
    </div>
  );
}
