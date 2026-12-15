import React from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { useNotificacoes, useAvaliacoes } from "../../hooks/useData";
import { Card } from "../../components/ui";
import VitrinePersonal from "../../components/VitrinePersonal";
import DestaquesPersonal from "../../components/DestaquesPersonal";
import AvisoMensalidade from "../../components/AvisoMensalidade";
import { FaixaAceite } from "../../components/AceiteCombinados";
import RecadoCard from "../../components/RecadoCard";
import ProximosEventos from "../../components/ProximosEventos";
import { HeroiAluno, AneisSemana, SemanaTira } from "../../components/InicioAluno";
import { IconTrend, IconChevronRight } from "../../icons";

const SETE_DIAS = 7 * 24 * 60 * 60 * 1000;

// Avaliação pedida pelo personal e ainda não feita (nenhuma avaliação depois do pedido).
function PedidoAvaliacao() {
  const navigate = useNavigate();
  const { data: avisos } = useNotificacoes();
  const { data: avaliacoes } = useAvaliacoes();
  const pedido = (avisos || []).find((n) => n.tipo === "avaliacao_pedida" && Date.now() - new Date(n.enviadoEm).getTime() < SETE_DIAS);
  if (!pedido) return null;
  const feita = (avaliacoes || []).some((a) => new Date(a.criadoEm).getTime() > new Date(pedido.enviadoEm).getTime());
  if (feita) return null;
  return (
    <button onClick={() => navigate(pedido.destino || "/aluno/avaliacao?aba=avaliacoes")} className="w-full text-left toque">
      <Card className="!p-4 flex items-center gap-3">
        <span className="w-10 h-10 rounded-2xl bg-greenDim text-greenText flex items-center justify-center flex-shrink-0">
          <IconTrend size={18} />
        </span>
        <span className="flex-1 min-w-0">
          <span className="block text-[0.75rem] font-bold text-greenText">Do seu personal</span>
          <span className="block font-bold text-[0.9375rem]">Registre sua avaliação</span>
          <span className="block text-[0.75rem] text-muted truncate">{pedido.corpo}</span>
        </span>
        <IconChevronRight size={16} color="rgb(var(--c-muted))" />
      </Card>
    </button>
  );
}

// Saudação: o nome e o dia. O resumo da semana fica nos anéis e na tira de sete dias logo abaixo.
function Saudacao({ aluno }) {
  const dia = new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });
  return (
    <div className="min-w-0">
      <div className="font-display font-bold text-[1.25rem] leading-tight break-words">Olá, {aluno.nome?.split(" ")[0]}</div>
      <div className="text-[0.8125rem] text-muted mt-0.5 first-letter:uppercase">{dia}</div>
    </div>
  );
}

// Início do aluno: a marca do personal, o herói do dia (atendimento com "Cheguei" ou o treino), os anéis e a semana, e o que ele fixou.
// O personal desliga os anéis em Meu painel. Treino completo mora em Treino, avisos no sino, conquistas em Evolução. Sem destaques configurados, o recado em vídeo mais recente aparece sozinho.
export default function Feed() {
  const { aluno } = useOutletContext();
  const destaques = aluno.vitrine?.destaques;
  const temConfiguracao = Array.isArray(destaques) && destaques.length > 0;
  const semAneis = (aluno.vitrine?.ocultos || []).includes("aneis");
  return (
    <div className="px-[18px] pt-3 page-enter">
      <VitrinePersonal aluno={aluno} />
      <div className="mt-5 space-y-4 escalonar">
        <FaixaAceite aluno={aluno} />
        <Saudacao aluno={aluno} />
        <HeroiAluno aluno={aluno} />
        {!semAneis && <AneisSemana aluno={aluno} />}
        <SemanaTira aluno={aluno} />
        <PedidoAvaliacao />
        <ProximosEventos papel="aluno" />
        <AvisoMensalidade />
        {temConfiguracao ? <DestaquesPersonal destaques={destaques} /> : <RecadoCard />}
      </div>
    </div>
  );
}
