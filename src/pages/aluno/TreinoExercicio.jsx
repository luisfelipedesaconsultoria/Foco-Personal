import React, { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useTreinoAtribuido, useMarcarSerie, useConcluirExercicio, useEnviarVideo, useHistoricoTreino } from "../../hooks/useData";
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
  const { data: historico } = useHistoricoTreino();
  const toast = useToast();
  const [enviando, setEnviando] = useState(false);
  const [videoEnviado, setVideoEnviado] = useState(false);
  // Reps e carga que o aluno digita antes de marcar a série: { [indice]: { reps, carga } }.
  const [valores, setValores] = useState({});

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
      const v = valores[serieIndex] || {};
      await marcarSerie({ exercicioId, serieIndex, reps: v.reps, carga: v.carga });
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

  const ultima = historico?.[exercicio.nome];
  const setValor = (i, campo) => (e) => setValores((vs) => ({ ...vs, [i]: { ...vs[i], [campo]: e.target.value } }));
  const campoCls = "w-16 bg-[#0C0F0C] border border-line rounded-lg px-2 py-1.5 text-ink text-[12.5px] text-center outline-none focus:border-green";

  return (
    <div className="px-[18px] pt-6 pb-4 page-enter">
      <button onClick={() => navigate(-1)} className="flex items-center gap-1 text-[12px] text-muted mb-4">
        <IconChevronLeft size={15} /> Voltar
      </button>

      <div className="font-display text-[20px] font-bold">{exercicio.nome}</div>
      {ultima && (
        <div className="text-[11.5px] text-muted mt-1.5">
          Última vez ({new Date(ultima.data + "T12:00:00").toLocaleDateString("pt-BR")}):{" "}
          {ultima.series.map((s) => `${s.reps ?? "—"}${s.carga != null ? "×" + s.carga + "kg" : " reps"}`).join(" · ")}
        </div>
      )}

      <div className="text-[11px] font-bold tracking-wider uppercase text-muted mt-6 mb-2.5">Séries</div>
      <div className="space-y-2">
        {(exercicio.series || []).map((s, i) => (
          <Card key={i} className="!p-3.5 flex items-center justify-between">
            {s.feita ? (
              <div className="font-num text-[13px]">
                {s.reps} reps{s.carga ? ` · ${s.carga}kg` : ""}
              </div>
            ) : (
              <div className="flex items-center gap-1.5 text-[11px] text-muted">
                <input className={campoCls} type="number" inputMode="numeric" min="0" max="999" aria-label={`Repetições da série ${i + 1}`} placeholder={String(s.reps ?? "")} value={valores[i]?.reps ?? ""} onChange={setValor(i, "reps")} />
                reps
                <input className={campoCls} type="number" inputMode="decimal" min="0" max="999" aria-label={`Carga da série ${i + 1} em kg`} placeholder={s.carga != null ? String(s.carga) : "kg"} value={valores[i]?.carga ?? ""} onChange={setValor(i, "carga")} />
                kg
              </div>
            )}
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
