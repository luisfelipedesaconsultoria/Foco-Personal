import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useCaixa, useAlunos, useApiPost } from "../../hooks/useData";
import { Card, EmptyState, ErrorState, ListaSkeleton, Sheet, PrimaryButton, inputCls } from "../../components/ui";
import { useToast } from "../../components/Toast";
import { whatsappUrl } from "../../lib/format";
import { IconBell, IconChevronLeft, IconChevronRight } from "../../icons";

const ROTULO = { dor_relatada: "Dor no treino", checkin_recebido: "Check-in", pagamento_recebido: "Pagamento", avaliacao_recebida: "Avaliação", mensagem_aluno: "Mensagem" };
const quando = (iso) => {
  const h = Math.floor((Date.now() - new Date(iso).getTime()) / 3600000);
  if (h < 1) return "agora";
  if (h < 24) return `${h}h`;
  return `${Math.floor(h / 24)}d`;
};

// Caixa de entrada do personal: tudo que o aluno mandou ou fez e espera resposta, em um lugar só.
export default function Caixa() {
  const navigate = useNavigate();
  const { data, loading, error, refetch, reload } = useCaixa();
  const { data: alunos } = useAlunos();
  const post = useApiPost();
  const toast = useToast();
  const [aberto, setAberto] = useState(null);
  const [resposta, setResposta] = useState("");
  const [enviando, setEnviando] = useState(false);

  const itens = data?.itens || [];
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

  const destino = (item) => (item.tipo === "pagamento_recebido" ? "/treinador/financeiro" : item.alunoId ? `/treinador/alunos/${item.alunoId}` : "/treinador/alunos");

  return (
    <div className="px-[18px] pt-4 pb-4 page-enter">
      <button onClick={() => navigate(-1)} className="inline-flex items-center gap-1 min-h-[44px] text-[0.8125rem] font-bold text-muted -ml-1">
        <IconChevronLeft size={14} /> Voltar
      </button>
      <div className="flex items-center justify-between">
        <div className="font-display text-[1.3125rem] font-bold">Caixa de entrada</div>
        {data?.naoLidos > 0 && (
          <button onClick={() => post("/api/caixa?acao=lidas", {}).then(refetch)} className="min-h-[44px] text-[0.75rem] font-bold text-muted underline">
            Marcar tudo como lido
          </button>
        )}
      </div>
      <div className="text-[0.8125rem] text-muted mb-3">O que seus alunos fizeram nos últimos 30 dias.</div>

      {loading ? (
        <ListaSkeleton />
      ) : error && !data ? (
        <ErrorState message={error} onRetry={reload} />
      ) : !itens.length ? (
        <EmptyState icon={IconBell} title="Caixa vazia" description="Check-ins, avaliações, pagamentos informados e mensagens dos alunos chegam aqui." />
      ) : (
        <div className="space-y-2">
          {itens.map((n) => (
            <button key={n.id} onClick={() => abrir(n)} className="w-full text-left">
              <Card className={`!p-3.5 flex items-center gap-3 ${n.lido ? "opacity-70" : ""}`}>
                <span className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${n.lido ? "bg-line" : "bg-green"}`} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[0.6875rem] font-extrabold tracking-wide uppercase text-greenText">{ROTULO[n.tipo] || "Aviso"}</span>
                    <span className="text-[0.75rem] text-muted">{quando(n.enviadoEm)}</span>
                  </div>
                  <div className="font-bold text-[0.9375rem] truncate">{n.titulo}</div>
                  <div className="text-[0.8125rem] text-muted truncate">{n.corpo}</div>
                </div>
                <IconChevronRight size={15} color="rgb(var(--c-muted))" />
              </Card>
            </button>
          ))}
        </div>
      )}

      {aberto && (
        <Sheet title={aberto.titulo} onClose={() => setAberto(null)}>
          <p className="text-[0.9375rem] leading-relaxed">{aberto.corpo}</p>
          <PrimaryButton onClick={() => { const d = destino(aberto); setAberto(null); navigate(d); }}>{aberto.tipo === "pagamento_recebido" ? "Abrir financeiro" : "Abrir ficha do aluno"}</PrimaryButton>
          {aberto.alunoId && (
            <div className="mt-4">
              <div className="text-[0.75rem] font-bold uppercase tracking-wide text-muted mb-2">Responder</div>
              <textarea className={`${inputCls} resize-none`} rows={2} placeholder="Sua resposta (o aluno recebe um aviso no app)" aria-label="Resposta ao aluno" value={resposta} onChange={(e) => setResposta(e.target.value)} maxLength={500} />
              <div className="flex gap-2 mt-2">
                <button onClick={responder} disabled={!resposta.trim() || enviando} className="flex-1 min-h-[48px] rounded-2xl bg-green text-onGreen font-extrabold text-[0.875rem] disabled:opacity-50">
                  Enviar no app
                </button>
                <a href={whatsappUrl(aluno(aberto.alunoId)?.telefone, resposta.trim() || `Oi, ${String(aluno(aberto.alunoId)?.nome || "").split(" ")[0]}!`)} target="_blank" rel="noopener noreferrer" className="flex-1 min-h-[48px] rounded-2xl border-2 border-green text-greenText font-extrabold text-[0.875rem] flex items-center justify-center">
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
