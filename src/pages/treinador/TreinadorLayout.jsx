import React, { useEffect, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { useAtencao } from "../../hooks/useAtencao";
import { AcoesRapidasTreinador } from "../../components/AcoesRapidas";
import { demoTreinador } from "../../lib/demoData";
import { aplicarAssinatura, assinaturaDe } from "../../lib/movimento";
import BottomNav from "../../components/BottomNav";
import MenuLateral from "../../components/MenuLateral";
import TopBar from "../../components/TopBar";
import { CampoLayout } from "../../components/Campo";
import AbaCarregando from "../../components/AbaCarregando";
import AvisoAssinatura from "../../components/AvisoAssinatura";
import AvisoEmail from "../../components/AvisoEmail";
import { AulaTreinadorProvider, useAulaTreinador } from "../../context/AulaTreinador";
import { AulaGlobaisTreinador } from "../../components/aula/AulaGlobais";
import { precarregar } from "../../lib/precarga";
import { MENU_TREINADOR } from "../../lib/navegacao";
import { MarcaPersonal } from "../../components/ui";
import { CHAVE_ONDE_ESTAVA } from "../../components/Suporte";
import { identidadeDoPerfil } from "../../lib/identidade";
import { IconHome, IconPeople, IconGrid, IconAlert, IconCalendar } from "../../icons";

// O mesmo menu no celular (embaixo, com o + no meio) e no computador (na lateral): Hoje · Atenção · Agenda · Alunos · Mais (D1).
// O selo de assuntos mora em Atenção. Treinos e Avaliações são abas de Alunos; a aula ao vivo marca Agenda e acende o +.
const ICONE_DO_MENU = { hoje: IconHome, atencao: IconAlert, agenda: IconCalendar, alunos: IconPeople, mais: IconGrid };
const montarMenu = (assuntos) => MENU_TREINADOR.map((m) => ({ to: m.to, icon: ICONE_DO_MENU[m.chave], label: m.rotulo, end: m.end, tambem: m.tambem, badge: m.chave === "atencao" ? assuntos : 0 }));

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
  const menu = montarMenu(atencao.total);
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
    <div className="min-h-screen bg-fundo md:flex md:max-w-[1180px] md:mx-auto" data-densidade="treinador">
      <MenuLateral itens={menu} topo={<MarcaPersonal identidade={identidadeDoPerfil(null, { treinador })} size={30} />} acao={{ rotulo: "Ações rápidas", onClick: () => setRapidas(true) }} />

      <div className="relative flex-1 min-w-0 max-w-[420px] mx-auto md:max-w-none md:mx-0 pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:pb-10 md:border-0 border-linha">
        <CampoLayout topo={<TopBar papel="treinador" treinador={treinador} onSair={handleLogout} />}>
          {!isDemo && <AvisoAssinatura treinador={treinador} />}
          <AvisoEmail />
          <div className="md:max-w-[900px]">
            <AbaCarregando area="treinador"><Outlet context={{ treinador, atencao }} /></AbaCarregando>
          </div>
        </CampoLayout>
      </div>
      <BottomNav items={menu} className="md:hidden" centro={{ rotulo: "Ações rápidas", onClick: () => setRapidas(true), indicador: !!aula?.ativa }} />
      {rapidas && <AcoesRapidasTreinador regras={treinador?.regras} onClose={() => setRapidas(false)} />}
      <AulaGlobaisTreinador />
    </div>
  );
}
