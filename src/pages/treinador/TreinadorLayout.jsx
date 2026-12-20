import React, { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { useAtencao } from "../../hooks/useAtencao";
import { AcoesRapidasTreinador } from "../../components/AcoesRapidas";
import { demoTreinador } from "../../lib/demoData";
import { aplicarAssinatura, assinaturaDe } from "../../lib/movimento";
import BottomNav from "../../components/BottomNav";
import TopBar from "../../components/TopBar";
import { CampoLayout } from "../../components/Campo";
import AbaCarregando from "../../components/AbaCarregando";
import AvisoAssinatura from "../../components/AvisoAssinatura";
import { AulaTreinadorProvider, useAulaTreinador } from "../../context/AulaTreinador";
import { AulaGlobaisTreinador } from "../../components/aula/AulaGlobais";
import { precarregar } from "../../lib/precarga";
import { MarcaPersonal } from "../../components/ui";
import { CHAVE_ONDE_ESTAVA } from "../../components/Suporte";
import { identidadeDoPerfil } from "../../lib/identidade";
import { IconHome, IconPeople, IconGrid, IconAlert, IconPlus, IconCalendar } from "../../icons";

// No celular: quatro superfícies e o botão de ações rápidas (+) no meio.
//   Hoje (o dia e quem precisa de você: o selo mostra os assuntos de Atenção) · Agenda · + · Alunos (situação de cada um) · Mais
// Tudo o que não pede o personal todo dia fica em Mais. Treinos e Avaliações são abas de Alunos; a aula ao vivo marca Hoje.
const TAMBEM_MAIS = ["/treinador/suporte", "/treinador/retencao", "/treinador/tutorial", "/treinador/comunicar", "/treinador/notificacao", "/treinador/recados", "/treinador/publicar-relatorio", "/treinador/automacoes", "/treinador/combinados", "/treinador/pagina", "/treinador/perfil", "/treinador/financeiro", "/treinador/recibo"];
const montarNavCelular = (badgeAtencao) => [
  { to: "/treinador", icon: IconHome, label: "Hoje", end: true, badge: badgeAtencao, tambem: ["/treinador/atencao", "/treinador/ajustes", "/treinador/caixa", "/treinador/videos", "/treinador/cardio"] },
  { to: "/treinador/agenda", icon: IconCalendar, label: "Agenda" },
  { to: "/treinador/alunos", icon: IconPeople, label: "Alunos", tambem: ["/treinador/atendimento", "/treinador/treinos", "/treinador/modelos"] },
  { to: "/treinador/mais", icon: IconGrid, label: "Mais", tambem: TAMBEM_MAIS },
];

// No computador: o mesmo menu curto na lateral.
const NAV_COMPUTADOR = [
  { to: "/treinador", icon: IconHome, label: "Hoje", end: true, tambem: ["/treinador/recibo"] },
  { to: "/treinador/atencao", icon: IconAlert, label: "Atenção", tambem: ["/treinador/ajustes", "/treinador/caixa", "/treinador/videos"] },
  { to: "/treinador/agenda", icon: IconCalendar, label: "Agenda" },
  { to: "/treinador/alunos", icon: IconPeople, label: "Alunos", tambem: ["/treinador/atendimento", "/treinador/treinos", "/treinador/modelos"] },
  { to: "/treinador/mais", icon: IconGrid, label: "Mais", tambem: TAMBEM_MAIS },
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
  // O personal sente no próprio app a assinatura que escolheu para os alunos dele (Regras e combinados).
  const assinatura = assinaturaDe(treinador?.regras);
  useEffect(() => {
    aplicarAssinatura(assinatura);
    return () => aplicarAssinatura(null);
  }, [assinatura]);
  const aula = useAulaTreinador();
  const navigate = useNavigate();
  const [rapidas, setRapidas] = useState(false);
  useEffect(() => precarregar("treinador"), []);
  const atencao = useAtencao();
  const { pathname } = useLocation();
  // Guarda a última tela de trabalho: se o personal abrir um chamado de suporte, a administração vê onde ele estava.
  useEffect(() => {
    if (!pathname.startsWith("/treinador/suporte")) window.sessionStorage.setItem(CHAVE_ONDE_ESTAVA, pathname);
  }, [pathname]);

  const handleLogout = async () => {
    await logout();
    navigate("/", { replace: true });
  };

  return (
    <div className="min-h-screen bg-bg md:flex md:max-w-[1180px] md:mx-auto">
      <aside aria-label="Menu lateral" className="nao-imprimir hidden md:flex flex-col gap-1 w-[220px] flex-shrink-0 sticky top-0 h-screen overflow-y-auto border-r border-line px-3 py-5">
        <div className="px-2 pb-3">
          <MarcaPersonal identidade={identidadeDoPerfil(null, { treinador })} size={30} />
        </div>
        <button onClick={() => setRapidas(true)} className="btn-3d flex items-center justify-center gap-2 min-h-[44px] mb-2 rounded-[12px] bg-green text-onGreen font-extrabold text-[0.875rem]">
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
            {label === "Atenção" && atencao.total > 0 && <span className="ml-auto min-w-[20px] h-5 px-1.5 rounded-[12px] bg-coral text-bg text-[0.6875rem] font-extrabold flex items-center justify-center">{atencao.total > 9 ? "9+" : atencao.total}</span>}
          </NavLink>
        ))}
      </aside>

      <div className="relative flex-1 min-w-0 max-w-[420px] mx-auto md:max-w-none md:mx-0 pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:pb-10 md:border-0 border-line">
        <CampoLayout topo={<TopBar papel="treinador" treinador={treinador} onSair={handleLogout} />}>
          {!isDemo && <AvisoAssinatura treinador={treinador} />}
          <div className="md:max-w-[900px]">
            <AbaCarregando><Outlet context={{ treinador, atencao }} /></AbaCarregando>
          </div>
        </CampoLayout>
      </div>
      <BottomNav items={montarNavCelular(atencao.total)} className="md:hidden" centro={{ rotulo: "Ações rápidas", onClick: () => setRapidas(true), indicador: !!aula?.ativa }} />
      {rapidas && <AcoesRapidasTreinador onClose={() => setRapidas(false)} />}
      <AulaGlobaisTreinador />
    </div>
  );
}
