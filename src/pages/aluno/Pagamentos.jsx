import { useNavigate } from "react-router-dom";
import React, { useState } from "react";
import { Titulo } from "../../components/Campo";
import { usePagamentosAluno } from "../../hooks/useData";
import { Card, Spinner, EmptyState, ErrorState, PrimaryButton, ListaSkeleton, TextoDestacado, BotaoPequeno } from "../../components/ui";
import PagarPix from "../../components/PagarPix";
import { formatBRL, formatDateBR, hojeLocal } from "../../lib/format";
import { EVENTO_PAGAMENTO } from "../../lib/bloqueio";
import { IconCard } from "../../icons";

export default function Pagamentos() {
  const navigate = useNavigate();
  const { data, loading, error, refetch, reload } = usePagamentosAluno();
  const [pagando, setPagando] = useState(null);

  const pagamentos = data?.pagamentos;
  const pix = data?.pix;
  const hoje = hojeLocal();
  const venceu = (p) => String(p.data).slice(0, 10) < hoje;

  const pendentes = (pagamentos || []).filter((p) => p.status === "pendente");
  const emAtraso = pendentes.find(venceu);
  const aVencer = pendentes.find((p) => !venceu(p));
  const proxima = emAtraso || aVencer; // a cobrança que o aluno precisa pagar agora

  return (
    <div className="px-[18px] pt-6 pb-4 page-enter">
      <Titulo>Pagamentos</Titulo>

      <div
        className="relative pl-4 py-1"
        style={{ borderLeft: `3px solid ${emAtraso ? "rgb(var(--cor-erro))" : "rgb(var(--cor-marca))"}` }}
      >
        <div className="rotulo-atleta" style={{ color: emAtraso ? "rgb(var(--cor-erro))" : "rgb(var(--cor-marca-texto))" }}>
          Status
        </div>
        <div className="titulo-atleta text-numero-grande mt-1">{emAtraso ? "Em atraso" : "Em dia"}</div>
        <div className="text-legenda text-texto-2 mt-1.5">
          {emAtraso
            ? `${emAtraso.referencia} venceu em ${formatDateBR(emAtraso.data)}. Regularize pra manter acesso completo.`
            : aVencer
              ? `${aVencer.referencia} vence em ${formatDateBR(aVencer.data)}${aVencer.valor ? ` · ${formatBRL(aVencer.valor)}` : ""}.`
              : "Sua mensalidade está em dia."}
        </div>
        {proxima && proxima.avisoRecusadoEm && <TextoDestacado compacto className="mt-3" texto={"Seu treinador não encontrou o pagamento que você avisou. Fale com ele para conferir."} />}
        {proxima && !proxima.avisoRecusadoEm && proxima.avisoPagamentoEm && (
          <TextoDestacado compacto className="mt-3" texto={data?.bloqueio?.aguardando > 0 ? "Você avisou o pagamento. Seu treino está liberado até seu treinador conferir." : "Você avisou o pagamento. Aguardando seu treinador conferir."} />
        )}
        {proxima && !proxima.avisoRecusadoEm && !proxima.avisoPagamentoEm && (
          <>
            <PrimaryButton onClick={() => setPagando(proxima)} className="!mt-4">
              {pix ? "Pagar mensalidade com Pix" : "Pagar mensalidade"}
            </PrimaryButton>
            {!pix && <TextoDestacado compacto className="mt-3" texto={"Seu treinador ainda não cadastrou a chave Pix. Combine a forma de pagamento com ele; quando pagar, é só avisar aqui."} />}
          </>
        )}
      </div>

      <div className="f-secao mt-6 mb-2.5"><h2>Histórico</h2></div>
      {loading ? (
        <ListaSkeleton />
      ) : error && !pagamentos ? (
        <ErrorState message={error} onRetry={reload} />
      ) : !pagamentos?.length ? (
        <EmptyState icon={IconCard} title="Sem histórico ainda" description="Seus pagamentos aparecem aqui assim que forem registrados." />
      ) : (
        <div>
          {pagamentos.map((p) => (
            <div key={p.id} className="f-linha justify-between gap-3">
              <div className="min-w-0">
                <div className="font-bold text-legenda">{p.referencia}</div>
                <div className="text-legenda text-texto-2 mt-0.5">
                  {formatDateBR(p.data)}
                  {p.valor ? ` · ${formatBRL(p.valor)}` : ""}
                </div>
              </div>
              <div className="text-right flex-shrink-0">
                <span className={`text-legenda font-extrabold ${p.status === "pago" ? "text-marca-texto" : venceu(p) ? "text-erro" : "text-alerta"}`}>
                  {p.status === "pago" ? "Pago" : venceu(p) ? "Em atraso" : "A vencer"}
                </span>
                {p.status === "pendente" && p.avisoPagamentoEm && <div className="text-legenda text-texto-2 mt-0.5">Você avisou o pagamento</div>}
                {p.status === "pago" && (
                  <BotaoPequeno onClick={() => navigate(`/aluno/recibo/${p.id}`)} className="flex ml-auto">
                    Recibo
                  </BotaoPequeno>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {pagando && (
        <PagarPix
          cobranca={pagando}
          pix={pix}
          onClose={() => setPagando(null)}
          onAvisado={() => {
            setPagando(null);
            refetch();
            window.dispatchEvent(new Event(EVENTO_PAGAMENTO));
          }}
        />
      )}
    </div>
  );
}
