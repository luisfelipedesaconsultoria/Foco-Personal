import React from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { useNotificacoes, useCurtir } from "../../hooks/useData";
import { Card, EmptyState, ErrorState, Spinner, FeatureGrid, FeatureTile, ListaSkeleton } from "../../components/ui";
import { useToast } from "../../components/Toast";
import HojeCard from "../../components/HojeCard";
import RecadoCard from "../../components/RecadoCard";
import { IconCheckin, IconBell, IconFlame, IconDumbbell, IconHeartbeat } from "../../icons";

function timeAgo(iso) {
  const diff = Date.now() - new Date(iso).getTime();
  const h = Math.floor(diff / 3600000);
  if (h < 1) return "agora";
  if (h < 24) return `${h}h`;
  return `${Math.floor(h / 24)}d`;
}

export default function Feed() {
  const { aluno } = useOutletContext();
  const navigate = useNavigate();
  const { data: notificacoes, loading, error, refetch, reload } = useNotificacoes();
  const curtir = useCurtir();
  const toast = useToast();

  const handleCurtir = async (id) => {
    try {
      await curtir(id);
      refetch();
    } catch (err) {
      toast(err.message || "Não foi possível curtir agora.");
    }
  };

  return (
    <div className="px-[18px] pt-6 page-enter">
      <div className="flex items-center justify-between mb-1">
        <div>
          <div className="font-display text-[1.375rem] font-bold">Olá, {aluno.nome?.split(" ")[0]}</div>
          <div className="text-[0.75rem] text-muted mt-0.5 capitalize">{aluno.tipo}</div>
        </div>
      </div>

      <RecadoCard />

      <HojeCard />

      <FeatureGrid cols={3} className="mt-3">
        <FeatureTile icon={IconDumbbell} label="Treino" sublabel="Hoje" accent="rgb(var(--c-marca))" onClick={() => navigate("/aluno/treino")} />
        <FeatureTile icon={IconCheckin} label="Check-in" sublabel="2 min" accent="#5FA8FF" onClick={() => navigate("/aluno/checkin")} />
        <FeatureTile icon={IconHeartbeat} label="Cardio" sublabel="Conectar" accent="#FF6B6B" onClick={() => navigate("/aluno/cardio")} />
      </FeatureGrid>

      <div className="text-[0.75rem] font-bold tracking-wider uppercase text-muted mt-7 mb-2.5">Feed</div>

      {loading ? (
        <ListaSkeleton />
      ) : error && !notificacoes ? (
        <ErrorState message={error} onRetry={reload} />
      ) : !notificacoes?.length ? (
        <EmptyState icon={IconBell} title="Nada por aqui ainda" description="Avisos e conquistas do seu treinador aparecem nesta linha do tempo." />
      ) : (
        <div className="space-y-3 pb-4">
          {notificacoes.map((n) => (
            <Card key={n.id}>
              <div className="flex items-center justify-between">
                <span className="text-[0.75rem] font-extrabold tracking-wide uppercase text-greenText">
                  {n.tipo === "conquista" ? "Conquista" : n.tipo === "checkin" ? "Check-in" : "Aviso"}
                </span>
                <span className="text-[0.75rem] text-muted">{timeAgo(n.enviadoEm)}</span>
              </div>
              <div className="font-display font-bold text-[0.9375rem] mt-1.5">{n.titulo}</div>
              <div className="text-[0.78125rem] text-muted mt-1 leading-relaxed">{n.corpo}</div>
              <button
                onClick={() => handleCurtir(n.id)}
                aria-label={n.curtiPorMim ? "Remover curtida" : "Curtir"}
                aria-pressed={!!n.curtiPorMim}
                className={`flex items-center gap-1.5 mt-3 text-[0.75rem] font-semibold ${n.curtiPorMim ? "text-greenText" : "text-muted"}`}
              >
                <IconFlame size={16} color={n.curtiPorMim ? "rgb(var(--c-marca))" : "currentColor"} />
                {n.curtidas || 0}
              </button>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
