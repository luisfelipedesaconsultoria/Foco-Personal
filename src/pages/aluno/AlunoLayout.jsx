import React, { useEffect, useState } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { usePagamentosAluno } from "../../hooks/useData";
import { demoAluno } from "../../lib/demoData";
import { hojeISO } from "../../lib/format";
import BottomNav from "../../components/BottomNav";
import { AcoesRapidasAluno } from "../../components/AcoesRapidas";
import TopBar from "../../components/TopBar";
import { CampoLayout } from "../../components/Campo";
import { Spinner } from "../../components/ui";
import { AulaGlobaisAluno } from "../../components/aula/AulaGlobais";
import { useTreinoAluno } from "../../context/TreinoAluno";
import { precarregar } from "../../lib/precarga";
import { IconHome, IconDumbbell, IconTrend, IconAthlete } from "../../icons";

// Início · Treino (e cardio) · + · Evolução · Conta (perfil e pagamentos). O botão do meio abre as ações rápidas.
const NAV_ITEMS = [
  { to: "/aluno", icon: IconHome, label: "Início", end: true, tambem: ["/aluno/avisos"] },
  { to: "/aluno/treino", icon: IconDumbbell, label: "Treino", tambem: ["/aluno/cardio"] },
  { to: "/aluno/avaliacao", icon: IconTrend, label: "Evolução" },
  { to: "/aluno/perfil", icon: IconAthlete, label: "Conta", tambem: ["/aluno/pagamentos", "/aluno/tutorial", "/aluno/mensagens"] },
];

// Data (AAAA-MM-DD) somada de N dias, sem depender do fuso do aparelho.
function somarDias(iso, dias) {
  const d = new Date(`${String(iso).slice(0, 10)}T12:00:00`);
  d.setDate(d.getDate() + (dias || 0));
  return d.toISOString().slice(0, 10);
}

export default function AlunoLayout() {
  const { isDemo, profile, logout } = useAuth();
  const navigate = useNavigate();
  const [rapidas, setRapidas] = useState(false);
  useEffect(() => precarregar("aluno"), []);
  const { data: dadosPagamento, loading } = usePagamentosAluno();
  const pagamentos = dadosPagamento?.pagamentos;
  const treino = useTreinoAluno();

  const aluno = isDemo ? demoAluno : profile?.aluno;
  // Só bloqueia cobrança vencida além da tolerância que o personal escolheu (0 = no dia seguinte), e só se ele usa o bloqueio
  // para este aluno. A resposta do servidor manda; sem ela, a conta é feita aqui com as regras do perfil.
  const hoje = hojeISO();
  const regra = dadosPagamento?.bloqueio || aluno?.regras?.bloqueio || { ativo: true, toleranciaDias: aluno?.toleranciaAtrasoDias || 0 };
  const tolerancia = regra.toleranciaDias || 0;
  const isBlocked = !isDemo && regra.ativo !== false && (pagamentos || []).some((p) => p.status === "pendente" && somarDias(p.data, tolerancia) < hoje);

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
    <div className="min-h-screen bg-bg pb-[calc(5.5rem+env(safe-area-inset-bottom))] max-w-[420px] mx-auto relative md:border-x md:border-line">
      <CampoLayout topo={<TopBar papel="aluno" aluno={aluno} onSair={handleLogout} />}>
        {loading ? (
          <div className="min-h-[60vh] flex items-center justify-center">
            <Spinner size={24} color="rgb(var(--c-marca))" />
          </div>
        ) : (
          <Outlet context={{ aluno, isBlocked }} />
        )}
      </CampoLayout>
      <BottomNav items={NAV_ITEMS} centro={{ rotulo: "Ações rápidas", onClick: () => setRapidas(true), indicador: !!treino?.noAr }} />
      {rapidas && <AcoesRapidasAluno aluno={aluno} onClose={() => setRapidas(false)} />}
      <AulaGlobaisAluno />
    </div>
  );
}
