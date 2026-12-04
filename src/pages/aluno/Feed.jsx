import React from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { useNotificacoes, useAvaliacoes } from "../../hooks/useData";
import { Card } from "../../components/ui";
import HojeCard from "../../components/HojeCard";
import RecadoCard from "../../components/RecadoCard";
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
    <button onClick={() => navigate("/aluno/avaliacao?aba=avaliacoes")} className="w-full text-left">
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

// Início do aluno: o treino de hoje e, só se houver, o que o personal mandou. Avisos ficam no sino,
// conquistas em Evolução, check-in, pagamentos e cardio nas ações rápidas e nos menus.
export default function Feed() {
  const { aluno } = useOutletContext();
  return (
    <div className="px-[18px] pt-5 page-enter">
      <div className="font-display text-[1.375rem] font-bold">Olá, {aluno.nome?.split(" ")[0]}</div>
      <HojeCard />
      <div className="mt-3 space-y-3">
        <PedidoAvaliacao />
        <RecadoCard />
      </div>
    </div>
  );
}
