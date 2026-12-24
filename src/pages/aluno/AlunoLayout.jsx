import React, { useEffect, useState } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { usePagamentosAluno, useFilaTreino } from "../../hooks/useData";
import { aplicarAssinatura, assinaturaDe } from "../../lib/movimento";
import { demoAluno } from "../../lib/demoData";
import { hojeLocal } from "../../lib/format";
import { EVENTO_PAGAMENTO } from "../../lib/bloqueio";
import BottomNav from "../../components/BottomNav";
import { AcoesRapidasAluno } from "../../components/AcoesRapidas";
import TopBar from "../../components/TopBar";
import { CampoLayout } from "../../components/Campo";
import { Spinner } from "../../components/ui";
import AbaCarregando from "../../components/AbaCarregando";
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

// Última decisão do bloqueio por mensalidade, guardada no aparelho: o Início abre na hora (sem esperar a cobrança chegar) e
// quem está bloqueado já vê a tela de bloqueio desde o primeiro quadro; a resposta do servidor corrige em seguida.
const chaveBloqueio = (id) => `bloqueio:${id}`;
function lerBloqueioGuardado(id) {
  try {
    return window.localStorage.getItem(chaveBloqueio(id)) === "1";
  } catch {
    return false;
  }
}

export default function AlunoLayout() {
  const { isDemo, profile, logout } = useAuth();
  const navigate = useNavigate();
  const [rapidas, setRapidas] = useState(false);
  useEffect(() => precarregar("aluno"), []);
  useFilaTreino(); // o que o aluno marcou sem sinal segue para o servidor assim que a rede volta, em qualquer tela do app
  const { data: dadosPagamento, loading, refetch: recarregarPagamentos } = usePagamentosAluno();
  // O aluno avisou que pagou (tela Pagamentos): o treino é liberado na hora, sem esperar a próxima abertura do app.
  useEffect(() => {
    window.addEventListener(EVENTO_PAGAMENTO, recarregarPagamentos);
    return () => window.removeEventListener(EVENTO_PAGAMENTO, recarregarPagamentos);
  }, [recarregarPagamentos]);
  const pagamentos = dadosPagamento?.pagamentos;
  const treino = useTreinoAluno();

  const aluno = isDemo ? demoAluno : profile?.aluno;
  // O jeito do app se mexer é escolha do personal (padrão dele, com exceção por aluno): o servidor já manda a que vale para este aluno.
  const assinatura = assinaturaDe(aluno?.regras);
  useEffect(() => {
    aplicarAssinatura(assinatura);
    return () => aplicarAssinatura(null);
  }, [assinatura]);
  // Só bloqueia cobrança vencida além da tolerância que o personal escolheu (0 = no dia seguinte), e só se ele usa o bloqueio
  // para este aluno, e nunca quem avisou que pagou e está dentro do prazo provisório. Quem decide é o servidor (campo `bloqueio`);
  // a conta feita aqui só vale enquanto ele não respondeu.
  const hoje = hojeLocal();
  const regra = dadosPagamento?.bloqueio || aluno?.regras?.bloqueio || { ativo: true, toleranciaDias: aluno?.toleranciaAtrasoDias || 0 };
  const tolerancia = regra.toleranciaDias || 0;
  const bloqueadoAgora =
    !isDemo &&
    (typeof dadosPagamento?.bloqueio?.bloqueado === "boolean"
      ? dadosPagamento.bloqueio.bloqueado
      : regra.ativo !== false && (pagamentos || []).some((p) => p.status === "pendente" && somarDias(p.data, tolerancia) < hoje));
  const isBlocked = isDemo ? false : loading && !dadosPagamento ? lerBloqueioGuardado(aluno?.id) : bloqueadoAgora;
  useEffect(() => {
    if (isDemo || !aluno?.id || !dadosPagamento) return;
    try {
      window.localStorage.setItem(chaveBloqueio(aluno.id), bloqueadoAgora ? "1" : "0");
    } catch {
      /* sem armazenamento: só perde a abertura rápida */
    }
  }, [isDemo, aluno?.id, dadosPagamento, bloqueadoAgora]);

  if (!aluno) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spinner size={24} color="rgb(var(--cor-marca))" />
      </div>
    );
  }

  const handleLogout = async () => {
    await logout();
    navigate("/", { replace: true });
  };

  return (
    <div className="min-h-screen bg-fundo pb-[calc(5.5rem+env(safe-area-inset-bottom))] max-w-[420px] md:max-w-[480px] mx-auto relative" data-densidade="aluno">
      <CampoLayout topo={<TopBar papel="aluno" aluno={aluno} onSair={handleLogout} />}>
        <AbaCarregando area="aluno"><Outlet context={{ aluno, isBlocked, abrirAcao: setRapidas }} /></AbaCarregando>
      </CampoLayout>
      <BottomNav items={NAV_ITEMS} largura="max-w-[420px] md:max-w-[480px]" centro={{ rotulo: "Ações rápidas", onClick: () => setRapidas(true), indicador: !!treino?.noAr }} />
      {rapidas && <AcoesRapidasAluno aluno={aluno} inicial={typeof rapidas === "string" ? rapidas : null} onClose={() => setRapidas(false)} />}
      <AulaGlobaisAluno />
    </div>
  );
}
