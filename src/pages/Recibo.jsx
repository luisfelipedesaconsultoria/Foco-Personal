import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { apiGet } from "../lib/api";
import { useAuth } from "../hooks/useAuth";
import { Spinner, ErrorState } from "../components/ui";
import { formatBRL, formatDateBR, whatsappUrl } from "../lib/format";
import { IconChevronLeft } from "../icons";

// Recibo de mensalidade paga: o personal gera e manda ao aluno; o aluno também abre os dele.
// "Salvar em PDF" usa a impressão do navegador (a tela fica só com o recibo).
export default function Recibo() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isDemo, role } = useAuth();
  const [recibo, setRecibo] = useState(null);
  const [erro, setErro] = useState("");

  useEffect(() => {
    if (isDemo) {
      setRecibo({ numero: "DEMO0001", alunoNome: "Rebeca Vaz", referencia: "Agosto/2026", vencimento: "2026-08-12", valor: 15000, pagoEm: "2026-08-11T12:00:00Z", treinadorNome: "Luis Felipe", marca: "GO ON Digital Fit" });
      return;
    }
    apiGet(`/api/pagamentos?acao=recibo&id=${encodeURIComponent(id)}`)
      .then((r) => setRecibo(r.recibo))
      .catch((e) => setErro(e.message || "Recibo indisponível."));
  }, [id, isDemo]);

  if (erro) return <div className="px-[18px] pt-6"><ErrorState message={erro} onRetry={() => navigate(-1)} /></div>;
  if (!recibo) return <div className="flex justify-center py-16"><Spinner size={22} color="rgb(var(--c-marca))" /></div>;

  const texto = `Recibo ${recibo.numero}: recebi de ${recibo.alunoNome} ${formatBRL(recibo.valor)} referente a ${recibo.referencia}, em ${formatDateBR(recibo.pagoEm)}. ${recibo.treinadorNome}${recibo.marca ? " · " + recibo.marca : ""}`;

  return (
    <div className="px-[18px] pt-4 pb-6 page-enter">
      <button onClick={() => navigate(-1)} className="nao-imprimir inline-flex items-center gap-1 min-h-[44px] text-[0.8125rem] font-bold text-muted -ml-1">
        <IconChevronLeft size={14} /> Voltar
      </button>
      <div className="rounded-[14px] border border-line bg-surface p-5 shadow-card">
        <div className="text-[0.75rem] uppercase tracking-wider text-muted">{recibo.marca || recibo.treinadorNome}</div>
        <h1 className="font-display text-[1.5rem] font-bold mt-1">Recibo de pagamento</h1>
        <div className="text-[0.8125rem] text-muted">Nº {recibo.numero}</div>
        <div className="font-num text-[2rem] mt-4">{formatBRL(recibo.valor)}</div>
        <dl className="mt-4 space-y-2 text-[0.9375rem]">
          <div className="flex justify-between gap-4"><dt className="text-muted">Pago por</dt><dd className="font-bold text-right">{recibo.alunoNome}</dd></div>
          <div className="flex justify-between gap-4"><dt className="text-muted">Referente a</dt><dd className="font-bold text-right">{recibo.referencia}</dd></div>
          <div className="flex justify-between gap-4"><dt className="text-muted">Vencimento</dt><dd className="font-bold text-right">{formatDateBR(recibo.vencimento)}</dd></div>
          <div className="flex justify-between gap-4"><dt className="text-muted">Pagamento em</dt><dd className="font-bold text-right">{formatDateBR(recibo.pagoEm)}</dd></div>
          <div className="flex justify-between gap-4"><dt className="text-muted">Recebido por</dt><dd className="font-bold text-right">{recibo.treinadorNome}</dd></div>
        </dl>
        <div className="text-[0.75rem] text-muted mt-5 leading-relaxed">Emitido pelo Foco Personal. Este recibo comprova o pagamento da mensalidade acima.</div>
      </div>
      <div className="nao-imprimir mt-4 space-y-2">
        <button onClick={() => window.print()} className="w-full min-h-[52px] rounded-[14px] bg-green text-onGreen font-extrabold text-[0.9375rem]">Salvar em PDF ou imprimir</button>
        {role === "treinador" && (
          <a href={whatsappUrl("", texto)} target="_blank" rel="noopener noreferrer" className="w-full min-h-[52px] rounded-[14px] border-2 border-green text-greenText font-extrabold text-[0.9375rem] flex items-center justify-center">
            Enviar pelo WhatsApp
          </a>
        )}
      </div>
    </div>
  );
}
