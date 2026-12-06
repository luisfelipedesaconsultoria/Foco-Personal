import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useTreinoAtribuido, useMarcarSerie, useConcluirExercicio, useHistoricoTreino, useReiniciarTreino, useProximoDia, usePagamentos, useSessaoTreino } from "../../hooks/useData";
import { useAuth } from "../../hooks/useAuth";
import { useToast } from "../../components/Toast";
import { BarraProgresso, PrimaryButton, OutlineButton, Spinner, Confete, Sheet, inputCls } from "../../components/ui";
import VideoExercicio from "../../components/VideoExercicio";
import { descansoPadrao } from "../../components/Descanso";
import { Contador, SerieChips, MetodoChip, MetodoSheet, FeedbackSheet, GravarTecnica, TelaDescanso, EscalaEsforco, Numero } from "../../components/treino/TreinoUI";
import { unidadeDoExercicio, nomeLimpo, metodoVisivel, agruparBlocos, METODOS } from "../../lib/metodos";
import BlocoTreino, { UltimaVez } from "../../components/treino/BlocoTreino";
import { hojeISO } from "../../lib/format";
import CompartilharImagem from "../../components/CompartilharImagem";
import { identidadeDoAluno } from "../../lib/cartaoImagem";
import { suave } from "../../lib/tema";
import { IconClose, IconCheck, IconDumbbell, IconBolt, IconFlame, IconHeartbeat, IconTrophy, IconStop, IconChevronRight } from "../../icons";
import BlockedScreen from "./BlockedScreen";

const MARCA = "rgb(var(--c-marca))";
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const duracaoCurta = (s) => (s >= 3600 ? `${Math.floor(s / 3600)} h ${String(Math.round((s % 3600) / 60)).padStart(2, "0")}` : `${Math.max(1, Math.round(s / 60))} min`);
const ROTULO_UNIDADE = { reps: "Repetições", min: "Minutos", s: "Segundos", m: "Metros" };

// `atendimento` ({ alunoId, nome }): o personal está atendendo o aluno presencialmente e lança o treino no próprio celular.
export default function Sessao({ atendimento = null }) {
  const navigate = useNavigate();
  const casa = atendimento ? `/treinador/atendimento/${atendimento.alunoId}` : "/aluno";
  const toast = useToast();
  const [params] = useSearchParams();
  const { isDemo, profile } = useAuth();
  const { data: treino, loading, refetch } = useTreinoAtribuido();
  const { data: historico } = useHistoricoTreino();
  const { data: pagamentos } = usePagamentos();
  const marcarSerie = useMarcarSerie();
  const concluirExercicio = useConcluirExercicio();
  const reiniciarTreino = useReiniciarTreino();
  const proximoDia = useProximoDia();
  const { iniciar, finalizar } = useSessaoTreino();

  const [sessao, setSessao] = useState(null); // { id, iniciadaEm }
  const [agora, setAgora] = useState(Date.now());
  const inicioLocal = useRef(Date.now());
  const [locais, setLocais] = useState({}); // "exId:i" -> { reps, carga } feitas agora (vale até o servidor responder)
  const [fechados, setFechados] = useState({}); // exId -> { parcial }
  const [focoId, setFocoId] = useState(params.get("ex") || null);
  const [valores, setValores] = useState({});
  const [descanso, setDescanso] = useState(null);
  const [feedback, setFeedback] = useState(null); // { ex, parcial }
  const [salvandoFb, setSalvandoFb] = useState(false);
  const [metodoAberto, setMetodoAberto] = useState(null);
  const [valoresBloco, setValoresBloco] = useState({}); // exId -> { reps, carga } da rodada em andamento
  const [roteiro, setRoteiro] = useState(false);
  const [saindo, setSaindo] = useState(false);
  const [encerrandoAgora, setEncerrandoAgora] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [esforco, setEsforco] = useState(null);
  const [comentario, setComentario] = useState("");
  const [salvandoFim, setSalvandoFim] = useState(false);
  const [resultado, setResultado] = useState(null);
  const [avancando, setAvancando] = useState(false);
  const fezAlgo = useRef(false);

  const exercicios = useMemo(() => treino?.treinoHoje?.exercicios || [], [treino]);
  const serieFeita = (ex, i) => locais[`${ex.id}:${i}`] || (ex.series?.[i]?.feita ? { reps: ex.series[i].reps, carga: ex.series[i].carga } : null);
  const nFeitas = (ex) => (ex.series || []).filter((_, i) => serieFeita(ex, i)).length;
  const encerrado = (ex) => !!(ex.concluido || fechados[ex.id] || ((ex.series || []).length > 0 && nFeitas(ex) === ex.series.length));
  const parcialDe = (ex) => !!(ex.parcial || fechados[ex.id]?.parcial);

  const totalSeries = exercicios.reduce((a, e) => a + (e.series?.length || 0), 0);
  const feitas = exercicios.reduce((a, e) => a + nFeitas(e), 0);
  const abertos = exercicios.filter((e) => !encerrado(e));
  const ex = exercicios.find((e) => e.id === focoId && !encerrado(e)) || abertos[0] || null;
  const idxEx = ex ? exercicios.indexOf(ex) : -1;
  const idxSerie = ex ? ex.series.findIndex((_, i) => !serieFeita(ex, i)) : -1;
  const serie = ex && idxSerie >= 0 ? ex.series[idxSerie] : null;
  const terminou = exercicios.length > 0 && abertos.length === 0;
  const un = ex ? unidadeDoExercicio(ex.nome) : unidadeDoExercicio("");
  const ultima = ex ? historico?.ultimas?.[ex.nome] : null;
  const sugestao = ex ? historico?.sugestoes?.[ex.nome] : null;
  const progresso = totalSeries ? exercicios.reduce((a, e) => a + (encerrado(e) ? e.series.length : nFeitas(e)), 0) / totalSeries : 0;

  // Blocos (bi-set, super-set, tri-set, circuito...): exercícios seguidos com o mesmo método de bloco ficam numa
  // tela só, na ordem em que serão feitos. Uma rodada = uma série de cada exercício.
  const blocos = useMemo(() => agruparBlocos(exercicios), [exercicios]);
  const blocoAtual = ex ? blocos.find((b) => b.itens.some((i) => i.id === ex.id)) : null;
  const emBloco = !!(blocoAtual && blocoAtual.bloco);
  const abertosDoBloco = emBloco ? blocoAtual.itens.filter((i) => !encerrado(i)) : [];
  const rodadaBloco = emBloco && abertosDoBloco.length ? Math.min(...abertosDoBloco.map((i) => nFeitas(i))) : 0;
  const daRodada = emBloco ? abertosDoBloco.filter((i) => nFeitas(i) === rodadaBloco) : [];
  const ativoBloco = emBloco ? daRodada.find((i) => i.id === focoId) || daRodada[0] || null : null;

  // Abre a sessão de treino (se já houver uma aberta, continua nela: o cronômetro não zera ao recarregar).
  useEffect(() => {
    if (!exercicios.length || sessao) return;
    let vivo = true;
    iniciar()
      .then((r) => vivo && r?.sessao && setSessao({ id: r.sessao.id, iniciadaEm: r.sessao.iniciadaEm }))
      .catch(() => {});
    return () => {
      vivo = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exercicios.length]);

  useEffect(() => {
    const t = setInterval(() => setAgora(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const decorrido = Math.max(0, Math.round((agora - (sessao?.iniciadaEm && !isDemo ? Date.parse(sessao.iniciadaEm) : inicioLocal.current)) / 1000));

  // Valor inicial de cada série: o que o treino prescreve, senão a carga da última vez.
  const chave = ex ? `${ex.id}:${idxSerie}` : "";
  useEffect(() => {
    if (!ex || !serie) return setValores({});
    setValores({ reps: serie.reps ?? (un.chave === "reps" ? 10 : un.chave === "min" ? 10 : 30), carga: un.sem_carga ? null : serie.carga ?? ultima?.series?.[idxSerie]?.carga ?? null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chave]);

  const ajustar = (campo, delta, passo, min) => () =>
    setValores((v) => {
      const atual = v[campo] ?? (campo === "carga" ? 0 : 1);
      const novo = Math.max(min, Math.round((atual + delta * passo) * 100) / 100);
      return { ...v, [campo]: campo === "carga" && novo === 0 ? null : novo };
    });

  // Valor inicial do exercício ativo do bloco: o que o treino prescreve, senão a carga da última vez.
  const chaveBloco = ativoBloco ? `${ativoBloco.id}:${rodadaBloco}` : "";
  useEffect(() => {
    if (!ativoBloco) return;
    const e = ativoBloco;
    const s = e.series[rodadaBloco];
    const u = unidadeDoExercicio(e.nome);
    const ult = historico?.ultimas?.[e.nome];
    const cargaUltima = ult?.series?.[rodadaBloco]?.carga ?? ult?.series?.[(ult?.series?.length || 1) - 1]?.carga ?? null;
    setValoresBloco((v) => ({ ...v, [e.id]: { reps: s?.reps ?? (u.chave === "reps" ? 10 : u.chave === "min" ? 10 : 30), carga: u.sem_carga ? null : s?.carga ?? cargaUltima } }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chaveBloco]);
  const ajustarBloco = (id, campo, delta, passo, min) => () =>
    setValoresBloco((v) => {
      const atual = v[id]?.[campo] ?? (campo === "carga" ? 0 : 1);
      const novo = Math.max(min, Math.round((atual + delta * passo) * 100) / 100);
      return { ...v, [id]: { ...v[id], [campo]: campo === "carga" && novo === 0 ? null : novo } };
    });

  const hoje = hojeISO();
  const bloqueado = !isDemo && !atendimento && (pagamentos || []).some((p) => p.status === "pendente" && String(p.data).slice(0, 10) < hoje);

  const vibrar = (padrao) => {
    try {
      // O navegador só deixa vibrar depois de um toque do usuário; antes disso, só reclama no console.
      if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
      navigator.vibrate?.(padrao);
    } catch {
      /* sem vibração */
    }
  };

  const proximoDoRoteiro = (depoisDe) => exercicios.find((e) => e.id !== depoisDe.id && !encerrado(e));

  const serieFeitaAgora = async () => {
    if (!ex || !serie || enviando) return;
    setEnviando(true);
    try {
      await marcarSerie({ exercicioId: ex.id, serieIndex: idxSerie, reps: valores.reps, carga: valores.carga });
      fezAlgo.current = true;
      setLocais((l) => ({ ...l, [`${ex.id}:${idxSerie}`]: { reps: valores.reps, carga: valores.carga } }));
      vibrar(30);
      refetch();
      if (nFeitas(ex) + 1 >= ex.series.length) {
        setFeedback({ ex, parcial: false }); // última série: pede o feedback do exercício
      } else {
        setDescanso({ duracao: ex.descanso || descansoPadrao(), proxima: `${nomeLimpo(ex.nome)}, série ${idxSerie + 2}`, metodo: null });
      }
    } catch (err) {
      toast(err.message || "Não foi possível salvar a série.");
    } finally {
      setEnviando(false);
    }
  };

  // Marca o exercício ativo do bloco e já leva para o próximo da rodada; ao fechar a rodada, descanso.
  const blocoFeito = async () => {
    const a = ativoBloco;
    if (!a || enviando) return;
    const r = nFeitas(a);
    const v = valoresBloco[a.id] || {};
    setEnviando(true);
    try {
      await marcarSerie({ exercicioId: a.id, serieIndex: r, reps: v.reps, carga: v.carga });
      fezAlgo.current = true;
      setLocais((l) => ({ ...l, [`${a.id}:${r}`]: { reps: v.reps, carga: v.carga } }));
      vibrar(30);
      refetch();
      const apos = (i) => nFeitas(i) + (i.id === a.id ? 1 : 0);
      const restantes = blocoAtual.itens.filter((i) => !encerrado(i) && apos(i) < i.series.length);
      if (!restantes.length) {
        setFeedback({ bloco: blocoAtual, parcial: false }); // última série do bloco: um feedback para o bloco todo
        return;
      }
      const proximoDaRodada = restantes.find((i) => apos(i) === r);
      if (proximoDaRodada) {
        setFocoId(proximoDaRodada.id); // sem descanso entre os exercícios do bloco
      } else {
        setFocoId(null);
        setDescanso({ duracao: a.descanso || METODOS[blocoAtual.metodo]?.descanso || descansoPadrao(), proxima: `Rodada ${r + 2}: ${nomeLimpo(restantes[0].nome)}`, metodo: null });
      }
    } catch (err) {
      toast(err.message || "Não foi possível salvar a série.");
    } finally {
      setEnviando(false);
    }
  };

  // Encerra o bloco inteiro (ou pela metade) com um feedback só, aplicado a cada exercício dele.
  const fecharBloco = async (bloco, parcial, dados) => {
    setSalvandoFb(true);
    try {
      for (const i of bloco.itens) {
        if (i.concluido || fechados[i.id]) continue;
        await concluirExercicio(i.id, { parcial: parcial && nFeitas(i) < i.series.length, feedback: dados || undefined });
      }
      fezAlgo.current = fezAlgo.current || bloco.itens.some((i) => nFeitas(i) > 0);
      setFechados((f) => ({ ...f, ...Object.fromEntries(bloco.itens.map((i) => [i.id, { parcial: parcial && nFeitas(i) < i.series.length }])) }));
      setFeedback(null);
      setFocoId(null);
      refetch();
      const prox = exercicios.find((e) => !bloco.itens.includes(e) && !encerrado(e));
      const ultimo = bloco.itens[bloco.itens.length - 1];
      if (!parcial && prox) setDescanso({ duracao: ultimo.descanso || METODOS[bloco.metodo]?.descanso || descansoPadrao(), proxima: `${nomeLimpo(prox.nome)}, série 1`, metodo: prox.metodo || null });
      else if (parcial) toast("Bloco encerrado. O que você fez ficou salvo.", "ok");
    } catch (err) {
      toast(err.message || "Não foi possível encerrar o bloco.");
    } finally {
      setSalvandoFb(false);
    }
  };

  // Encerra o exercício (inteiro ou pela metade) com o feedback, e segue para o próximo.
  const fecharExercicio = async (alvo, parcial, dados) => {
    setSalvandoFb(true);
    try {
      await concluirExercicio(alvo.id, { parcial, feedback: dados || undefined });
      fezAlgo.current = fezAlgo.current || nFeitas(alvo) > 0;
      setFechados((f) => ({ ...f, [alvo.id]: { parcial: parcial && nFeitas(alvo) < alvo.series.length } }));
      setFeedback(null);
      setFocoId(null);
      refetch();
      const prox = proximoDoRoteiro(alvo);
      if (!parcial && prox) setDescanso({ duracao: alvo.descanso || descansoPadrao(), proxima: `${nomeLimpo(prox.nome)}, série 1`, metodo: prox.metodo || null });
      else if (parcial) toast("Exercício encerrado. O que você fez ficou salvo.", "ok");
    } catch (err) {
      toast(err.message || "Não foi possível encerrar o exercício.");
    } finally {
      setSalvandoFb(false);
    }
  };

  const resumoLocal = () => {
    const todas = exercicios.flatMap((e) => (e.series || []).map((_, i) => serieFeita(e, i)).filter(Boolean).map((s) => ({ ...s, un: unidadeDoExercicio(e.nome) })));
    const volume = todas.reduce((t, s) => (s.un.chave === "reps" || s.un.chave === "m" ? t + (s.reps || 0) * (s.carga || 0) : t), 0);
    const exerciciosFeitos = exercicios.filter((e) => nFeitas(e) > 0).length;
    const parciais = exercicios.filter((e) => encerrado(e) && (parcialDe(e) || nFeitas(e) < e.series.length));
    return { series: todas.length, previstas: totalSeries, volume: Math.round(volume), exercicios: exerciciosFeitos, exerciciosPrevistos: exercicios.length, parciais, completo: exercicios.length > 0 && parciais.length === 0 && abertos.length === 0 && exerciciosFeitos === exercicios.length, duracaoSeg: decorrido };
  };

  const salvarTreino = async () => {
    setSalvandoFim(true);
    try {
      const r = await finalizar({ esforco, comentario: comentario.trim() || undefined, local: resumoLocal() });
      setResultado(r?.sessao ? r : { sessao: null });
      vibrar([120, 60, 120, 60, 240]);
    } catch (err) {
      toast(err.message || "Não foi possível salvar o treino. Tente de novo.");
    } finally {
      setSalvandoFim(false);
    }
  };

  const [reiniciando, setReiniciando] = useState(false);
  const recomecar = async (acao, msg) => {
    setAvancando(true);
    setReiniciando(true);
    try {
      await acao();
      setLocais({});
      setFechados({});
      setFocoId(null);
      setResultado(null);
      setEncerrandoAgora(false);
      setEsforco(null);
      setComentario("");
      setSessao(null);
      fezAlgo.current = false;
      inicioLocal.current = Date.now();
      await refetch();
      if (msg) toast(msg, "ok");
    } catch (err) {
      toast(err.message || "Não foi possível abrir o treino.");
    } finally {
      setAvancando(false);
      setReiniciando(false);
    }
  };

  const dias = treino?.programa?.dias || [];
  const diaAtual = treino?.programa?.diaAtual ?? 0;
  const proximo = dias.length > 1 ? dias[(diaAtual + 1) % dias.length] : null;

  if (bloqueado) return <BlockedScreen />;
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spinner size={26} color={MARCA} />
      </div>
    );
  }
  if (!exercicios.length) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-7 text-center max-w-[420px] mx-auto">
        <div className="w-16 h-16 rounded-full bg-greenDim text-greenText flex items-center justify-center">
          <IconDumbbell size={28} />
        </div>
        <div className="font-display font-bold text-[1.25rem] mt-4">Ainda não há treino para fazer</div>
        <div className="text-[0.875rem] text-muted mt-2 leading-relaxed">Seu treinador ainda não montou sua rotina. Assim que ele montar, é só voltar aqui.</div>
        <PrimaryButton onClick={() => navigate(casa)} className="max-w-[260px]">
          Voltar ao início
        </PrimaryButton>
      </div>
    );
  }

  // ---------- Fim do treino (completo ou encerrado agora) ----------
  if (terminou || encerrandoAgora) {
    const r = resumoLocal();
    // Já tinha terminado antes de abrir a tela: nada a salvar.
    if (terminou && !fezAlgo.current && !resultado) {
      return (
        <div className="min-h-screen flex flex-col items-center justify-center px-6 text-center max-w-[420px] mx-auto">
          <div className="w-24 h-24 rounded-full bg-green text-onGreen flex items-center justify-center pop shadow-glow">
            <IconCheck size={46} color="rgb(var(--c-on-marca))" />
          </div>
          <div className="font-display font-bold text-[1.75rem] mt-6">Treino de hoje já feito</div>
          <div className="text-[0.9375rem] text-muted mt-2 leading-relaxed">Você já fechou todos os exercícios. Quer repetir ou seguir para o próximo?</div>
          <div className="w-full mt-8">
            {proximo && (
              <PrimaryButton onClick={() => recomecar(proximoDia)} disabled={avancando}>
                {avancando ? <Spinner size={18} color="rgb(var(--c-on-marca))" /> : `Próximo treino: ${String(proximo.nome).split(" · ")[0]}`}
              </PrimaryButton>
            )}
            <OutlineButton onClick={() => recomecar(reiniciarTreino, "Nova sessão pronta. Bom treino!")} disabled={reiniciando}>Treinar de novo</OutlineButton>
            <OutlineButton onClick={() => navigate(casa, { replace: true })}>Voltar ao início</OutlineButton>
          </div>
        </div>
      );
    }
    const sessaoFinal = resultado?.sessao;
    const concluida = (sessaoFinal ? sessaoFinal.status === "concluida" : r.completo);
    return (
      <div className="min-h-screen max-w-[420px] mx-auto px-[18px] pt-[calc(1.5rem+env(safe-area-inset-top))] pb-[calc(2rem+env(safe-area-inset-bottom))] flex flex-col page-enter">
        {resultado && concluida && <Confete />}
        <div className="text-center">
          <div className="w-20 h-20 mx-auto rounded-full flex items-center justify-center pop" style={{ background: concluida ? MARCA : suave("#FFB020", 25), boxShadow: `0 12px 36px -14px ${concluida ? MARCA : "#FFB020"}` }}>
            {concluida ? <IconTrophy size={38} color="rgb(var(--c-on-marca))" /> : <IconStop size={30} color="#FFB020" />}
          </div>
          <h1 className="font-display font-bold text-[1.625rem] mt-4">{resultado ? (concluida ? "Treino concluído!" : "Treino salvo") : concluida ? "Treino terminado!" : "Encerrar o treino?"}</h1>
          <div className="text-[0.9375rem] text-muted mt-1.5 leading-relaxed">
            {resultado ? (concluida ? "Mais um dia entregue. É assim que o resultado aparece." : "O que você fez ficou guardado no seu histórico e no do seu treinador.") : concluida ? "Conte como foi o esforço e salve no seu histórico." : "O que você já fez fica salvo. Os exercícios que faltam ficam de fora."}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 mt-6">
          <Numero icone={IconDumbbell} valor={sessaoFinal?.seriesFeitas ?? r.series} rotulo={`séries de ${sessaoFinal?.seriesPrevistas ?? r.previstas}`} />
          <Numero icone={IconFlame} valor={(sessaoFinal?.volumeKg ?? r.volume) ? `${Math.round(sessaoFinal?.volumeKg ?? r.volume).toLocaleString("pt-BR")}` : "—"} rotulo="kg levantados" cor="#FF7A45" />
          <Numero icone={IconHeartbeat} valor={duracaoCurta(sessaoFinal?.duracaoSeg ?? decorrido)} rotulo="de treino" cor="#FF6B6B" />
          <Numero icone={IconBolt} valor={resultado ? `+${sessaoFinal?.xp ?? 0}` : `${r.exercicios}/${r.exerciciosPrevistos}`} rotulo={resultado ? "XP ganhos" : "exercícios feitos"} cor="#FFB020" />
        </div>

        {r.parciais.length > 0 && (
          <div className="rounded-2xl border border-line bg-surface2/60 px-3.5 py-3 mt-3 text-[0.8125rem] leading-relaxed">
            <span className="font-extrabold">Encerrados antes do fim: </span>
            {r.parciais.map((e) => `${nomeLimpo(e.nome)} (${nFeitas(e)}/${e.series.length})`).join(", ")}
          </div>
        )}

        {!resultado ? (
          <>
            <div className="text-[0.75rem] font-extrabold tracking-wider uppercase text-muted mt-6 mb-2.5">Como foi o esforço do treino?</div>
            <EscalaEsforco valor={esforco} onChange={setEsforco} />
            <textarea className={`${inputCls} resize-none mt-4 !py-3 !text-[0.875rem]`} rows={2} placeholder="Quer deixar um recado para o seu treinador? (opcional)" aria-label="Comentário sobre o treino" value={comentario} onChange={(e) => setComentario(e.target.value)} maxLength={500} />
            <div className="mt-auto pt-6">
              <PrimaryButton onClick={salvarTreino} disabled={salvandoFim} className="!min-h-[58px]">
                {salvandoFim ? <Spinner size={20} color="rgb(var(--c-on-marca))" /> : <><IconCheck size={19} color="rgb(var(--c-on-marca))" /> Salvar treino</>}
              </PrimaryButton>
              {encerrandoAgora && !terminou && <OutlineButton onClick={() => setEncerrandoAgora(false)}>Voltar ao treino</OutlineButton>}
            </div>
          </>
        ) : (
          <div className="mt-auto pt-8">
            {concluida && !atendimento && (
              <div className="flex justify-center mb-2">
                <CompartilharImagem
                  tipo="treino"
                  nomeArquivo="treino-concluido"
                  titulo="Treino concluído"
                  rotulo="Compartilhar este treino"
                  dados={{
                    titulo: treino?.treinoHoje?.title || "Treino de hoje",
                    series: sessaoFinal?.seriesFeitas ?? r.series,
                    previstas: sessaoFinal?.seriesPrevistas ?? r.previstas,
                    volume: sessaoFinal?.volumeKg ?? r.volume,
                    duracao: duracaoCurta(sessaoFinal?.duracaoSeg ?? decorrido),
                    xp: sessaoFinal?.xp ?? null,
                    exercicios: exercicios.map((e) => ({
                      nome: nomeLimpo(e.nome),
                      volume: (e.series || []).reduce((t, _, i) => {
                        const f = serieFeita(e, i);
                        return t + (f ? (Number(f.reps) || 0) * (Number(f.carga) || 0) : 0);
                      }, 0),
                    })),
                    identidade: identidadeDoAluno(profile?.aluno),
                  }}
                />
              </div>
            )}
            {proximo && (
              <PrimaryButton onClick={() => recomecar(proximoDia, "Próximo treino pronto. Bom treino!")} disabled={avancando}>
                {avancando ? <Spinner size={18} color="rgb(var(--c-on-marca))" /> : `Próximo treino: ${String(proximo.nome).split(" · ")[0]}`}
              </PrimaryButton>
            )}
            {proximo ? <OutlineButton onClick={() => navigate(casa, { replace: true })}>Voltar ao início</OutlineButton> : <PrimaryButton onClick={() => navigate(casa, { replace: true })}>Voltar ao início</PrimaryButton>}
            <OutlineButton onClick={() => recomecar(reiniciarTreino, "Nova sessão pronta. Bom treino!")} disabled={reiniciando}>
              {reiniciando ? <Spinner size={16} /> : "Treinar de novo"}
            </OutlineButton>
          </div>
        )}
      </div>
    );
  }

  // ---------- Em andamento ----------
  const feitasDoEx = nFeitas(ex);
  const prescrito = serie ? `${serie.reps ?? "—"} ${un.curto}${serie.carga ? ` · ${serie.carga} kg` : ""}` : "";
  const metodo = metodoVisivel(ex.metodo);

  return (
    <div className="min-h-screen max-w-[420px] mx-auto px-[18px] pt-[calc(1rem+env(safe-area-inset-top))] pb-0 flex flex-col page-enter">
      {atendimento && (
        <div className="mb-2 inline-flex self-start items-center gap-1.5 rounded-full bg-greenDim text-greenText px-3 py-1 text-[0.75rem] font-extrabold">Atendimento · {atendimento.nome}</div>
      )}
      <div className="flex items-center gap-3">
        <button onClick={() => setSaindo(true)} aria-label="Sair ou encerrar o treino" className="w-11 h-11 -ml-2 flex items-center justify-center text-muted rounded-full flex-shrink-0">
          <IconClose size={22} />
        </button>
        <div className="flex-1 min-w-0">
          <BarraProgresso pct={progresso * 100} altura={12} rotulo="Progresso da sessão" />
        </div>
        <button onClick={() => setRoteiro(true)} aria-label="Ver todos os exercícios do treino" className="min-h-[44px] px-3 rounded-full border-2 border-line text-[0.8125rem] font-bold flex items-center gap-1.5 flex-shrink-0">
          <span className="font-num">{exercicios.length - abertos.length}/{exercicios.length}</span>
          <IconChevronRight size={13} />
        </button>
      </div>

      {emBloco && ativoBloco ? (
        <>
          <BlocoTreino
            bloco={blocoAtual}
            indice={blocos.filter((b) => b.bloco || true).indexOf(blocoAtual) + 1}
            total={blocos.length}
            rodada={rodadaBloco}
            ativoId={ativoBloco.id}
            onAtivar={setFocoId}
            serieFeita={serieFeita}
            encerrado={encerrado}
            valores={valoresBloco}
            onAjustar={ajustarBloco}
            ultimas={historico?.ultimas}
            sugestoes={historico?.sugestoes}
            onMetodo={setMetodoAberto}
            tempo={mmss(decorrido)}
          />
          <button onClick={() => setFeedback({ bloco: blocoAtual, parcial: true })} className="mt-3 w-full min-h-[48px] rounded-2xl border-2 border-line text-[0.875rem] font-bold">
            Encerrar este bloco agora
          </button>
        </>
      ) : (
      <>
      <div className="mt-4 rounded-[26px] border p-4 relative overflow-hidden" style={{ borderColor: suave(MARCA, 45), background: `linear-gradient(150deg, ${suave(MARCA, 16)}, rgb(var(--c-surface)) 62%)`, boxShadow: `0 18px 44px -28px ${MARCA}` }}>
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2 text-[0.6875rem] font-extrabold tracking-[0.14em]" style={{ color: "rgb(var(--c-marca-texto))" }}>
            <span className="ponto-ao-vivo" /> EXERCÍCIO {idxEx + 1} DE {exercicios.length}
          </span>
          <span className="font-num text-[0.9375rem] text-muted" aria-label="Tempo de treino">{mmss(decorrido)}</span>
        </div>

        {ex.videoUrl && (
          <div className="mt-3">
            <VideoExercicio url={ex.videoUrl} titulo={ex.nome} autoplay />
          </div>
        )}

        <h1 className="font-display font-bold text-[1.625rem] leading-tight mt-3">{nomeLimpo(ex.nome)}</h1>
        <div className="flex flex-wrap items-center gap-2 mt-2.5">
          <span className="inline-flex items-center min-h-[34px] rounded-full px-3 text-[0.8125rem] font-extrabold" style={{ color: "rgb(var(--c-marca-texto))", background: suave(MARCA, 16) }}>
            Série {Math.min(idxSerie + 1, ex.series.length)} de {ex.series.length} · {prescrito}
          </span>
          <span className="inline-flex items-center min-h-[34px] rounded-full px-3 text-[0.8125rem] font-bold text-muted bg-surface2">Descanso {ex.descanso || descansoPadrao()} s</span>
          {metodo && <MetodoChip chave={ex.metodo} onClick={() => setMetodoAberto(ex.metodo)} />}
        </div>

        {ultima && (
          <div className="mt-3">
            <UltimaVez ultima={ultima} rodada={Math.max(0, idxSerie)} sugestao={sugestao} />
          </div>
        )}

        {ex.obs && (
          <div className="mt-3 rounded-2xl border-2 border-line bg-surface2 px-4 py-3 text-[0.875rem] leading-relaxed">
            <span className="font-extrabold text-greenText">Recado do treinador: </span>
            {ex.obs}
          </div>
        )}
        {ex.dica && (
          <details className="mt-3 rounded-2xl bg-surface2/70 px-4 py-2.5 text-[0.875rem] leading-relaxed">
            <summary className="font-bold cursor-pointer min-h-[32px] flex items-center">Como executar</summary>
            <p className="mt-1 pb-1 text-muted">{ex.dica}</p>
          </details>
        )}
      </div>

      <div className="mt-3 rounded-[22px] border border-line bg-surface p-3.5 shadow-card">
        <SerieChips series={ex.series} feita={(i) => serieFeita(ex, i)} atual={idxSerie} unidade={un.curto} />

      </div>

      <div className="mt-3 rounded-[24px] border border-line bg-surface p-5 shadow-card">
        <div className="flex gap-4">
          <Contador rotulo={ROTULO_UNIDADE[un.chave]} valor={valores.reps} unidade={un.curto} onMenos={ajustar("reps", -1, un.passo, 1)} onMais={ajustar("reps", 1, un.passo, 1)} />
          {!un.sem_carga && <Contador rotulo="Carga" valor={valores.carga} unidade="kg" placeholder="0" onMenos={ajustar("carga", -1, 2.5, 0)} onMais={ajustar("carga", 1, 2.5, 0)} />}
        </div>
      </div>

      {!atendimento && (
        <div className="mt-3">
          <GravarTecnica exercicioNome={ex.nome} sessaoId={sessao?.id} />
        </div>
      )}

      <button onClick={() => setFeedback({ ex, parcial: true })} className="mt-3 w-full min-h-[48px] rounded-2xl border-2 border-line text-[0.875rem] font-bold">
        {feitasDoEx > 0 ? `Encerrar este exercício agora (${feitasDoEx}/${ex.series.length})` : "Pular este exercício"}
      </button>

      </>
      )}

      {/* O botão principal acompanha a rolagem: dá para marcar a série sem procurar o botão. */}
      <div className="sticky bottom-0 z-10 -mx-[18px] mt-4 px-[18px] pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]" style={{ background: "linear-gradient(to top, rgb(var(--c-bg)) 70%, transparent)" }}>
        <PrimaryButton onClick={emBloco && ativoBloco ? blocoFeito : serieFeitaAgora} disabled={enviando || (emBloco && ativoBloco ? false : !serie)} className="!min-h-[60px] !text-[1.0625rem] !mt-0">
          {enviando ? <Spinner size={20} color="rgb(var(--c-on-marca))" /> : <><IconCheck size={20} color="rgb(var(--c-on-marca))" /> {emBloco && ativoBloco ? `Feito: ${nomeLimpo(ativoBloco.nome)}` : "Série feita"}</>}
        </PrimaryButton>
      </div>

      {metodoAberto && <MetodoSheet chave={metodoAberto} onClose={() => setMetodoAberto(null)} />}

      {feedback && (
        <FeedbackSheet
          nome={feedback.bloco ? feedback.bloco.itens.map((i) => nomeLimpo(i.nome)).join(" + ") : nomeLimpo(feedback.ex.nome)}
          feitas={feedback.bloco ? feedback.bloco.itens.reduce((t, i) => t + nFeitas(i), 0) : nFeitas(feedback.ex)}
          total={feedback.bloco ? feedback.bloco.itens.reduce((t, i) => t + i.series.length, 0) : feedback.ex.series.length}
          parcial={feedback.parcial}
          salvando={salvandoFb}
          onClose={() => setFeedback(null)}
          onSalvar={(d) => (feedback.bloco ? fecharBloco(feedback.bloco, feedback.parcial, d) : fecharExercicio(feedback.ex, feedback.parcial, d))}
          onPular={() => (feedback.bloco ? fecharBloco(feedback.bloco, false, null) : fecharExercicio(feedback.ex, false, null))}
        />
      )}

      {roteiro && (
        <Sheet title="Exercícios do treino" onClose={() => setRoteiro(false)}>
          <ol className="space-y-2">
            {exercicios.map((e, i) => {
              const fechado = encerrado(e);
              const atual = e.id === ex.id;
              return (
                <li key={e.id}>
                  <button
                    disabled={fechado}
                    onClick={() => {
                      setFocoId(e.id);
                      setRoteiro(false);
                    }}
                    className={`w-full flex items-center gap-3 rounded-2xl border-2 px-3.5 py-3 text-left ${atual ? "border-green bg-greenDim" : "border-line"} ${fechado ? "opacity-70" : ""}`}
                  >
                    <span className={`w-7 h-7 rounded-full flex items-center justify-center text-[0.75rem] font-extrabold flex-shrink-0 ${fechado ? "bg-green text-onGreen" : "bg-surface2 text-muted"}`}>{fechado ? <IconCheck size={13} color="rgb(var(--c-on-marca))" /> : i + 1}</span>
                    <span className="flex-1 min-w-0">
                      <span className="block font-bold text-[0.875rem] truncate">{nomeLimpo(e.nome)}</span>
                      <span className="block text-[0.75rem] text-muted">
                        {nFeitas(e)}/{e.series.length} séries{parcialDe(e) ? " · encerrado antes" : ""}
                        {metodoVisivel(e.metodo) ? ` · ${metodoVisivel(e.metodo).nome}` : ""}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
          <div className="text-[0.75rem] text-muted mt-3 leading-relaxed">Aparelho ocupado? Toque em outro exercício e faça na ordem que ficar melhor.</div>
        </Sheet>
      )}

      {saindo && (
        <Sheet title="Sair do treino?" onClose={() => setSaindo(false)}>
          <div className="text-[0.875rem] text-muted leading-relaxed">
            {feitas} de {totalSeries} séries feitas · {mmss(decorrido)}. O que você já marcou está salvo.
          </div>
          <PrimaryButton onClick={() => navigate(casa)}>Continuar depois</PrimaryButton>
          <OutlineButton
            onClick={() => {
              setSaindo(false);
              setEncerrandoAgora(true);
            }}
          >
            Encerrar o treino agora
          </OutlineButton>
          <button onClick={() => setSaindo(false)} className="w-full min-h-[44px] text-[0.8125rem] font-bold text-muted underline mt-1">
            Voltar ao exercício
          </button>
        </Sheet>
      )}

      {descanso && <TelaDescanso duracao={descanso.duracao} proxima={descanso.proxima} metodo={descanso.metodo} onFim={() => setDescanso(null)} />}
    </div>
  );
}
