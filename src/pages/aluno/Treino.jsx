import React, { useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { useTreinoAtribuido, useReiniciarTreino, useTrocarDia, useProximoDia } from "../../hooks/useData";
import { useToast } from "../../components/Toast";
import { Card, ProgressRing, FeatureGrid, FeatureTile, Spinner, EmptyState, ErrorState, PrimaryButton, OutlineButton, Chip, SectionLabel } from "../../components/ui";
import HistoricoTreino from "../../components/HistoricoTreino";
import { metodoVisivel, nomeLimpo, unidadeDoExercicio, agruparBlocos } from "../../lib/metodos";
import { youtubeId, miniatura } from "../../lib/youtube";
import { suave } from "../../lib/tema";
import { IconDumbbell, IconHeartbeat, IconPlay, IconCheck, IconBolt } from "../../icons";
import BlockedScreen from "./BlockedScreen";

const MARCA = "rgb(var(--c-marca))";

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
        <Spinner size={24} color={MARCA} />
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
  const totalSeries = exercicios.reduce((a, e) => a + (e.series?.length || 0), 0);
  const seriesFeitas = exercicios.reduce((a, e) => a + (e.series || []).filter((s) => s.feita).length, 0);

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
        <FeatureTile icon={IconDumbbell} label="Evolução" sublabel="Cargas e recordes" accent="#5FA8FF" onClick={() => navigate("/aluno/avaliacao?aba=treinos")} />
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
          <div className="text-[0.75rem] text-muted mt-2">Toque em outro treino para fazer ele hoje. Trocar de treino encerra a sessão em andamento.</div>
        </>
      )}

      {error && !treino ? (
        <div className="mt-6">
          <ErrorState message={error} onRetry={reload} />
        </div>
      ) : !treino || !exercicios.length ? (
        <div className="mt-6">
          <EmptyState icon={IconDumbbell} title="Nenhum treino atribuído" description="Fale com seu treinador pra receber o plano desta semana." />
        </div>
      ) : (
        <>
          <div className="mt-5 rounded-[26px] border p-5 relative overflow-hidden" style={{ borderColor: suave(MARCA, 45), background: `linear-gradient(150deg, ${suave(MARCA, 18)}, rgb(var(--c-surface)) 62%)`, boxShadow: `0 18px 44px -28px ${MARCA}` }}>
            <div className="flex items-center gap-4">
              <div className="min-w-0 flex-1">
                <div className="text-[0.6875rem] font-extrabold tracking-[0.14em] uppercase" style={{ color: "rgb(var(--c-marca-texto))" }}>{multiDia ? `Treino ${diaAtual + 1} de ${dias.length}` : "Treino de hoje"}</div>
                <div className="font-display font-bold text-[1.375rem] leading-tight mt-1">{treino.treinoHoje.title}</div>
                <div className="text-[0.8125rem] text-muted mt-1.5">
                  {exercicios.length} exercícios · {totalSeries} séries{seriesFeitas > 0 && !terminou ? ` · ${seriesFeitas} feitas` : ""}
                </div>
              </div>
              <ProgressRing pct={pct} size={76} stroke={8}>
                <span className="font-num text-[1.0625rem]">{pct}%</span>
              </ProgressRing>
            </div>
            <PrimaryButton onClick={() => navigate("/sessao")} className="!min-h-[58px] !text-[1.0625rem]">
              <IconPlay size={16} color="rgb(var(--c-on-marca))" filled /> {terminou ? "Treinar de novo" : concluidos || seriesFeitas ? "Continuar sessão" : "Começar sessão"}
            </PrimaryButton>
            <div className="text-[0.75rem] text-muted mt-2.5 leading-relaxed">Na sessão você vê o vídeo de cada exercício, anota carga e repetições, conta como foi e pode gravar a técnica para o treinador corrigir.</div>
          </div>

          <SectionLabel>Exercícios de hoje</SectionLabel>
          <div className="space-y-2">
            {exercicios.map((ex) => {
              // Início de um bloco (bi-set, super-set, circuito...): uma faixa avisa que os próximos vão em sequência.
              const bloco = agruparBlocos(exercicios).find((b) => b.bloco && b.itens[0].id === ex.id);
              const id = youtubeId(ex.videoUrl);
              const un = unidadeDoExercicio(ex.nome);
              const m = metodoVisivel(ex.metodo);
              const feitas = (ex.series || []).filter((s) => s.feita).length;
              return (
                <React.Fragment key={ex.id}>
                {bloco && (
                  <div className="flex items-center gap-2 pt-2 text-[0.6875rem] font-extrabold tracking-wider uppercase" style={{ color: "#FFB020" }}>
                    <IconBolt size={12} /> {metodoVisivel(bloco.metodo)?.nome} · {bloco.itens.length} exercícios em sequência · {bloco.rodadas} {bloco.rodadas === 1 ? "rodada" : "rodadas"}
                  </div>
                )}
                <button onClick={() => navigate(`/sessao?ex=${encodeURIComponent(ex.id)}`)} className="w-full text-left">
                  <Card className="!p-2.5 flex items-center gap-3" style={ex.atual && !ex.concluido ? { borderColor: suave(MARCA, 55) } : undefined}>
                    <div className="relative w-[68px] h-[52px] rounded-xl overflow-hidden bg-surface2 flex-shrink-0 flex items-center justify-center">
                      {id ? <img src={miniatura(id)} alt="" loading="lazy" className="w-full h-full object-cover" /> : <IconDumbbell size={20} color="rgb(var(--c-muted))" />}
                      {ex.concluido && (
                        <span className="absolute inset-0 bg-black/55 flex items-center justify-center">
                          <IconCheck size={18} color="#fff" />
                        </span>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-bold text-[0.8125rem] leading-snug">{nomeLimpo(ex.nome)}</div>
                      <div className="font-num text-[0.75rem] text-muted mt-0.5">
                        {ex.series?.length || 0}x{ex.series?.[0]?.reps || "—"}
                        {un.chave !== "reps" ? ` ${un.curto}` : ""}
                        {ex.series?.[0]?.carga ? ` · ${ex.series[0].carga}kg` : ""}
                        {feitas > 0 && !ex.concluido ? ` · ${feitas} feitas` : ""}
                        {ex.parcial ? " · encerrado antes" : ""}
                      </div>
                      {m && (
                        <div className="inline-flex items-center gap-1 mt-1 text-[0.6875rem] font-extrabold rounded-full px-2 py-0.5" style={{ color: "#FFB020", background: suave("#FFB020", 16) }}>
                          <IconBolt size={10} /> {m.nome}
                        </div>
                      )}
                    </div>
                  </Card>
                </button>
                </React.Fragment>
              );
            })}
          </div>

          {terminou && (
            <div className="mt-4 text-center">
              <div className="text-[0.8125rem] font-bold text-greenText">Treino concluído! 🎉</div>
              {multiDia && (
                <PrimaryButton onClick={() => executar(proximoDia, "Próximo treino pronto. Bom treino!")} disabled={ocupado}>
                  {ocupado ? <Spinner size={16} color="rgb(var(--c-on-marca))" /> : `Próximo: ${String(dias[(diaAtual + 1) % dias.length].nome).split(" · ")[0]}`}
                </PrimaryButton>
              )}
              <OutlineButton onClick={() => executar(reiniciarTreino, "Nova sessão pronta. Bom treino!")} disabled={ocupado}>
                {multiDia ? "Repetir este treino" : "Iniciar nova sessão"}
              </OutlineButton>
            </div>
          )}
          {!terminou && (concluidos > 0 || seriesFeitas > 0) && (
            <button onClick={() => executar(reiniciarTreino, "Nova sessão pronta. Bom treino!")} disabled={ocupado} className="mt-3 min-h-[44px] text-[0.75rem] text-muted underline disabled:opacity-50">
              Recomeçar treino do zero
            </button>
          )}
        </>
      )}

      <SectionLabel>Seus treinos e estatísticas</SectionLabel>
      <HistoricoTreino />
    </div>
  );
}
