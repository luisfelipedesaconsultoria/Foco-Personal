import React, { useEffect, useRef, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { useTreinoAtribuido, useReiniciarTreino, useTrocarDia, useProximoDia, useSincronizarTreino, useVersaoCurta } from "../../hooks/useData";
import { useToast } from "../../components/Toast";
import { Card, ProgressRing, FeatureGrid, FeatureTile, Spinner, EmptyState, ErrorState, PrimaryButton, OutlineButton, SectionLabel, Sheet } from "../../components/ui";
import HistoricoTreino from "../../components/HistoricoTreino";
import { metodoVisivel, nomeLimpo, unidadeDoExercicio, agruparBlocos } from "../../lib/metodos";
import { youtubeId, miniatura } from "../../lib/youtube";
import { suave } from "../../lib/tema";
import CartaoSemana from "../../components/periodizacao/CartaoSemana";
import { IconDumbbell, IconHeartbeat, IconPlay, IconCheck, IconBolt } from "../../icons";
import BlockedScreen from "./BlockedScreen";
import CardioNoTreino from "../../components/treino/CardioNoTreino";
import { useTreinoAluno } from "../../context/TreinoAluno";

const MARCA = "rgb(var(--c-marca))";

// "Feito hoje", "feito ontem", "feito há 3 dias" (dias do calendário, no fuso do aparelho).
function feitoHa(iso) {
  if (!iso) return "Ainda não feito";
  const dia = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const n = Math.round((dia(new Date()) - dia(new Date(iso))) / 86400000);
  if (n <= 0) return "Feito hoje";
  if (n === 1) return "Feito ontem";
  return `Feito há ${n} dias`;
}

export default function Treino() {
  const { isBlocked } = useOutletContext();
  const navigate = useNavigate();
  const { data: treino, loading, error, reload, refetch } = useTreinoAtribuido();
  const reiniciarTreino = useReiniciarTreino();
  const braceleteAluno = useTreinoAluno(); // o bracelete do aluno: dá para conectar antes do play e as métricas entram no treino
  const trocarDia = useTrocarDia();
  const sincronizar = useSincronizarTreino();
  const versaoCurta = useVersaoCurta();
  const proximoDia = useProximoDia();
  const toast = useToast();
  const [ocupado, setOcupado] = useState(false);
  const [trocarPara, setTrocarPara] = useState(null); // dia que o aluno quer fazer, esperando confirmação
  const avancou = useRef(false);

  // O treino de hoje ficou velho: o de ontem já foi feito (começa o próximo da fila) ou virou a semana da periodização.
  useEffect(() => {
    if (isBlocked || !treino?.programa?.sincronizar || avancou.current) return;
    avancou.current = true;
    sincronizar()
      .then(() => refetch())
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [treino, isBlocked]);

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

  // Toque no treino: começa na hora. Se há um treino pela metade, avisa que o que foi feito fica salvo.
  const irParaDia = async (i, confirmado = false) => {
    if (i === diaAtual) return navigate("/sessao");
    if (!confirmado && seriesFeitas > 0 && !terminou) return setTrocarPara(i);
    setTrocarPara(null);
    setOcupado(true);
    try {
      await trocarDia(i);
      await refetch();
      navigate("/sessao");
    } catch (err) {
      toast(err.message || "Não foi possível abrir este treino. Tente de novo.");
    } finally {
      setOcupado(false);
    }
  };

  const poucoTempo = async () => {
    setOcupado(true);
    try {
      await versaoCurta();
      toast("Treino de hoje na versão curta: os exercícios principais, com menos séries.", "ok");
      await refetch();
    } catch (err) {
      toast(err.message || "Não foi possível encurtar o treino agora.");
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

      <CartaoSemana periodizacao={treino?.programa?.periodizacao} />

      {treino?.programa?.descricao && <div className="mt-5 rounded-2xl bg-surface2 px-4 py-3 text-[0.8125rem] text-muted leading-relaxed">{treino.programa.descricao}</div>}

      {multiDia && (
        <>
          <div className="text-[0.75rem] font-extrabold tracking-wider uppercase text-muted mt-6 mb-2.5">Seus treinos</div>
          <div className="space-y-2">
            {dias.map((d, i) => {
              const sugerido = (treino?.programa?.sugerido ?? diaAtual) === i;
              const emAndamento = i === diaAtual && seriesFeitas > 0 && !terminou;
              const [letra, ...resto] = String(d.nome).split(" · ");
              return (
                <button key={d.id || i} onClick={() => irParaDia(i)} disabled={ocupado} className="w-full text-left disabled:opacity-60">
                  <Card className="!p-3 flex items-center gap-3" style={sugerido ? { borderColor: suave(MARCA, 55) } : undefined}>
                    <div className="w-11 h-11 rounded-2xl flex items-center justify-center font-display font-bold text-[1rem] flex-shrink-0" style={{ background: suave(MARCA, sugerido ? 22 : 10), color: "rgb(var(--c-marca-texto))" }}>
                      {letra.length <= 3 ? letra : i + 1}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-bold text-[0.875rem] leading-snug truncate">{resto.length ? resto.join(" · ") : d.nome}</div>
                      <div className="text-[0.75rem] text-muted mt-0.5">
                        {d.qtd ?? d.exercicios?.length ?? 0} exercícios · {emAndamento ? "em andamento" : feitoHa(d.feitoEm)}
                      </div>
                    </div>
                    {sugerido && <span className="text-[0.625rem] font-extrabold tracking-wider uppercase rounded-full px-2 py-1" style={{ color: "rgb(var(--c-marca-texto))", background: suave(MARCA, 16) }}>Sugerido</span>}
                    <span className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 bg-green">
                      <IconPlay size={14} color="rgb(var(--c-on-marca))" filled />
                    </span>
                  </Card>
                </button>
              );
            })}
          </div>
          <div className="text-[0.75rem] text-muted mt-2 leading-relaxed">Faça na ordem que der: o app sugere o próximo da fila, mas qualquer treino vale em qualquer dia.</div>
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
            <PrimaryButton onClick={() => { if (braceleteAluno?.treino?.aguardando && !braceleteAluno.naAula) braceleteAluno.comecarTreino(); navigate("/sessao"); }} className="!min-h-[58px] !text-[1.0625rem]">
              <IconPlay size={16} color="rgb(var(--c-on-marca))" filled /> {terminou ? "Treinar de novo" : concluidos || seriesFeitas ? "Continuar sessão" : "Começar sessão"}
            </PrimaryButton>
            {!terminou && <CardioNoTreino antes />}
            {treino.treinoHoje.curto ? (
              <div className="mt-2.5 flex items-center justify-between gap-2 text-[0.75rem]">
                <span className="font-extrabold" style={{ color: "rgb(var(--c-marca-texto))" }}>Versão curta de hoje (cerca de 20 min)</span>
                <button onClick={() => executar(() => trocarDia(diaAtual), "Treino completo de volta.")} disabled={ocupado} className="min-h-[44px] px-2 font-bold text-muted underline">Voltar ao completo</button>
              </div>
            ) : !terminou && seriesFeitas === 0 && exercicios.length >= 4 ? (
              <button onClick={poucoTempo} disabled={ocupado} className="mt-2.5 min-h-[44px] w-full rounded-2xl bg-surface2 text-[0.8125rem] font-bold toque disabled:opacity-60">Estou com pouco tempo hoje (versão de 20 min)</button>
            ) : null}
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
                        {ex.series?.length || 0}x{ex.faixa ? ex.faixa[0] === ex.faixa[1] ? ex.faixa[0] : ex.faixa[0] + "–" + ex.faixa[1] : ex.series?.[0]?.reps || "—"}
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

      {trocarPara != null && (
        <Sheet title="Trocar de treino?" onClose={() => setTrocarPara(null)}>
          <div className="text-[0.875rem] leading-relaxed">
            Você já fez {seriesFeitas} {seriesFeitas === 1 ? "série" : "séries"} do treino de hoje. Ao trocar, o que foi feito fica salvo no histórico e este treino é encerrado.
          </div>
          <PrimaryButton onClick={() => irParaDia(trocarPara, true)}>Trocar e começar</PrimaryButton>
          <OutlineButton onClick={() => setTrocarPara(null)}>Continuar o de hoje</OutlineButton>
        </Sheet>
      )}
    </div>
  );
}
