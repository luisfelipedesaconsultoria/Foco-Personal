import React, { useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { useTreinoAtribuido, useReiniciarTreino, useTrocarDia, useProximoDia } from "../../hooks/useData";
import { useToast } from "../../components/Toast";
import { Card, ProgressRing, FeatureGrid, FeatureTile, Spinner, EmptyState, ErrorState, PrimaryButton, OutlineButton, Chip } from "../../components/ui";
import { IconDumbbell, IconHeartbeat, IconPlay, IconCheck } from "../../icons";
import BlockedScreen from "./BlockedScreen";

export default function Treino() {
  const { isBlocked } = useOutletContext();
  const navigate = useNavigate();
  const { data: treino, loading, error, reload, refetch } = useTreinoAtribuido();
  const reiniciarTreino = useReiniciarTreino();
  const trocarDia = useTrocarDia();
  const proximoDia = useProximoDia();
  const toast = useToast();
  const [ocupado, setOcupado] = useState(false);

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
  const dias = treino?.programa?.dias || [];
  const multiDia = dias.length > 1;
  const diaAtual = treino?.programa?.diaAtual ?? 0;

  const executar = async (acao, mensagem) => {
    setOcupado(true);
    try {
      await acao();
      if (mensagem) toast(mensagem, "ok");
      await refetch();
    } catch (err) {
      toast(err.message || "Não foi possível concluir. Tente de novo.");
    } finally {
      setOcupado(false);
    }
  };

  const subtitulo = treino?.blocoNome ? `${treino.blocoNome}${treino.semanasTotais ? ` · Semana ${treino.semanaNumero}/${treino.semanasTotais}` : ""}` : "Seu plano de hoje";

  return (
    <div className="px-[18px] pt-6 pb-4 page-enter">
      <div className="font-display text-[1.3125rem] font-bold">Treino</div>
      <div className="text-[0.8125rem] text-muted mt-0.5">{subtitulo}</div>

      <FeatureGrid>
        <FeatureTile icon={IconHeartbeat} label="Cardio ao vivo" sublabel="Treino e aulas ao vivo" accent="#FF6B6B" onClick={() => navigate("/aluno/cardio")} />
        <FeatureTile icon={IconDumbbell} label="Avaliações" sublabel="Ver histórico" accent="#5FA8FF" onClick={() => navigate("/aluno/avaliacao")} />
      </FeatureGrid>

      {treino?.programa?.descricao && <div className="mt-5 rounded-2xl bg-surface2 px-4 py-3 text-[0.8125rem] text-muted leading-relaxed">{treino.programa.descricao}</div>}

      {multiDia && (
        <>
          <div className="text-[0.75rem] font-extrabold tracking-wider uppercase text-muted mt-6 mb-2.5">Seu programa</div>
          <div className="fileira">
            {dias.map((d, i) => (
              <Chip key={d.id || i} ativo={i === diaAtual} disabled={ocupado} onClick={() => i !== diaAtual && executar(() => trocarDia(i), null)}>
                {String(d.nome).split(" · ")[0]}
              </Chip>
            ))}
          </div>
          <div className="text-[0.75rem] text-muted mt-2">Toque em outro treino para fazer ele hoje. Trocar de treino recomeça o dia.</div>
        </>
      )}

      <div className="text-[0.75rem] font-extrabold tracking-wider uppercase text-muted mt-7 mb-2.5">{multiDia ? "Treino de hoje" : "Seu treino"}</div>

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
            <div className="min-w-0">
              <div className="text-[0.75rem] font-extrabold uppercase text-muted">{multiDia ? `Treino ${diaAtual + 1} de ${dias.length}` : "Treino de hoje"}</div>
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
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-[0.8125rem]">{ex.nome}</div>
                  <div className="font-num text-[0.75rem] text-muted mt-0.5">
                    {ex.series?.length || 0}x{ex.series?.[0]?.reps || "—"}{ex.series?.[0]?.carga ? ` · ${ex.series[0].carga}kg` : ""}
                  </div>
                </div>
                {ex.videoUrl && <span className="text-[0.75rem] font-bold text-greenText flex-shrink-0">Vídeo</span>}
              </button>
            ))}
          </div>

          {terminou && (
            <div className="mt-4 text-center">
              <div className="text-[0.8125rem] font-bold text-greenText">Treino concluído! 🎉</div>
              {multiDia && (
                <PrimaryButton onClick={() => executar(proximoDia, "Próximo treino pronto. Bom treino!")} disabled={ocupado}>
                  {ocupado ? <Spinner size={16} color="rgb(var(--c-on-marca))" /> : `Próximo: ${String(dias[(diaAtual + 1) % dias.length].nome).split(" · ")[0]}`}
                </PrimaryButton>
              )}
              {multiDia ? (
                <OutlineButton onClick={() => executar(reiniciarTreino, "Nova sessão pronta. Bom treino!")} disabled={ocupado}>
                  Repetir este treino
                </OutlineButton>
              ) : (
                <PrimaryButton onClick={() => executar(reiniciarTreino, "Nova sessão pronta. Bom treino!")} disabled={ocupado}>
                  {ocupado ? <Spinner size={16} color="rgb(var(--c-on-marca))" /> : "Iniciar nova sessão"}
                </PrimaryButton>
              )}
            </div>
          )}
          {!terminou && concluidos > 0 && (
            <button onClick={() => executar(reiniciarTreino, "Nova sessão pronta. Bom treino!")} disabled={ocupado} className="mt-3 min-h-[44px] text-[0.75rem] text-muted underline disabled:opacity-50">
              Recomeçar treino do zero
            </button>
          )}
        </Card>
      )}
    </div>
  );
}
