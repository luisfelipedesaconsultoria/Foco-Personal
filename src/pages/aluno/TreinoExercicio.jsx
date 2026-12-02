import React, { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useTreinoAtribuido, useMarcarSerie, useConcluirExercicio, useEnviarVideo } from "../../hooks/useData";
import { Card, PrimaryButton, OutlineButton, Spinner } from "../../components/ui";
import { useToast } from "../../components/Toast";
import { IconChevronLeft, IconCheck, IconVideo } from "../../icons";

export default function TreinoExercicio() {
  const { exercicioId } = useParams();
  const navigate = useNavigate();
  const { data: treino, loading, refetch } = useTreinoAtribuido();
  const marcarSerie = useMarcarSerie();
  const concluirExercicio = useConcluirExercicio();
  const enviarVideo = useEnviarVideo();
  const toast = useToast();
  const [enviando, setEnviando] = useState(false);
  const [videoEnviado, setVideoEnviado] = useState(false);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spinner size={24} color="#31E17A" />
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
      await marcarSerie({ exercicioId, serieIndex });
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

  const handleEnviarVideo = async () => {
    setEnviando(true);
    try {
      await enviarVideo(exercicio.nome);
      setVideoEnviado(true);
    } catch (err) {
      toast(err.message || "Não foi possível enviar o vídeo.");
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="px-[18px] pt-6 pb-4 page-enter">
      <button onClick={() => navigate(-1)} className="flex items-center gap-1 text-[12px] text-muted mb-4">
        <IconChevronLeft size={15} /> Voltar
      </button>

      <div className="font-display text-[20px] font-bold">{exercicio.nome}</div>

      <div className="text-[11px] font-bold tracking-wider uppercase text-muted mt-6 mb-2.5">Séries</div>
      <div className="space-y-2">
        {(exercicio.series || []).map((s, i) => (
          <Card key={i} className="!p-3.5 flex items-center justify-between">
            <div className="font-num text-[13px]">
              {s.reps} reps{s.carga ? ` · ${s.carga}kg` : ""}
            </div>
            <button
              onClick={() => handleMarcarSerie(i)}
              disabled={s.feita}
              className={`text-[11.5px] font-bold px-3 py-1.5 rounded-full flex items-center gap-1 ${s.feita ? "text-green" : "bg-green text-[#04140A]"}`}
            >
              {s.feita && <IconCheck size={13} />} {s.feita ? "Feita" : "Marcar"}
            </button>
          </Card>
        ))}
      </div>

      <div className="text-[11px] font-bold tracking-wider uppercase text-muted mt-7 mb-2.5">Revisão de técnica</div>
      <OutlineButton onClick={handleEnviarVideo} disabled={enviando || videoEnviado}>
        {enviando ? <Spinner size={15} /> : <IconVideo size={16} />} {videoEnviado ? "Vídeo enviado" : "Enviar vídeo pra revisão"}
      </OutlineButton>

      {!exercicio.concluido && (
        <PrimaryButton onClick={handleConcluir}>
          <IconCheck size={16} color="#04140A" /> Concluir exercício
        </PrimaryButton>
      )}
    </div>
  );
}
