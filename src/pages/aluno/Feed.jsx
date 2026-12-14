import React from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { useNotificacoes, useAvaliacoes, useResumo } from "../../hooks/useData";
import { Card } from "../../components/ui";
import VitrinePersonal from "../../components/VitrinePersonal";
import DestaquesPersonal from "../../components/DestaquesPersonal";
import AvisoMensalidade from "../../components/AvisoMensalidade";
import { FaixaAceite } from "../../components/AceiteCombinados";
import RecadoCard from "../../components/RecadoCard";
import ProximosEventos from "../../components/ProximosEventos";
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

// Semana em pontos: um por treino da meta, preenchidos conforme o aluno treina.
function Semana({ aluno }) {
  const { data: resumo } = useResumo();
  const meta = Math.min(7, Math.max(1, aluno.metaSemanal || 3));
  const feitos = Math.min(meta, resumo?.semana?.diasTreinados || 0);
  const texto = feitos >= meta ? "Meta da semana batida" : `${feitos} de ${meta} treinos esta semana`;
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0">
        <div className="font-display font-bold text-[1.25rem] leading-tight break-words">Olá, {aluno.nome?.split(" ")[0]}</div>
        <div className="text-[0.8125rem] text-muted mt-0.5">{texto}</div>
      </div>
      <div className="flex gap-1.5 flex-shrink-0" role="img" aria-label={texto}>
        {Array.from({ length: meta }).map((_, i) => (
          <span key={i} className={`h-2 rounded-full transition-all ${i < feitos ? "bg-green w-6" : "bg-surface2 w-4"}`} />
        ))}
      </div>
    </div>
  );
}

// Início do aluno: a marca do personal, a semana e o que ele fixou. O treino de hoje mora em Treino,
// avisos no sino, conquistas em Evolução. Sem destaques configurados, o recado em vídeo mais recente aparece sozinho.
export default function Feed() {
  const { aluno } = useOutletContext();
  const destaques = aluno.vitrine?.destaques;
  const temConfiguracao = Array.isArray(destaques) && destaques.length > 0;
  return (
    <div className="px-[18px] pt-3 page-enter">
      <VitrinePersonal aluno={aluno} />
      <div className="mt-5 space-y-4 escalonar">
        <FaixaAceite aluno={aluno} />
        <Semana aluno={aluno} />
        <PedidoAvaliacao />
        <ProximosEventos papel="aluno" />
        <AvisoMensalidade />
        {temConfiguracao ? <DestaquesPersonal destaques={destaques} /> : <RecadoCard />}
      </div>
    </div>
  );
}
