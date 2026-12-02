import React, { useState } from "react";
import { useRevisoesVideo, useResolverRevisao } from "../../hooks/useData";
import { Card, Badge, Spinner, EmptyState, ErrorState } from "../../components/ui";
import { useToast } from "../../components/Toast";
import { IconVideo, IconCheck, IconClose } from "../../icons";

const STATUS_LABEL = { pendente: "Pendente", aprovado: "Aprovado", repetir: "Pedir repetição" };
const STATUS_COLOR = { pendente: "#E8A23D", aprovado: "#31E17A", repetir: "#FF6B6B" };

export default function Videos() {
  const { data: revisoes, loading, error, refetch, reload } = useRevisoesVideo();
  const resolver = useResolverRevisao();
  const toast = useToast();
  const [resolvendo, setResolvendo] = useState(null);

  const handleResolver = async (id, status) => {
    setResolvendo(id);
    try {
      await resolver(id, status);
      refetch();
    } catch (err) {
      toast(err.message || "Não foi possível salvar a revisão.");
    } finally {
      setResolvendo(null);
    }
  };

  return (
    <div className="px-[18px] pt-6 pb-4 page-enter">
      <div className="font-display text-[21px] font-bold">Vídeos</div>
      <div className="text-[11.5px] text-muted mt-0.5">Fila de revisão de técnica</div>

      {loading ? (
        <div className="flex justify-center py-10">
          <Spinner size={22} color="#31E17A" />
        </div>
      ) : error && !revisoes ? (
        <ErrorState message={error} onRetry={reload} />
      ) : !revisoes?.length ? (
        <EmptyState icon={IconVideo} title="Nenhum vídeo enviado" description="Vídeos enviados pelos alunos pra revisão de técnica aparecem aqui." />
      ) : (
        <div className="space-y-2.5 mt-5">
          {revisoes.map((r) => (
            <Card key={r.id}>
              <div className="flex items-center justify-between">
                <div className="font-bold text-[13px]">{r.alunoNome || "Aluno"}</div>
                <Badge color={STATUS_COLOR[r.status]} bg={`${STATUS_COLOR[r.status]}22`}>{STATUS_LABEL[r.status]}</Badge>
              </div>
              <div className="text-[11.5px] text-muted mt-1">{r.exercicioNome || "Exercício não informado"}</div>
              {r.analiseIA && <div className="text-[11px] text-muted mt-1.5 italic">{r.analiseIA}</div>}
              {r.status === "pendente" && (
                <div className="flex gap-2 mt-3">
                  <button
                    onClick={() => handleResolver(r.id, "aprovado")}
                    disabled={resolvendo === r.id}
                    className="flex-1 flex items-center justify-center gap-1.5 bg-green text-[#04140A] font-bold text-[11.5px] py-2.5 rounded-xl"
                  >
                    <IconCheck size={14} /> Aprovar
                  </button>
                  <button
                    onClick={() => handleResolver(r.id, "repetir")}
                    disabled={resolvendo === r.id}
                    className="flex-1 flex items-center justify-center gap-1.5 border border-line text-ink font-bold text-[11.5px] py-2.5 rounded-xl"
                  >
                    <IconClose size={14} /> Repetir
                  </button>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
