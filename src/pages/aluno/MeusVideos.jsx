import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { NoCampo, Titulo } from "../../components/Campo";
import BotaoVoltar from "../../components/BotaoVoltar";
import { Card, Badge, Spinner, EmptyState, ErrorState, ListaSkeleton, TextoDestacado, BotaoPequeno } from "../../components/ui";
import { useToast } from "../../components/Toast";
import { useRevisoesVideo } from "../../hooks/useData";
import { useAuth } from "../../hooks/useAuth";
import { apiGet } from "../../lib/api";
import { suave } from "../../lib/tema";
import { IconVideo, IconPlay } from "../../icons";

// Para o aluno, o mesmo estado que o personal vê em "Vídeos para corrigir", com palavras de quem enviou.
const STATUS = {
  pendente: { rotulo: "Esperando seu personal", cor: "rgb(var(--cor-atencao-texto))" },
  aprovado: { rotulo: "Técnica aprovada", cor: "rgb(var(--cor-marca-texto))" },
  repetir: { rotulo: "Grave de novo", cor: "rgb(var(--cor-erro))" },
};

// Meus vídeos (Evolução): os vídeos de técnica que o aluno mandou, o estado de cada um e o comentário do personal.
// Usa a mesma leitura do personal (/api/revisoes-video); o servidor devolve ao aluno só os dele.
export default function MeusVideos() {
  const navigate = useNavigate();
  const toast = useToast();
  const { isDemo } = useAuth();
  const { data, loading, error, reload } = useRevisoesVideo();
  const [urls, setUrls] = useState({});
  const [abrindo, setAbrindo] = useState(null);
  const lista = data || [];

  const assistir = async (id) => {
    setAbrindo(id);
    try {
      const { url } = await apiGet(`/api/revisoes-video?acao=url&id=${id}`);
      setUrls((u) => ({ ...u, [id]: url }));
    } catch (err) {
      toast(err.message || "Não foi possível abrir o vídeo.");
    } finally {
      setAbrindo(null);
    }
  };

  return (
    <div className="px-[18px] pt-4 pb-4 page-enter" data-testid="meus-videos">
      <NoCampo><BotaoVoltar onClick={() => navigate("/aluno/avaliacao")} sobreCampo>Evolução</BotaoVoltar></NoCampo>
      <Titulo>Meus vídeos</Titulo>
      <TextoDestacado compacto className="mt-0.5" texto={"Os vídeos de técnica que você mandou, e o que seu personal respondeu."} />

      {loading ? (
        <ListaSkeleton />
      ) : error && !data ? (
        <ErrorState message={error} onRetry={reload} />
      ) : !lista.length ? (
        <div className="mt-4">
          <EmptyState
            icon={IconVideo}
            title="Você ainda não mandou vídeos"
            description="Durante o treino, toque em Vídeo no exercício e grave a sua técnica. Seu personal assiste e responde aqui."
            acao={<BotaoPequeno onClick={() => navigate("/aluno/treino")}>Ir para o treino</BotaoPequeno>}
          />
        </div>
      ) : (
        <div className="space-y-2.5 mt-4" role="list" aria-label="Vídeos que você mandou">
          {lista.map((r) => {
            const s = STATUS[r.status] || STATUS.pendente;
            return (
              <Card key={r.id} role="listitem" data-testid="meu-video">
                <div className="flex items-center justify-between gap-2">
                  <div className="font-bold text-apoio min-w-0 truncate">{r.exercicioNome || "Exercício"}</div>
                  <Badge color={s.cor} bg={suave(s.cor, 14)}>{s.rotulo}</Badge>
                </div>
                <div className="text-legenda text-texto-2 mt-1">Enviado em {new Date(r.enviadoEm).toLocaleDateString("pt-BR")}</div>
                {r.comentario && r.status !== "pendente" && (
                  <div className="text-apoio mt-2.5 leading-relaxed"><span className="font-extrabold">Seu personal: </span>{r.comentario}</div>
                )}
                {r.status === "repetir" && !r.comentario && <div className="text-apoio mt-2.5 leading-relaxed">Seu personal pediu para repetir. Grave outro vídeo dentro do treino.</div>}
                {r.temVideo && (
                  urls[r.id] ? (
                    <video src={urls[r.id]} controls playsInline preload="metadata" className="w-full rounded-controle mt-3 bg-black max-h-[360px]" />
                  ) : (
                    <BotaoPequeno onClick={() => assistir(r.id)} disabled={abrindo === r.id} className="mt-3 w-full">
                      {abrindo === r.id ? <Spinner size={14} /> : <IconPlay size={14} />} Assistir meu vídeo
                    </BotaoPequeno>
                  )
                )}
                {!r.temVideo && !isDemo && <div className="text-legenda text-texto-2 mt-2">{r.videoApagado ? "O vídeo foi apagado depois do prazo de guarda. A resposta do seu personal continua aqui." : "Sem arquivo de vídeo neste envio."}</div>}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
