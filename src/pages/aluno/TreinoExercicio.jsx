import React, { useRef, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useTreinoAtribuido, useMarcarSerie, useConcluirExercicio, useEnviarVideo, useHistoricoTreino, useRevisoesVideo } from "../../hooks/useData";
import { useAuth } from "../../hooks/useAuth";
import Descanso from "../../components/Descanso";
import VideoExercicio from "../../components/VideoExercicio";
import { suave } from "../../lib/tema";
import { uploadVideo, MAX_VIDEO_MB } from "../../lib/uploadVideo";
import { Card, PrimaryButton, OutlineButton, Spinner, Badge } from "../../components/ui";
import { useToast } from "../../components/Toast";
import { IconChevronLeft, IconCheck, IconVideo } from "../../icons";

export default function TreinoExercicio() {
  const { exercicioId } = useParams();
  const navigate = useNavigate();
  const { data: treino, loading, refetch } = useTreinoAtribuido();
  const marcarSerie = useMarcarSerie();
  const concluirExercicio = useConcluirExercicio();
  const enviarVideo = useEnviarVideo();
  const { data: historico } = useHistoricoTreino();
  const { data: revisoes, refetch: refetchRevisoes } = useRevisoesVideo();
  const { isDemo } = useAuth();
  const toast = useToast();
  const arquivoRef = useRef(null);
  const [enviando, setEnviando] = useState(false);
  const [progresso, setProgresso] = useState(0);
  const [inicioDescanso, setInicioDescanso] = useState(0);
  const [videoEnviado, setVideoEnviado] = useState(false);
  // Reps e carga que o aluno digita antes de marcar a série: { [indice]: { reps, carga } }.
  const [valores, setValores] = useState({});

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spinner size={24} color="rgb(var(--c-marca))" />
      </div>
    );
  }

  const exercicio = (treino?.treinoHoje?.exercicios || []).find((e) => e.id === exercicioId);
  if (!exercicio) {
    return (
      <div className="px-[18px] pt-6">
        <div className="text-sm text-muted">Exercício não encontrado.</div>
      </div>
    );
  }

  const handleMarcarSerie = async (serieIndex) => {
    try {
      const v = valores[serieIndex] || {};
      await marcarSerie({ exercicioId, serieIndex, reps: v.reps, carga: v.carga });
      setInicioDescanso(Date.now()); // começa a contar o descanso
      refetch();
    } catch (err) {
      toast(err.message || "Não foi possível marcar a série.");
    }
  };

  const handleConcluir = async () => {
    try {
      await concluirExercicio(exercicioId);
      navigate("/aluno/treino", { replace: true });
    } catch (err) {
      toast(err.message || "Não foi possível concluir o exercício.");
    }
  };

  const handleArquivo = async (e) => {
    const arquivo = e.target.files?.[0];
    e.target.value = "";
    if (!arquivo) return;
    setEnviando(true);
    setProgresso(0);
    try {
      // No modo demonstração não há Storage: só simula o envio.
      const caminho = isDemo ? null : await uploadVideo(arquivo, setProgresso);
      await enviarVideo(exercicio.nome, caminho);
      setVideoEnviado(true);
      toast("Vídeo enviado. Seu treinador vai avaliar a técnica.", "ok");
      refetchRevisoes();
    } catch (err) {
      toast(err.message || "Não foi possível enviar o vídeo.");
    } finally {
      setEnviando(false);
    }
  };

  const minhasRevisoes = (revisoes || []).filter((r) => r.exercicioNome === exercicio.nome).slice(0, 3);
  const ROTULO = { pendente: "Aguardando avaliação", aprovado: "Aprovado", repetir: "Repetir" };
  const COR = { pendente: "#E8A23D", aprovado: "rgb(var(--c-marca))", repetir: "#FF6B6B" };

  const ultima = historico?.ultimas?.[exercicio.nome];
  const sugestao = historico?.sugestoes?.[exercicio.nome];
  const setValor = (i, campo) => (e) => setValores((vs) => ({ ...vs, [i]: { ...vs[i], [campo]: e.target.value } }));
  const campoCls = "w-16 bg-surface border border-line rounded-lg px-2 py-1.5 text-ink text-[0.78125rem] text-center outline-none focus:border-green";

  return (
    <div className="px-[18px] pt-6 pb-4 page-enter">
      <button onClick={() => navigate(-1)} className="flex items-center gap-1 text-[0.75rem] text-muted mb-4">
        <IconChevronLeft size={15} /> Voltar
      </button>

      <div className="font-display text-[1.25rem] font-bold">{exercicio.nome}</div>
      {exercicio.obs && (
        <div className="mt-3 rounded-2xl border-2 border-line bg-surface2 px-4 py-3 text-[0.875rem] leading-relaxed">
          <span className="font-extrabold text-greenText">Recado do treinador: </span>
          {exercicio.obs}
        </div>
      )}
      {exercicio.videoUrl && (
        <div className="mt-4">
          <VideoExercicio url={exercicio.videoUrl} titulo={exercicio.nome} />
        </div>
      )}
      {exercicio.dica && <p className="text-[0.875rem] text-muted leading-relaxed mt-3">{exercicio.dica}</p>}
      {sugestao && (
        <div className="mt-2 inline-block rounded-full px-3 py-1.5 text-[0.75rem] font-bold" style={{ color: "rgb(var(--c-marca))", background: "rgb(var(--c-marca) / 0.14)" }}>
          Sugestão: tente {sugestao.cargaSugerida} kg (você fechou todas as séries com {sugestao.cargaAtual} kg)
        </div>
      )}
      {ultima && (
        <div className="text-[0.75rem] text-muted mt-1.5">
          Última vez ({new Date(ultima.quando).toLocaleDateString("pt-BR")}):{" "}
          {ultima.series.map((s) => `${s.reps ?? "—"}${s.carga != null ? "×" + s.carga + "kg" : " reps"}`).join(" · ")}
        </div>
      )}

      <div className="text-[0.75rem] font-bold tracking-wider uppercase text-muted mt-6 mb-2.5">Séries</div>
      <div className="space-y-2">
        {(exercicio.series || []).map((s, i) => (
          <Card key={i} className="!p-3.5 flex items-center justify-between">
            {s.feita ? (
              <div className="font-num text-[0.8125rem]">
                {s.reps} reps{s.carga ? ` · ${s.carga}kg` : ""}
              </div>
            ) : (
              <div className="flex items-center gap-1.5 text-[0.75rem] text-muted">
                <input className={campoCls} type="number" inputMode="numeric" min="0" max="999" aria-label={`Repetições da série ${i + 1}`} placeholder={String(s.reps ?? "")} value={valores[i]?.reps ?? ""} onChange={setValor(i, "reps")} />
                reps
                <input className={campoCls} type="number" inputMode="decimal" min="0" max="999" aria-label={`Carga da série ${i + 1} em kg`} placeholder={s.carga != null ? String(s.carga) : "kg"} value={valores[i]?.carga ?? ""} onChange={setValor(i, "carga")} />
                kg
              </div>
            )}
            <button
              onClick={() => handleMarcarSerie(i)}
              disabled={s.feita}
              className={`text-[0.75rem] font-bold px-3 py-1.5 rounded-full flex items-center gap-1 ${s.feita ? "text-greenText" : "bg-green text-onGreen"}`}
            >
              {s.feita && <IconCheck size={13} />} {s.feita ? "Feita" : "Marcar"}
            </button>
          </Card>
        ))}
      </div>

      <div className="text-[0.75rem] font-bold tracking-wider uppercase text-muted mt-7 mb-2.5">Revisão de técnica</div>
      <input ref={arquivoRef} type="file" accept="video/*" capture="environment" className="hidden" onChange={handleArquivo} aria-label="Escolher vídeo" />
      <OutlineButton onClick={() => arquivoRef.current?.click()} disabled={enviando}>
        {enviando ? <Spinner size={15} /> : <IconVideo size={16} />}{" "}
        {enviando ? `Enviando… ${progresso}%` : videoEnviado ? "Enviar outro vídeo" : "Gravar ou enviar vídeo"}
      </OutlineButton>
      {enviando && (
        <div className="h-1 bg-line rounded-full overflow-hidden mt-2" role="progressbar" aria-valuenow={progresso} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-full bg-green transition-all" style={{ width: `${progresso}%` }} />
        </div>
      )}
      <div className="text-[0.75rem] text-muted mt-1.5">Vídeo curto, até {MAX_VIDEO_MB} MB. Só o seu treinador assiste.</div>

      {minhasRevisoes.length > 0 && (
        <div className="space-y-2 mt-3">
          {minhasRevisoes.map((r) => (
            <Card key={r.id} className="!p-3">
              <div className="flex items-center justify-between">
                <div className="text-[0.75rem] text-muted">{new Date(r.enviadoEm).toLocaleDateString("pt-BR")}</div>
                <Badge color={COR[r.status]} bg={suave(COR[r.status], 14)}>{ROTULO[r.status]}</Badge>
              </div>
              {r.comentario && <div className="text-[0.75rem] mt-1.5 leading-relaxed">"{r.comentario}"</div>}
            </Card>
          ))}
        </div>
      )}

      {!exercicio.concluido && (
        <PrimaryButton onClick={handleConcluir}>
          <IconCheck size={16} color="rgb(var(--c-on-marca))" /> Concluir exercício
        </PrimaryButton>
      )}
      <Descanso inicio={inicioDescanso} />
    </div>
  );
}
