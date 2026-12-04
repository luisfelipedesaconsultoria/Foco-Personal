import React, { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useNotificacoes, useCurtir } from "../../hooks/useData";
import { useAuth } from "../../hooks/useAuth";
import { Card, EmptyState, ErrorState, ListaSkeleton } from "../../components/ui";
import { useToast } from "../../components/Toast";
import { marcarAvisosVistos } from "../../components/TopBar";
import { IconBell, IconFlame, IconChevronLeft } from "../../icons";

function timeAgo(iso) {
  const diff = Date.now() - new Date(iso).getTime();
  const h = Math.floor(diff / 3600000);
  if (h < 1) return "agora";
  if (h < 24) return `${h}h`;
  return `${Math.floor(h / 24)}d`;
}

const ROTULO = { conquista: "Conquista", checkin: "Check-in", avaliacao_pedida: "Avaliação", cobranca: "Pagamento", aviso: "Aviso" };

// Histórico de avisos do personal (antes ficava no Início, empurrando o treino para baixo).
export default function Avisos() {
  const navigate = useNavigate();
  const { firebaseUser } = useAuth();
  const { data: notificacoes, loading, error, refetch, reload } = useNotificacoes();
  const curtir = useCurtir();
  const toast = useToast();

  useEffect(() => {
    marcarAvisosVistos(firebaseUser?.uid);
  }, [firebaseUser]);

  const handleCurtir = async (id) => {
    try {
      await curtir(id);
      refetch();
    } catch (err) {
      toast(err.message || "Não foi possível curtir agora.");
    }
  };

  return (
    <div className="px-[18px] pt-4 pb-4 page-enter">
      <button onClick={() => navigate(-1)} className="inline-flex items-center gap-1 min-h-[44px] text-[0.8125rem] font-bold text-muted -ml-1">
        <IconChevronLeft size={14} /> Voltar
      </button>
      <div className="font-display text-[1.3125rem] font-bold mb-3">Avisos do seu personal</div>
      {loading ? (
        <ListaSkeleton />
      ) : error && !notificacoes ? (
        <ErrorState message={error} onRetry={reload} />
      ) : !notificacoes?.length ? (
        <EmptyState icon={IconBell} title="Nenhum aviso por enquanto" description="Quando seu personal mandar um aviso, uma cobrança ou pedir uma avaliação, aparece aqui." />
      ) : (
        <div className="space-y-3">
          {notificacoes.map((n) => (
            <Card key={n.id}>
              <div className="flex items-center justify-between">
                <span className="text-[0.75rem] font-extrabold tracking-wide uppercase text-greenText">{ROTULO[n.tipo] || "Aviso"}</span>
                <span className="text-[0.75rem] text-muted">{timeAgo(n.enviadoEm)}</span>
              </div>
              <div className="font-display font-bold text-[0.9375rem] mt-1.5">{n.titulo}</div>
              <div className="text-[0.78125rem] text-muted mt-1 leading-relaxed">{n.corpo}</div>
              {n.tipo === "avaliacao_pedida" && (
                <button onClick={() => navigate("/aluno/avaliacao?aba=avaliacoes")} className="mt-3 min-h-[44px] px-4 rounded-full bg-green text-onGreen font-extrabold text-[0.8125rem]">
                  Fazer agora
                </button>
              )}
              {n.tipo === "conquista" && (
                <button onClick={() => handleCurtir(n.id)} aria-label={n.curtiPorMim ? "Remover curtida" : "Curtir"} aria-pressed={!!n.curtiPorMim} className={`flex items-center gap-1.5 mt-3 text-[0.75rem] font-semibold ${n.curtiPorMim ? "text-greenText" : "text-muted"}`}>
                  <IconFlame size={16} color={n.curtiPorMim ? "rgb(var(--c-marca))" : "currentColor"} />
                  {n.curtidas || 0}
                </button>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
