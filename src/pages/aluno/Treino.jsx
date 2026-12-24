import React, { useEffect, useRef, useState } from "react";
import { Titulo, NoCampo } from "../../components/Campo";
import { Blocos } from "../../components/Medidores";
import { useNavigate, useOutletContext, useSearchParams } from "react-router-dom";
import { useCorrida, useTreinoAtribuido, useReiniciarTreino, useTrocarDia, useProximoDia, useSincronizarTreino, useVersaoCurta } from "../../hooks/useData";
import { useToast } from "../../components/Toast";
import { Spinner, EmptyState, ErrorState, PrimaryButton, OutlineButton, Sheet, ListaLinhas, LinhaLink, TextoDestacado, BotaoPequeno } from "../../components/ui";
import { metodoVisivel, nomeLimpo, unidadeDoExercicio, agruparBlocos } from "../../lib/metodos";
import CartaoSemana from "../../components/periodizacao/CartaoSemana";
import { IconDumbbell, IconTrend, IconPlay, IconCheck, IconBolt, IconHeartbeat } from "../../icons";
import BlockedScreen from "./BlockedScreen";
import CardioNoTreino from "../../components/treino/CardioNoTreino";
import ZonasDeCorrida from "../../components/ZonasDeCorrida";
import { useTreinoAluno } from "../../context/TreinoAluno";

const MARCA = "rgb(var(--cor-marca))";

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
  const { isBlocked, aluno } = useOutletContext();
  const navigate = useNavigate();
  const { data: treino, loading, error, reload, refetch } = useTreinoAtribuido();
  const reiniciarTreino = useReiniciarTreino();
  const braceleteAluno = useTreinoAluno(); // o bracelete do aluno: dá para conectar antes do play e as métricas entram no treino
  const trocarDia = useTrocarDia();
  const sincronizar = useSincronizarTreino();
  const versaoCurta = useVersaoCurta();
  const proximoDia = useProximoDia();
  const { data: corrida } = useCorrida();
  const toast = useToast();
  const [ocupado, setOcupado] = useState(false);
  const [trocarPara, setTrocarPara] = useState(null); // dia que o aluno quer fazer, esperando confirmação
  const [opcoes, setOpcoes] = useState(false); // folha "Mais opções": o que é raro fica atrás de um toque
  const avancou = useRef(false);
  const [params, setParams] = useSearchParams();
  const comecou = useRef(false);

  // "Começar treino" do botão +: abre a sessão direto, igual ao botão principal desta tela. Sem treino para fazer, só fica aqui.
  useEffect(() => {
    if (params.get("comecar") !== "1" || comecou.current || loading || isBlocked) return;
    comecou.current = true;
    if (treino?.treinoHoje?.exercicios?.length) {
      if (braceleteAluno?.treino?.aguardando && !braceleteAluno.naAula) braceleteAluno.comecarTreino();
      navigate("/sessao", { replace: true });
    } else {
      setParams({}, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params, loading, isBlocked, treino]);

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

  // O que não é o caminho principal (versão curta, recomeçar, repetir) fica numa folha só, em vez de links soltos na tela.
  const emAndamento = !terminou && (concluidos > 0 || seriesFeitas > 0);
  const ofereceCurto = !terminou && seriesFeitas === 0 && exercicios.length >= 4 && !treino?.treinoHoje?.curto;
  const temOpcoes = ofereceCurto || emAndamento || terminou;
  const escolher = (acao, mensagem) => {
    setOpcoes(false);
    executar(acao, mensagem);
  };

  const subtitulo = treino?.blocoNome ? `${treino.blocoNome}${treino.semanasTotais && treino.semanaNumero ? ` · Semana ${treino.semanaNumero}/${treino.semanasTotais}` : ""}` : "Seu plano de hoje";
  const temTreino = !(error && !treino) && !!treino && exercicios.length > 0;
  const grupos = agruparBlocos(exercicios);
  const emBloco = new Set(grupos.filter((g) => g.bloco && g.itens.length > 1).flatMap((g) => g.itens.map((x) => x.id)));
  const minutos = Math.max(10, Math.round((totalSeries * 2.5) / 5) * 5);

  return (
    <div className="px-[18px] pt-5 pb-4 page-enter">
      <Titulo grande={temTreino} className={temTreino ? "!text-[2.5rem] !leading-[0.95]" : ""}>{temTreino ? treino.treinoHoje.title : "Treino"}</Titulo>
      <NoCampo>
        <div className="text-apoio font-bold opacity-80 truncate" data-testid="treino-subtitulo">{temTreino && multiDia ? `Treino ${diaAtual + 1} de ${dias.length} · ` : ""}{subtitulo}</div>
      </NoCampo>
      {temTreino && (
        <NoCampo>
          <div className="order-2 mt-4">
            <Blocos total={exercicios.length} feitos={concluidos} rotulo={`${concluidos} de ${exercicios.length} exercícios feitos (${pct}%)`} />
            <div className="text-legenda font-bold mt-2 opacity-75">{concluidos} de {exercicios.length} exercícios · {totalSeries} séries · cerca de {minutos} min{seriesFeitas > 0 && !terminou ? ` · ${seriesFeitas} feitas` : ""}</div>
          </div>
        </NoCampo>
      )}


      {(multiDia || treino?.programa?.periodizacao?.resumo) && (
        <div className="mt-4 rounded-cartao bg-superficie overflow-hidden" data-testid="plano-do-aluno">
          {multiDia && (
            <div className="px-4 pt-3 pb-1">
              <div className="f-secao !mb-0"><h2 className="!text-corpo">Seus treinos</h2></div>
              {dias.map((d, i) => {
                const sugerido = (treino?.programa?.sugerido ?? diaAtual) === i;
                const emAndamento = i === diaAtual && seriesFeitas > 0 && !terminou;
                const [letra, ...resto] = String(d.nome).split(" · ");
                return (
                  <button key={d.id || i} onClick={() => irParaDia(i)} disabled={ocupado} className="f-linha !py-2 !gap-3 w-full text-left disabled:opacity-60 toque">
                    <span className={`f-av !w-9 !h-9 !text-corpo ${sugerido ? "!bg-marca !text-sobre-marca" : ""}`}>{letra.length <= 3 ? letra : i + 1}</span>
                    <span className="g">
                      <b className="!text-corpo">{resto.length ? resto.join(" · ") : d.nome}</b>
                      <span className="s">{d.qtd ?? d.exercicios?.length ?? 0} exercícios · {emAndamento ? "em andamento" : feitoHa(d.feitoEm)}</span>
                    </span>
                    {sugerido && <span className="f-selo ok">Sugerido</span>}
                    <IconPlay size={15} filled />
                  </button>
                );
              })}
            </div>
          )}
          <div className={multiDia ? "border-t border-linha" : ""}>
            <CartaoSemana periodizacao={treino?.programa?.periodizacao} descricao={treino?.programa?.descricao} compacto />
          </div>
        </div>
      )}
      {treino?.programa?.descricao && !treino?.programa?.periodizacao?.resumo && <div className="mt-2 text-legenda text-texto-2 leading-snug line-clamp-2">{treino.programa.descricao}</div>}

      {error && !treino ? (
        <div className="mt-6">
          <ErrorState message={error} onRetry={reload} />
        </div>
      ) : !temTreino ? (
        <div className="mt-6">
          <EmptyState icon={IconDumbbell} title="Nenhum treino atribuído" description="Fale com seu treinador pra receber o plano desta semana." />
        </div>
      ) : (
        <>
          <div className="f-secao mt-4">
            <h2>Exercícios de hoje</h2>
            {temOpcoes && <button type="button" onClick={() => setOpcoes(true)} data-testid="treino-mais-opcoes" className="min-h-[44px] px-2 -my-2.5 toque">Mais opções do treino</button>}
          </div>
          <div data-testid="lista-exercicios">
            {exercicios.map((ex, k) => {
              const bloco = grupos.find((b) => b.bloco && b.itens.length > 1 && b.itens[0].id === ex.id);
              const un = unidadeDoExercicio(ex.nome);
              const m = metodoVisivel(ex.metodo);
              const feitas = (ex.series || []).filter((s) => s.feita).length;
              const carga = ex.series?.[0]?.carga;
              const atual = ex.atual && !ex.concluido;
              const reps = ex.faixa ? (ex.faixa[0] === ex.faixa[1] ? ex.faixa[0] : ex.faixa[0] + "–" + ex.faixa[1]) : ex.series?.[0]?.reps || "—";
              return (
                <React.Fragment key={ex.id}>
                {bloco && (
                  <div className="flex items-center gap-2 pt-3 text-selo font-extrabold tracking-wider uppercase" style={{ color: "rgb(var(--cor-atencao-texto))" }}>
                    <IconBolt size={12} /> {metodoVisivel(bloco.metodo)?.nome} · {bloco.itens.length} exercícios em sequência · {bloco.rodadas} {bloco.rodadas === 1 ? "rodada" : "rodadas"}
                  </div>
                )}
                <button onClick={() => navigate(`/sessao?ex=${encodeURIComponent(ex.id)}`)} className={`f-ex toque ${atual ? "on" : ""} ${emBloco.has(ex.id) ? "bi" : ""} ${ex.concluido ? "opacity-60" : ""}`}>
                  <span className="n">{ex.concluido ? <IconCheck size={22} color="rgb(var(--cor-marca-texto))" /> : String(k + 1).padStart(2, "0")}</span>
                  <span className="g">
                    <b>{nomeLimpo(ex.nome)}</b>
                    <span className="s">
                      {ex.series?.length || 0} × {reps}{un.chave !== "reps" ? ` ${un.curto}` : ""}{m ? ` · ${m.nome}` : ""}
                      {ex.videoUrl ? " · Vídeo" : ""}{feitas > 0 && !ex.concluido ? ` · ${feitas} feitas` : ""}{ex.parcial ? " · encerrado antes" : ""}
                    </span>
                  </span>
                  <span className="carga">
                    <span className="numeral text-titulo">{carga || "—"}{carga ? <small className="!inline ml-[3px] !text-legenda">kg</small> : null}</span>
                    <small>{carga ? "carga do plano" : "peso do corpo"}</small>
                  </span>
                </button>
                </React.Fragment>
              );
            })}
          </div>

          {terminou && (
            <div className="mt-4 text-center">
              <div className="text-apoio font-bold text-marca-texto">Treino concluído!</div>
              {multiDia && (
                <PrimaryButton onClick={() => executar(proximoDia, "Próximo treino pronto. Bom treino!")} disabled={ocupado}>
                  {ocupado ? <Spinner size={16} color="rgb(var(--cor-on-marca))" /> : `Próximo: ${String(dias[(diaAtual + 1) % dias.length].nome).split(" · ")[0]}`}
                </PrimaryButton>
              )}
            </div>
          )}

          <div className="f-cta">
            <PrimaryButton seta onClick={() => { if (braceleteAluno?.treino?.aguardando && !braceleteAluno.naAula) braceleteAluno.comecarTreino(); navigate("/sessao"); }} className="!mt-0">
              {terminou ? "Treinar de novo" : concluidos || seriesFeitas ? "Continuar sessão" : "Começar sessão"}
            </PrimaryButton>
          </div>

          {!terminou && <CardioNoTreino antes />}
          {treino.treinoHoje.curto ? (
            <div className="mt-2.5 flex items-center justify-between gap-2 text-legenda">
              <span className="font-extrabold" style={{ color: "rgb(var(--cor-marca-texto))" }}>Versão curta de hoje (cerca de 20 min)</span>
              <BotaoPequeno onClick={() => executar(() => trocarDia(diaAtual), "Treino completo de volta.")} disabled={ocupado}>Voltar ao completo</BotaoPequeno>
            </div>
          ) : null}
        </>
      )}

      <ZonasDeCorrida modo="aluno" />

      {corrida?.ativo && (
        <ListaLinhas className="mt-4">
        {corrida?.ativo && <LinhaLink icon={IconHeartbeat} titulo="Plano de corrida" sub={`${corrida.provaNome.split(" (")[0]} · semana ${corrida.semanaAtual ? corrida.semanaAtual.n : 1} de ${corrida.semanasTotal}`} onClick={() => navigate("/aluno/corrida")} data-testid="treino-corrida" />}
        </ListaLinhas>
      )}
      <div className="grid grid-cols-2 gap-2.5 mt-3">
        <BotaoPequeno type="button" onClick={() => navigate("/aluno/cardio")} data-testid="treino-cardio" className="min-h-[48px] gap-2 toque">
          <IconHeartbeat size={16} /> Cardio e aula ao vivo
        </BotaoPequeno>
        <BotaoPequeno type="button" onClick={() => navigate("/aluno/avaliacao?aba=treinos")} data-testid="treino-historico" className="min-h-[48px] gap-2 toque">
          <IconTrend size={16} /> Histórico e cargas
        </BotaoPequeno>
      </div>

      {opcoes && (
        <Sheet title="Mais opções do treino" onClose={() => setOpcoes(false)}>
          {ofereceCurto && (
            <>
              <OutlineButton onClick={() => { setOpcoes(false); poucoTempo(); }} disabled={ocupado}>Estou com pouco tempo hoje (versão de 20 min)</OutlineButton>
              <TextoDestacado compacto className="mt-1 mb-3" texto={"Os exercícios principais, com menos séries. Dá para voltar ao completo depois."} />
            </>
          )}
          {emAndamento && (
            <>
              <OutlineButton onClick={() => escolher(reiniciarTreino, "Nova sessão pronta. Bom treino!")} disabled={ocupado}>Recomeçar o treino do zero</OutlineButton>
              <div className="text-legenda text-texto-2 mt-1 mb-3 leading-snug">Zera as séries de hoje e começa de novo.</div>
            </>
          )}
          {terminou && (
            <OutlineButton onClick={() => escolher(reiniciarTreino, "Nova sessão pronta. Bom treino!")} disabled={ocupado}>
              {multiDia ? "Repetir este treino" : "Iniciar nova sessão"}
            </OutlineButton>
          )}
        </Sheet>
      )}

      {trocarPara != null && (
        <Sheet title="Trocar de treino?" onClose={() => setTrocarPara(null)}>
          <div className="text-corpo leading-relaxed">
            Você já fez {seriesFeitas} {seriesFeitas === 1 ? "série" : "séries"} do treino de hoje. Ao trocar, o que foi feito fica salvo no histórico e este treino é encerrado.
          </div>
          <PrimaryButton onClick={() => irParaDia(trocarPara, true)}>Trocar e começar</PrimaryButton>
          <OutlineButton onClick={() => setTrocarPara(null)}>Continuar o de hoje</OutlineButton>
        </Sheet>
      )}
    </div>
  );
}
