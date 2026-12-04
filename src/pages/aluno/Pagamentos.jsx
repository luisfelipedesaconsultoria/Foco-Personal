import { useNavigate } from "react-router-dom";
import React, { useState } from "react";
import { usePagamentosAluno } from "../../hooks/useData";
import { Card, Spinner, EmptyState, ErrorState, PrimaryButton, ListaSkeleton } from "../../components/ui";
import PagarPix from "../../components/PagarPix";
import { formatBRL, formatDateBR, hojeISO } from "../../lib/format";
import { IconCard } from "../../icons";

export default function Pagamentos() {
  const navigate = useNavigate();
  const { data, loading, error, refetch, reload } = usePagamentosAluno();
  const [pagando, setPagando] = useState(null);

  const pagamentos = data?.pagamentos;
  const pix = data?.pix;
  const hoje = hojeISO();
  const venceu = (p) => String(p.data).slice(0, 10) < hoje;

  const pendentes = (pagamentos || []).filter((p) => p.status === "pendente");
  const emAtraso = pendentes.find(venceu);
  const aVencer = pendentes.find((p) => !venceu(p));
  const proxima = emAtraso || aVencer; // a cobrança que o aluno precisa pagar agora

  return (
    <div className="px-[18px] pt-6 pb-4 page-enter">
      <div className="font-display text-[1.3125rem] font-bold mb-4">Pagamentos</div>

      <div
        className="rounded-2xl p-[18px] relative overflow-hidden border"
        style={
          emAtraso
            ? { background: "linear-gradient(135deg,rgb(var(--c-surface2)),rgb(var(--c-surface)))", borderColor: "#FF7A45", boxShadow: "0 0 28px rgba(255,122,69,0.22)" }
            : { background: "linear-gradient(135deg,rgb(var(--c-surface2)),rgb(var(--c-surface)))", borderColor: "rgb(var(--c-marca))", boxShadow: "0 0 28px rgb(var(--c-marca) / 0.28)" }
        }
      >
        <div className="text-[0.75rem] font-extrabold tracking-wide" style={{ color: emAtraso ? "#FF7A45" : "rgb(var(--c-marca))" }}>
          STATUS
        </div>
        <div className="font-display text-[1.25rem] font-bold mt-1">{emAtraso ? "Em atraso" : "Em dia"}</div>
        <div className="text-[0.75rem] text-muted mt-1.5">
          {emAtraso
            ? `${emAtraso.referencia} venceu em ${formatDateBR(emAtraso.data)}. Regularize pra manter acesso completo.`
            : aVencer
              ? `${aVencer.referencia} vence em ${formatDateBR(aVencer.data)}${aVencer.valor ? ` · ${formatBRL(aVencer.valor)}` : ""}.`
              : "Sua mensalidade está em dia."}
        </div>
        {proxima &&
          (pix ? (
            <PrimaryButton onClick={() => setPagando(proxima)} className="!mt-4">
              Pagar com Pix
            </PrimaryButton>
          ) : (
            <div className="text-[0.75rem] text-muted mt-3">Seu treinador ainda não cadastrou a chave Pix. Combine a forma de pagamento com ele.</div>
          ))}
      </div>

      <div className="text-[0.75rem] font-bold tracking-wider uppercase text-muted mt-6 mb-2.5">Histórico</div>
      {loading ? (
        <ListaSkeleton />
      ) : error && !pagamentos ? (
        <ErrorState message={error} onRetry={reload} />
      ) : !pagamentos?.length ? (
        <EmptyState icon={IconCard} title="Sem histórico ainda" description="Seus pagamentos aparecem aqui assim que forem registrados." />
      ) : (
        <div className="space-y-2">
          {pagamentos.map((p) => (
            <Card key={p.id} className="!p-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="font-bold text-[0.78125rem]">{p.referencia}</div>
                <div className="text-[0.75rem] text-muted mt-0.5">
                  {formatDateBR(p.data)}
                  {p.valor ? ` · ${formatBRL(p.valor)}` : ""}
                </div>
              </div>
              <div className="text-right flex-shrink-0">
                <span className={`text-[0.75rem] font-extrabold ${p.status === "pago" ? "text-greenText" : venceu(p) ? "text-coral" : "text-[#E8A23D]"}`}>
                  {p.status === "pago" ? "Pago" : venceu(p) ? "Em atraso" : "A vencer"}
                </span>
                {p.status === "pendente" && p.avisoPagamentoEm && <div className="text-[0.75rem] text-muted mt-0.5">Você avisou o pagamento</div>}
                {p.status === "pago" && (
                  <button onClick={() => navigate(`/aluno/recibo/${p.id}`)} className="min-h-[36px] text-[0.75rem] font-bold text-muted underline">
                    Recibo
                  </button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      {pagando && pix && (
        <PagarPix
          cobranca={pagando}
          pix={pix}
          onClose={() => setPagando(null)}
          onAvisado={() => {
            setPagando(null);
            refetch();
          }}
        />
      )}
    </div>
  );
}
