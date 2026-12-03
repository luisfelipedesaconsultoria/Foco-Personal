import React, { useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { useTreinoAtribuido, useReiniciarTreino } from "../../hooks/useData";
import { useToast } from "../../components/Toast";
import { Card, ProgressRing, FeatureGrid, FeatureTile, Spinner, EmptyState, ErrorState, PrimaryButton } from "../../components/ui";
import { IconDumbbell, IconHeartbeat, IconPlay, IconCheck } from "../../icons";
import BlockedScreen from "./BlockedScreen";

export default function Treino() {
  const { aluno, isBlocked } = useOutletContext();
  const navigate = useNavigate();
  const { data: treino, loading, error, reload, refetch } = useTreinoAtribuido();
  const reiniciarTreino = useReiniciarTreino();
  const toast = useToast();
  const [reiniciando, setReiniciando] = useState(false);

  if (isBlocked) return <BlockedScreen />;

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spinner size={24} color="rgb(var(--c-marca))" />
      </div>
    );
  }

  const exercicios = treino?.treinoHoje?.exercicios || [];
  const concluidos = exercicios.filter((e) => e.concluido).length;
  const pct = exercicios.length ? Math.round((concluidos / exercicios.length) * 100) : 0;
  const terminou = exercicios.length > 0 && concluidos === exercicios.length;

  const handleReiniciar = async () => {
    setReiniciando(true);
    try {
      await reiniciarTreino();
      toast("Nova sessão pronta. Bom treino!", "ok");
      refetch();
    } catch (err) {
      toast(err.message || "Não foi possível reiniciar o treino.");
    } finally {
      setReiniciando(false);
    }
  };

  return (
    <div className="px-[18px] pt-6 pb-4 page-enter">
      <div className="font-display text-[1.3125rem] font-bold">Treino</div>
      <div className="text-[0.75rem] text-muted mt-0.5">{treino?.blocoNome ? `${treino.blocoNome} · Semana ${treino.semanaNumero}/${treino.semanasTotais}` : "Seu plano de hoje"}</div>

      <FeatureGrid>
        <FeatureTile icon={IconHeartbeat} label="Cardio ao vivo" sublabel="Conectar monitor" accent="#FF6B6B" onClick={() => navigate("/aluno/cardio")} />
        <FeatureTile icon={IconDumbbell} label="Avaliações" sublabel="Ver histórico" accent="#5FA8FF" onClick={() => navigate("/aluno/avaliacao")} />
      </FeatureGrid>

      <div className="text-[0.75rem] font-bold tracking-wider uppercase text-muted mt-7 mb-2.5">Treino de hoje</div>

      {error && !treino ? (
        <ErrorState message={error} onRetry={reload} />
      ) : !treino || !exercicios.length ? (
        <EmptyState icon={IconDumbbell} title="Nenhum treino atribuído" description="Fale com seu treinador pra receber o plano desta semana." />
      ) : (
        <Card featured>
          <PrimaryButton onClick={() => navigate("/sessao")} className="!mt-0 mb-4">
            {terminou ? "Treinar de novo" : concluidos ? "Continuar sessão" : "Começar sessão"}
          </PrimaryButton>
          <div className="flex items-center justify-between mb-4">
            <div>
              <div className="text-[0.75rem] font-extrabold uppercase text-muted">Treino de hoje</div>
              <div className="font-display font-bold text-[1rem] mt-0.5">{treino.treinoHoje.title}</div>
            </div>
            <ProgressRing pct={pct} size={52} stroke={6}>
              <span className="font-num text-[0.75rem] text-greenText">{pct}%</span>
            </ProgressRing>
          </div>

          <div className="space-y-2">
            {exercicios.map((ex) => (
              <button
                key={ex.id}
                onClick={() => navigate(`/aluno/treino/exercicio/${ex.id}`)}
                className="w-full flex items-center gap-3 rounded-xl p-3 text-left"
                style={{ background: ex.atual ? "rgb(var(--c-marca) / 0.14)" : "rgb(var(--c-surface))" }}
              >
                {ex.concluido ? (
                  <IconCheck size={17} color="rgb(var(--c-marca))" />
                ) : ex.atual ? (
                  <IconPlay size={17} color="rgb(var(--c-marca))" filled />
                ) : (
                  <span className="w-[17px] h-[17px] rounded-full border border-line flex-shrink-0" />
                )}
                <div className="flex-1">
                  <div className="font-bold text-[0.78125rem]">{ex.nome}</div>
                  <div className="font-num text-[0.75rem] text-muted mt-0.5">
                    {ex.series?.length || 0}x{ex.series?.[0]?.reps || "—"}{ex.series?.[0]?.carga ? ` · ${ex.series[0].carga}kg` : ""}
                  </div>
                </div>
              </button>
            ))}
          </div>

          {terminou && (
            <div className="mt-4 text-center">
              <div className="text-[0.78125rem] font-bold text-greenText">Treino concluído! 🎉</div>
              <PrimaryButton onClick={handleReiniciar} disabled={reiniciando}>
                {reiniciando ? <Spinner size={16} color="rgb(var(--c-on-marca))" /> : "Iniciar nova sessão"}
              </PrimaryButton>
            </div>
          )}
          {!terminou && concluidos > 0 && (
            <button onClick={handleReiniciar} disabled={reiniciando} className="mt-3 text-[0.75rem] text-muted underline disabled:opacity-50">
              Recomeçar treino do zero
            </button>
          )}
        </Card>
      )}
    </div>
  );
}
