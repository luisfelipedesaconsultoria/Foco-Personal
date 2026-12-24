import React, { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useCaixa, useAlunos, useApiPost } from "../../hooks/useData";
import { Chip, EmptyState, ErrorState, ListaSkeleton, Sheet, PrimaryButton, inputCls, BotaoPequeno } from "../../components/ui";
import Videos from "./Videos";
import { useToast } from "../../components/Toast";
import { whatsappUrl } from "../../lib/format";
import { destinoDe, metaAviso } from "../../lib/avisos";
import { IconBell, IconChevronRight } from "../../icons";

const ROTULO = { dor_relatada: "Dor no treino", checkin_recebido: "Check-in", pagamento_recebido: "Pagamento", avaliacao_recebida: "Avaliação", mensagem_aluno: "Mensagem", chat_aluno: "Mensagem", video_correcao: "Vídeo para corrigir" };
const quando = (iso) => {
  const h = Math.floor((Date.now() - new Date(iso).getTime()) / 3600000);
  if (h < 1) return "agora";
  if (h < 24) return `${h}h`;
  return `${Math.floor(h / 24)}d`;
};

// Filtros da caixa: um recorte da mesma lista (a conversa, os vídeos para corrigir, check-ins e pagamentos), nunca uma tela nova.
const FILTROS = [
  ["tudo", "Tudo", null],
  ["mensagens", "Mensagens", ["mensagem_aluno", "chat_aluno"]],
  ["videos", "Vídeos para corrigir", null],
  ["checkins", "Check-ins", ["checkin_recebido", "dor_relatada", "avaliacao_recebida"]],
  ["pagamentos", "Pagamentos", ["pagamento_recebido"]],
];

// Receber (primeiro segmento de Mensagens, vídeos e avisos): tudo que o aluno mandou ou fez e espera resposta, em um lugar só.
export default function Caixa() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const filtro = FILTROS.some(([k]) => k === params.get("tipo")) ? params.get("tipo") : "tudo";
  const escolher = (k) => setParams((p) => { const n = new URLSearchParams(p); if (k === "tudo") n.delete("tipo"); else n.set("tipo", k); return n; }, { replace: true });
  const { data, loading, error, refetch, reload } = useCaixa();
  const { data: alunos } = useAlunos();
  const post = useApiPost();
  const toast = useToast();
  const [aberto, setAberto] = useState(null);
  const [resposta, setResposta] = useState("");
  const [enviando, setEnviando] = useState(false);

  const tipos = FILTROS.find(([k]) => k === filtro)?.[2];
  const todos = data?.itens || [];
  const itens = tipos ? todos.filter((n) => tipos.includes(n.tipo)) : todos;
  const aluno = (id) => (alunos || []).find((a) => a.id === id);

  const abrir = (item) => {
    setAberto(item);
    setResposta("");
    if (!item.lido) post("/api/caixa?acao=lidas", { ids: [item.id] }).then(refetch).catch(() => {});
  };

  const responder = async () => {
    setEnviando(true);
    try {
      await post("/api/send-notification", { title: "Resposta do seu personal", body: resposta.trim(), alunoId: aberto.alunoId });
      toast("Resposta enviada ao aluno.", "ok");
      setAberto(null);
    } catch (err) {
      toast(err.message || "Não foi possível enviar.");
    } finally {
      setEnviando(false);
    }
  };

  const destino = (item) => destinoDe("treinador", item);

  return (
    <div className="pb-4" data-testid="receber">
      <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-[18px] px-[18px] pb-1" role="group" aria-label="Filtrar o que chegou">
        {FILTROS.map(([k, rotulo]) => <Chip key={k} ativo={filtro === k} onClick={() => escolher(k)} data-testid={`receber-${k}`}>{rotulo}</Chip>)}
      </div>
      {filtro !== "videos" && (
        <div className="flex items-center justify-between gap-3 mt-3 mb-3">
          <div className="text-apoio text-texto-2">O que seus alunos fizeram nos últimos 30 dias.</div>
          {data?.naoLidos > 0 && (
            <BotaoPequeno onClick={() => post("/api/caixa?acao=lidas", {}).then(refetch)} className="flex-shrink-0">
              Marcar tudo como lido
            </BotaoPequeno>
          )}
        </div>
      )}

      {filtro === "videos" ? (
        <Videos />
      ) : loading ? (
        <ListaSkeleton />
      ) : error && !data ? (
        <ErrorState message={error} onRetry={reload} />
      ) : !itens.length ? (
        <EmptyState icon={IconBell} title={filtro === "tudo" ? "Nada chegou" : "Nada neste filtro"} description="Mensagens, vídeos, check-ins, avaliações e pagamentos informados pelos alunos chegam aqui." />
      ) : (
        <div>
          {itens.map((n) => (
            <button key={n.id} onClick={() => abrir(n)} className="w-full text-left">
              <div className={`f-linha ${n.lido ? "opacity-70" : ""}`}>
                <span className={`w-2.5 h-2.5 rounded-segmento flex-shrink-0 ${n.lido ? "bg-linha" : "bg-marca"}`} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-selo font-extrabold tracking-wide uppercase text-marca-texto">{ROTULO[n.tipo] || "Aviso"}</span>
                    <span className="text-legenda text-texto-2">{quando(n.enviadoEm)}</span>
                  </div>
                  <div className="font-bold text-corpo break-words">{n.titulo}</div>
                  <div className="text-apoio text-texto-2 truncate">{n.corpo}</div>
                </div>
                <IconChevronRight size={15} color="rgb(var(--cor-texto-2))" />
              </div>
            </button>
          ))}
        </div>
      )}

      {aberto && (
        <Sheet title={aberto.titulo} onClose={() => setAberto(null)}>
          <p className="text-corpo leading-relaxed">{aberto.corpo}</p>
          <PrimaryButton onClick={() => { const d = destino(aberto); setAberto(null); navigate(d); }}>{metaAviso(aberto.tipo).acao}</PrimaryButton>
          {aberto.alunoId && (
            <div className="mt-4">
              <div className="text-legenda font-bold uppercase tracking-wide text-texto-2 mb-2">Responder</div>
              <textarea className={`${inputCls} resize-none`} rows={2} placeholder="Sua resposta (o aluno recebe um aviso no app)" aria-label="Resposta ao aluno" value={resposta} onChange={(e) => setResposta(e.target.value)} maxLength={500} />
              <div className="flex gap-2 mt-2">
                <button onClick={responder} disabled={!resposta.trim() || enviando} className="flex-1 min-h-[48px] rounded-cartao bg-marca text-sobre-marca font-extrabold text-corpo disabled:opacity-50">
                  Enviar no app
                </button>
                <a href={whatsappUrl(aluno(aberto.alunoId)?.telefone, resposta.trim() || `Oi, ${String(aluno(aberto.alunoId)?.nome || "").split(" ")[0]}!`)} target="_blank" rel="noopener noreferrer" className="flex-1 min-h-[48px] rounded-cartao border-2 border-marca text-marca-texto font-extrabold text-corpo flex items-center justify-center">
                  WhatsApp
                </a>
              </div>
            </div>
          )}
        </Sheet>
      )}
    </div>
  );
}
