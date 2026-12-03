import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTreinoAtribuido, useMarcarSerie, useConcluirExercicio, useHistoricoTreino, useReiniciarTreino, useProximoDia, usePagamentos } from "../../hooks/useData";
import { useAuth } from "../../hooks/useAuth";
import { useToast } from "../../components/Toast";
import { BarraProgresso, ProgressRing, PrimaryButton, OutlineButton, Spinner, Confete, Sheet } from "../../components/ui";
import VideoExercicio from "../../components/VideoExercicio";
import { descansoPadrao } from "../../components/Descanso";
import { hojeISO } from "../../lib/format";
import { IconClose, IconCheck, IconDumbbell, IconPlay } from "../../icons";
import BlockedScreen from "./BlockedScreen";

const XP_POR_TREINO = 100;

// Botões grandes de + e −: dá para usar de mão suja, suado e com uma só mão.
function Contador({ rotulo, valor, onMenos, onMais, unidade, placeholder = "—" }) {
  return (
    <div className="flex-1 min-w-0">
      <div className="text-[0.75rem] font-extrabold tracking-wider uppercase text-muted text-center mb-2">{rotulo}</div>
      <div className="flex items-center gap-2">
        <button onClick={onMenos} aria-label={`Diminuir ${rotulo}`} className="w-12 h-14 flex-shrink-0 rounded-2xl border-2 border-b-4 border-line text-[1.5rem] font-bold active:translate-y-[2px] active:border-b-2">
          −
        </button>
        <div className="flex-1 min-w-0 text-center">
          <div className="font-num text-[3rem] leading-none">{valor ?? placeholder}</div>
          <div className="text-[0.75rem] text-muted h-4">{valor != null ? unidade : ""}</div>
        </div>
        <button onClick={onMais} aria-label={`Aumentar ${rotulo}`} className="w-12 h-14 flex-shrink-0 rounded-2xl border-2 border-b-4 border-line text-[1.5rem] font-bold active:translate-y-[2px] active:border-b-2">
          +
        </button>
      </div>
    </div>
  );
}

// Tela cheia de descanso: contagem regressiva, +15 s e pular.
function TelaDescanso({ duracao, proxima, onFim }) {
  const [restante, setRestante] = useState(duracao);
  const fimRef = useRef(Date.now() + duracao * 1000);

  useEffect(() => {
    const t = setInterval(() => {
      const r = Math.max(0, Math.ceil((fimRef.current - Date.now()) / 1000));
      setRestante(r);
      if (r === 0) {
        clearInterval(t);
        try {
          navigator.vibrate?.([200, 100, 200]);
        } catch {
          /* sem vibração */
        }
        onFim();
      }
    }, 250);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const mais15 = () => {
    fimRef.current += 15000;
    setRestante((r) => r + 15);
  };

  return (
    <div className="fixed inset-0 z-[60] bg-bg flex flex-col items-center justify-center px-6 pop" role="dialog" aria-modal="true" aria-label="Descanso">
      <div className="text-[0.8125rem] font-extrabold tracking-wider uppercase text-muted">Descanse</div>
      <div className="mt-5">
        <ProgressRing pct={(restante / duracao) * 100} size={220} stroke={14}>
          <span className="font-num text-[5rem] leading-none">
            {Math.floor(restante / 60)}:{String(restante % 60).padStart(2, "0")}
          </span>
        </ProgressRing>
      </div>
      <div className="text-[0.9375rem] text-muted mt-6 text-center leading-relaxed">
        Em seguida: <span className="text-ink font-bold">{proxima}</span>
      </div>
      <div className="w-full max-w-[320px] mt-8">
        <OutlineButton onClick={mais15}>+15 segundos</OutlineButton>
        <PrimaryButton onClick={onFim}>Pular descanso</PrimaryButton>
      </div>
    </div>
  );
}

export default function Sessao() {
  const navigate = useNavigate();
  const toast = useToast();
  const { isDemo } = useAuth();
  const { data: treino, loading, refetch } = useTreinoAtribuido();
  const { data: historico } = useHistoricoTreino();
  const { data: pagamentos } = usePagamentos();
  const marcarSerie = useMarcarSerie();
  const concluirExercicio = useConcluirExercicio();
  const reiniciarTreino = useReiniciarTreino();
  const proximoDia = useProximoDia();
  const [verVideo, setVerVideo] = useState(false);
  const [avancando, setAvancando] = useState(false);

  const [locais, setLocais] = useState({}); // "exId:i" -> { reps, carga } feitas nesta sessão
  const [valores, setValores] = useState({}); // ajuste atual { reps, carga } do conjunto em foco
  const [descanso, setDescanso] = useState(null); // { duracao, proxima }
  const [enviando, setEnviando] = useState(false);
  const [reiniciando, setReiniciando] = useState(false);
  const [comemorou, setComemorou] = useState(false);
  const fezAlgo = useRef(false);

  const exercicios = useMemo(() => treino?.treinoHoje?.exercicios || [], [treino]);
  const feita = (ex, i) => !!(ex.series?.[i]?.feita || locais[`${ex.id}:${i}`]);
  const totalSeries = exercicios.reduce((a, e) => a + (e.series?.length || 0), 0);
  const feitas = exercicios.reduce((a, e) => a + (e.series || []).filter((_, i) => feita(e, i)).length, 0);

  const idxEx = exercicios.findIndex((e) => (e.series || []).some((_, i) => !feita(e, i)));
  const ex = idxEx >= 0 ? exercicios[idxEx] : null;
  const idxSerie = ex ? ex.series.findIndex((_, i) => !feita(ex, i)) : -1;
  const serie = ex ? ex.series[idxSerie] : null;
  const terminou = exercicios.length > 0 && idxEx === -1;

  const ultima = ex ? historico?.ultimas?.[ex.nome] : null;
  const sugestao = ex ? historico?.sugestoes?.[ex.nome] : null;

  // Valor inicial de cada série: o que o treino prescreve, senão a carga da última vez.
  const padrao = serie ? { reps: serie.reps ?? 10, carga: serie.carga ?? ultima?.series?.[idxSerie]?.carga ?? null } : null;
  const chave = ex ? `${ex.id}:${idxSerie}` : "";
  useEffect(() => {
    setValores(padrao || {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chave]);

  useEffect(() => {
    if (terminou && fezAlgo.current && !comemorou) {
      setComemorou(true);
      try {
        navigator.vibrate?.([120, 60, 120, 60, 240]);
      } catch {
        /* sem vibração */
      }
    }
  }, [terminou, comemorou]);

  const ajustar = (campo, delta, passo, min) => () =>
    setValores((v) => {
      const atual = v[campo] ?? (campo === "carga" ? 0 : 1);
      const novo = Math.max(min, Math.round((atual + delta * passo) * 100) / 100);
      return { ...v, [campo]: campo === "carga" && novo === 0 ? null : novo };
    });

  const hoje = hojeISO();
  const bloqueado = !isDemo && (pagamentos || []).some((p) => p.status === "pendente" && String(p.data).slice(0, 10) < hoje);

  const feito = async () => {
    if (!ex || enviando) return;
    setEnviando(true);
    try {
      await marcarSerie({ exercicioId: ex.id, serieIndex: idxSerie, reps: valores.reps, carga: valores.carga });
      fezAlgo.current = true;
      setLocais((l) => ({ ...l, [`${ex.id}:${idxSerie}`]: { reps: valores.reps, carga: valores.carga } }));
      try {
        navigator.vibrate?.(30);
      } catch {
        /* sem vibração */
      }

      const ultimaDoExercicio = idxSerie === ex.series.length - 1;
      if (ultimaDoExercicio) await concluirExercicio(ex.id).catch(() => {});
      refetch();

      // Descanso só se ainda houver o que fazer.
      const restaAlgo = feitas + 1 < totalSeries;
      if (restaAlgo) {
        const proximoEx = ultimaDoExercicio ? exercicios[idxEx + 1] : ex;
        const proximaSerie = ultimaDoExercicio ? 1 : idxSerie + 2;
        setDescanso({ duracao: ex.descanso || descansoPadrao(), proxima: ultimaDoExercicio ? `${proximoEx?.nome}, série 1` : `${ex.nome}, série ${proximaSerie}` });
      }
    } catch (err) {
      toast(err.message || "Não foi possível salvar a série.");
    } finally {
      setEnviando(false);
    }
  };

  const pular = async () => {
    if (!ex) return;
    try {
      await concluirExercicio(ex.id);
      setLocais((l) => {
        const novo = { ...l };
        ex.series.forEach((_, i) => (novo[`${ex.id}:${i}`] = novo[`${ex.id}:${i}`] || { reps: null, carga: null, pulou: true }));
        return novo;
      });
      refetch();
    } catch (err) {
      toast(err.message || "Não foi possível pular o exercício.");
    }
  };

  const treinarDeNovo = async () => {
    setReiniciando(true);
    try {
      await reiniciarTreino();
      setLocais({});
      setComemorou(false);
      fezAlgo.current = false;
      await refetch();
    } catch (err) {
      toast(err.message || "Não foi possível reiniciar.");
    } finally {
      setReiniciando(false);
    }
  };

  const dias = treino?.programa?.dias || [];
  const diaAtual = treino?.programa?.diaAtual ?? 0;
  const proximo = dias.length > 1 ? dias[(diaAtual + 1) % dias.length] : null;

  const irParaProximo = async () => {
    setAvancando(true);
    try {
      await proximoDia();
      setLocais({});
      setComemorou(false);
      fezAlgo.current = false;
      await refetch();
    } catch (err) {
      toast(err.message || "Não foi possível abrir o próximo treino.");
    } finally {
      setAvancando(false);
    }
  };

  if (bloqueado) return <BlockedScreen />;

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spinner size={26} color="rgb(var(--c-marca))" />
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
        <PrimaryButton onClick={() => navigate("/aluno")} className="max-w-[260px]">
          Voltar ao início
        </PrimaryButton>
      </div>
    );
  }

  // ---------- Fim: comemoração ----------
  if (terminou) {
    const volume = Object.values(locais).reduce((a, s) => a + (s.reps || 0) * (s.carga || 0), 0);
    const series = Object.values(locais).filter((s) => !s.pulou).length || feitas;
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-6 text-center max-w-[420px] mx-auto">
        {fezAlgo.current && <Confete />}
        <div className="w-24 h-24 rounded-full bg-green text-onGreen flex items-center justify-center pop shadow-glow">
          <IconCheck size={46} color="rgb(var(--c-on-marca))" />
        </div>
        <div className="font-display font-bold text-[1.75rem] mt-6 pop">{fezAlgo.current ? "Treino concluído!" : "Treino de hoje já feito"}</div>
        <div className="text-[0.9375rem] text-muted mt-2 leading-relaxed">{fezAlgo.current ? "Mais um dia entregue. É assim que o resultado aparece." : "Você já fechou todos os exercícios. Quer repetir?"}</div>

        {fezAlgo.current && (
          <div className="grid grid-cols-3 gap-2.5 w-full mt-7">
            {[
              { v: series, r: "séries" },
              { v: Math.round(volume) || "—", r: "kg levantados" },
              { v: `+${XP_POR_TREINO}`, r: "XP" },
            ].map((m) => (
              <div key={m.r} className="rounded-2xl border border-line bg-surface p-3.5 shadow-card">
                <div className="font-num text-[1.75rem] leading-none text-greenText">{m.v}</div>
                <div className="text-[0.75rem] text-muted mt-1.5">{m.r}</div>
              </div>
            ))}
          </div>
        )}

        <div className="w-full mt-8">
          {proximo && (
            <PrimaryButton onClick={irParaProximo} disabled={avancando}>
              {avancando ? <Spinner size={18} color="rgb(var(--c-on-marca))" /> : `Próximo treino: ${String(proximo.nome).split(" · ")[0]}`}
            </PrimaryButton>
          )}
          {proximo ? (
            <OutlineButton onClick={() => navigate("/aluno", { replace: true })}>Voltar ao início</OutlineButton>
          ) : (
            <PrimaryButton onClick={() => navigate("/aluno", { replace: true })}>Voltar ao início</PrimaryButton>
          )}
          <OutlineButton onClick={treinarDeNovo} disabled={reiniciando}>
            {reiniciando ? <Spinner size={16} /> : "Treinar de novo"}
          </OutlineButton>
        </div>
      </div>
    );
  }

  // ---------- Em andamento ----------
  const prescrito = serie ? `${serie.reps ?? "—"} reps${serie.carga ? ` · ${serie.carga} kg` : ""}` : "";

  return (
    <div className="min-h-screen max-w-[420px] mx-auto px-[18px] pt-[calc(1rem+env(safe-area-inset-top))] pb-[calc(1.5rem+env(safe-area-inset-bottom))] flex flex-col page-enter">
      <div className="flex items-center gap-3">
        <button onClick={() => navigate("/aluno")} aria-label="Sair da sessão (o progresso fica salvo)" className="w-11 h-11 -ml-2 flex items-center justify-center text-muted rounded-full flex-shrink-0">
          <IconClose size={22} />
        </button>
        <div className="flex-1">
          <BarraProgresso pct={(feitas / totalSeries) * 100} altura={12} rotulo="Progresso da sessão" />
        </div>
        <div className="text-[0.8125rem] font-bold text-muted w-12 text-right">
          {feitas}/{totalSeries}
        </div>
      </div>

      <div className="mt-6">
        <div className="text-[0.75rem] font-extrabold tracking-wider uppercase text-greenText">
          Exercício {idxEx + 1} de {exercicios.length} · Série {idxSerie + 1} de {ex.series.length}
        </div>
        <h1 className="font-display font-bold text-[1.875rem] leading-tight mt-2">{ex.nome}</h1>
        <div className="text-[0.9375rem] text-muted mt-1.5">Meta: {prescrito}</div>
        {ex.obs && (
          <div className="mt-3 rounded-2xl border-2 border-line bg-surface2 px-4 py-3 text-[0.875rem] leading-relaxed">
            <span className="font-extrabold text-greenText">Recado do treinador: </span>
            {ex.obs}
          </div>
        )}
        {(ex.videoUrl || ex.dica) && (
          <button onClick={() => setVerVideo(true)} className="mt-3 min-h-[44px] inline-flex items-center gap-2 rounded-full border-2 border-green px-4 text-[0.875rem] font-bold text-greenText">
            <IconPlay size={14} color="rgb(var(--c-marca-texto))" filled />
            {ex.videoUrl ? "Ver como fazer" : "Como executar"}
          </button>
        )}
        <div className="flex items-center gap-1.5 mt-3" aria-hidden="true">
          {ex.series.map((_, i) => (
            <span key={i} className={`h-2.5 rounded-full transition-all ${feita(ex, i) ? "w-6 bg-green" : i === idxSerie ? "w-6 bg-greenText/60" : "w-2.5 bg-line"}`} />
          ))}
        </div>
        {sugestao && (
          <div className="mt-3 inline-block rounded-full px-3.5 py-1.5 text-[0.8125rem] font-bold bg-greenDim text-greenText">
            Sugestão: tente {sugestao.cargaSugerida} kg
          </div>
        )}
        {ultima && (
          <div className="text-[0.8125rem] text-muted mt-2">
            Última vez: {ultima.series.map((s) => `${s.reps ?? "—"}${s.carga != null ? `×${s.carga}kg` : ""}`).join(" · ")}
          </div>
        )}
      </div>

      <div className="mt-8 rounded-[24px] border border-line bg-surface p-5 shadow-card">
        <div className="flex gap-4">
          <Contador rotulo="Repetições" valor={valores.reps} unidade="reps" onMenos={ajustar("reps", -1, 1, 1)} onMais={ajustar("reps", 1, 1, 1)} />
          <Contador rotulo="Carga" valor={valores.carga} unidade="kg" placeholder="0" onMenos={ajustar("carga", -1, 2.5, 0)} onMais={ajustar("carga", 1, 2.5, 0)} />
        </div>
      </div>

      <div className="mt-auto pt-8">
        <PrimaryButton onClick={feito} disabled={enviando} className="!min-h-[60px] !text-[1.0625rem]">
          {enviando ? <Spinner size={20} color="rgb(var(--c-on-marca))" /> : <><IconCheck size={20} color="rgb(var(--c-on-marca))" /> Série feita</>}
        </PrimaryButton>
        <button onClick={pular} className="mt-3 w-full min-h-[44px] text-[0.8125rem] font-bold text-muted underline">
          Pular este exercício
        </button>
      </div>

      {verVideo && (
        <Sheet title={ex.nome} onClose={() => setVerVideo(false)}>
          {ex.videoUrl && <VideoExercicio url={ex.videoUrl} titulo={ex.nome} />}
          {ex.dica && <p className="text-[0.9375rem] leading-relaxed mt-4">{ex.dica}</p>}
          {ex.obs && <p className="text-[0.875rem] text-muted leading-relaxed mt-3">Recado do treinador: {ex.obs}</p>}
          <PrimaryButton onClick={() => setVerVideo(false)}>Voltar ao treino</PrimaryButton>
        </Sheet>
      )}

      {descanso && <TelaDescanso duracao={descanso.duracao} proxima={descanso.proxima} onFim={() => setDescanso(null)} />}
    </div>
  );
}
