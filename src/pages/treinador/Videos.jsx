import React, { useState } from "react";
import { Titulo } from "../../components/Campo";
import { useRevisoesVideo, useResolverRevisao } from "../../hooks/useData";
import { useAuth } from "../../hooks/useAuth";
import { apiGet } from "../../lib/api";
import { Card, Badge, Spinner, EmptyState, ErrorState, inputCls, ListaSkeleton } from "../../components/ui";
import { useToast } from "../../components/Toast";
import { suave } from "../../lib/tema";
import { IconVideo, IconCheck, IconClose, IconPlay } from "../../icons";

const STATUS_LABEL = { pendente: "Pendente", aprovado: "Aprovado", repetir: "Pedir repetição" };
const STATUS_COLOR = { pendente: "rgb(var(--c-atencao-texto))", aprovado: "rgb(var(--c-marca-texto))", repetir: "rgb(var(--c-coral))" };

export default function Videos() {
  const { data: revisoes, loading, error, refetch, reload } = useRevisoesVideo();
  const resolver = useResolverRevisao();
  const { isDemo } = useAuth();
  const toast = useToast();
  const [resolvendo, setResolvendo] = useState(null);
  const [comentarios, setComentarios] = useState({});
  // { [id]: url } dos vídeos que o treinador abriu; carregando = id em busca do link.
  const [urls, setUrls] = useState({});
  const [carregandoUrl, setCarregandoUrl] = useState(null);

  const handleAssistir = async (id) => {
    setCarregandoUrl(id);
    try {
      const { url } = await apiGet(`/api/revisoes-video?acao=url&id=${id}`);
      setUrls((u) => ({ ...u, [id]: url }));
    } catch (err) {
      toast(err.message || "Não foi possível abrir o vídeo.");
    } finally {
      setCarregandoUrl(null);
    }
  };

  const handleResolver = async (id, status) => {
    setResolvendo(id);
    try {
      await resolver(id, status, (comentarios[id] || "").trim() || undefined);
      toast(status === "aprovado" ? "Aprovado. O aluno foi avisado." : "Pedido de repetição enviado ao aluno.", "ok");
      refetch();
    } catch (err) {
      toast(err.message || "Não foi possível salvar a revisão.");
    } finally {
      setResolvendo(null);
    }
  };

  return (
    <div className="px-[18px] pt-6 pb-4 page-enter">
      <Titulo>Correções</Titulo>
      <div className="text-[0.75rem] text-muted mt-0.5">Vídeos que os alunos mandaram para você corrigir a execução</div>

      {loading ? (
        <ListaSkeleton />
      ) : error && !revisoes ? (
        <ErrorState message={error} onRetry={reload} />
      ) : !revisoes?.length ? (
        <EmptyState icon={IconVideo} title="Nenhuma correção pedida" description="Quando um aluno gravar um exercício e mandar para você, ele aparece aqui para você responder." />
      ) : (
        <div className="space-y-2.5 mt-5">
          {revisoes.map((r) => (
            <Card key={r.id}>
              <div className="flex items-center justify-between">
                <div className="font-bold text-[0.8125rem]">{r.alunoNome || "Aluno"}</div>
                <Badge color={STATUS_COLOR[r.status]} bg={suave(STATUS_COLOR[r.status], 14)}>{STATUS_LABEL[r.status]}</Badge>
              </div>
              <div className="text-[0.75rem] text-muted mt-1">
                {r.exercicioNome || "Exercício não informado"} · {new Date(r.enviadoEm).toLocaleDateString("pt-BR")}
              </div>
              {r.analiseIA && <div className="text-[0.75rem] text-muted mt-1.5 italic">{r.analiseIA}</div>}

              {r.temVideo && (
                urls[r.id] ? (
                  <video src={urls[r.id]} controls playsInline preload="metadata" className="w-full rounded-xl mt-3 bg-black max-h-[360px]" />
                ) : (
                  <button
                    onClick={() => handleAssistir(r.id)}
                    disabled={carregandoUrl === r.id}
                    className="mt-3 w-full flex items-center justify-center gap-2 border border-green text-greenText font-bold text-[0.75rem] py-2.5 rounded-xl disabled:opacity-60"
                  >
                    {carregandoUrl === r.id ? <Spinner size={14} /> : <IconPlay size={14} />} Assistir vídeo
                  </button>
                )
              )}
              {!r.temVideo && !isDemo && <div className="text-[0.75rem] text-muted mt-2">{r.videoApagado ? "O vídeo foi apagado depois do prazo de guarda. O seu retorno continua aqui." : "Sem arquivo de vídeo neste envio."}</div>}

              {r.comentario && r.status !== "pendente" && <div className="text-[0.75rem] mt-2.5 leading-relaxed">Seu retorno: "{r.comentario}"</div>}

              {r.status === "pendente" && (
                <>
                  <textarea
                    className={`${inputCls} resize-none mt-3`}
                    rows={2}
                    maxLength={500}
                    placeholder="Comentário para o aluno (opcional)"
                    aria-label="Comentário para o aluno"
                    value={comentarios[r.id] || ""}
                    onChange={(e) => setComentarios((c) => ({ ...c, [r.id]: e.target.value }))}
                  />
                  <div className="flex gap-2 mt-2.5">
                    <button
                      onClick={() => handleResolver(r.id, "aprovado")}
                      disabled={resolvendo === r.id}
                      className="flex-1 flex items-center justify-center gap-1.5 bg-green text-onGreen font-bold text-[0.75rem] py-2.5 rounded-xl disabled:opacity-60"
                    >
                      <IconCheck size={14} /> Aprovar
                    </button>
                    <button
                      onClick={() => handleResolver(r.id, "repetir")}
                      disabled={resolvendo === r.id}
                      className="flex-1 flex items-center justify-center gap-1.5 border border-line text-ink font-bold text-[0.75rem] py-2.5 rounded-xl disabled:opacity-60"
                    >
                      <IconClose size={14} /> Repetir
                    </button>
                  </div>
                </>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
