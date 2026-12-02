import React from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { useTreinoAtribuido } from "../../hooks/useData";
import { Card, ProgressRing, FeatureGrid, FeatureTile, Spinner, EmptyState, ErrorState } from "../../components/ui";
import { IconDumbbell, IconHeartbeat, IconPlay, IconCheck } from "../../icons";
import BlockedScreen from "./BlockedScreen";

export default function Treino() {
  const { aluno, isBlocked } = useOutletContext();
  const navigate = useNavigate();
  const { data: treino, loading, error, reload } = useTreinoAtribuido();

  if (isBlocked) return <BlockedScreen />;

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spinner size={24} color="#31E17A" />
      </div>
    );
  }

  const exercicios = treino?.treinoHoje?.exercicios || [];
  const concluidos = exercicios.filter((e) => e.concluido).length;
  const pct = exercicios.length ? Math.round((concluidos / exercicios.length) * 100) : 0;

  return (
    <div className="px-[18px] pt-6 pb-4 page-enter">
      <div className="font-display text-[21px] font-bold">Treino</div>
      <div className="text-[11.5px] text-muted mt-0.5">{treino?.blocoNome ? `${treino.blocoNome} · Semana ${treino.semanaNumero}/${treino.semanasTotais}` : "Seu plano de hoje"}</div>

      <FeatureGrid>
        <FeatureTile icon={IconHeartbeat} label="Cardio ao vivo" sublabel="Conectar monitor" accent="#FF6B6B" onClick={() => navigate("/aluno/cardio")} />
        <FeatureTile icon={IconDumbbell} label="Avaliações" sublabel="Ver histórico" accent="#5FA8FF" onClick={() => navigate("/aluno/avaliacao")} />
      </FeatureGrid>

      <div className="text-[11px] font-bold tracking-wider uppercase text-muted mt-7 mb-2.5">Treino de hoje</div>

      {error && !treino ? (
        <ErrorState message={error} onRetry={reload} />
      ) : !treino || !exercicios.length ? (
        <EmptyState icon={IconDumbbell} title="Nenhum treino atribuído" description="Fale com seu treinador pra receber o plano desta semana." />
      ) : (
        <Card featured>
          <div className="flex items-center justify-between mb-4">
            <div>
              <div className="text-[10px] font-extrabold uppercase text-muted">Treino de hoje</div>
              <div className="font-display font-bold text-[16px] mt-0.5">{treino.treinoHoje.title}</div>
            </div>
            <ProgressRing pct={pct} size={52} stroke={6}>
              <span className="font-num text-[12px] text-green">{pct}%</span>
            </ProgressRing>
          </div>

          <div className="space-y-2">
            {exercicios.map((ex) => (
              <button
                key={ex.id}
                onClick={() => navigate(`/aluno/treino/exercicio/${ex.id}`)}
                className="w-full flex items-center gap-3 rounded-xl p-3 text-left"
                style={{ background: ex.atual ? "rgba(49,225,122,0.14)" : "#0C0F0C" }}
              >
                {ex.concluido ? (
                  <IconCheck size={17} color="#31E17A" />
                ) : ex.atual ? (
                  <IconPlay size={17} color="#31E17A" filled />
                ) : (
                  <span className="w-[17px] h-[17px] rounded-full border border-line flex-shrink-0" />
                )}
                <div className="flex-1">
                  <div className="font-bold text-[12.5px]">{ex.nome}</div>
                  <div className="font-num text-[10.5px] text-muted mt-0.5">
                    {ex.series?.length || 0}x{ex.series?.[0]?.reps || "—"}{ex.series?.[0]?.carga ? ` · ${ex.series[0].carga}kg` : ""}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
