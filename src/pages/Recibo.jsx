import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { apiGet } from "../lib/api";
import { useAuth } from "../hooks/useAuth";
import { Spinner, ErrorState } from "../components/ui";
import { formatBRL, formatDateBR, whatsappUrl } from "../lib/format";
import BotaoVoltar from "../components/BotaoVoltar";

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
      setRecibo({ numero: "DEMO0001", alunoNome: "Rebeca Vaz", referencia: "Agosto/2026", vencimento: "2026-08-12", valor: 15000, pagoEm: "2026-08-11T12:00:00Z", treinadorNome: "Marcos Teixeira", marca: "Studio Vértice" });
      return;
    }
    apiGet(`/api/pagamentos?acao=recibo&id=${encodeURIComponent(id)}`)
      .then((r) => setRecibo(r.recibo))
      .catch((e) => setErro(e.message || "Recibo indisponível."));
  }, [id, isDemo]);

  if (erro) return <div className="px-[18px] pt-6"><ErrorState message={erro} onRetry={() => navigate(-1)} /></div>;
  if (!recibo) return <div className="flex justify-center py-16"><Spinner size={22} color="rgb(var(--cor-marca))" /></div>;

  const texto = `Recibo ${recibo.numero}: recebi de ${recibo.alunoNome} ${formatBRL(recibo.valor)} referente a ${recibo.referencia}, em ${formatDateBR(recibo.pagoEm)}. ${recibo.treinadorNome}${recibo.marca ? " · " + recibo.marca : ""}`;

  return (
    <div className="px-[18px] pt-4 pb-6 page-enter">
      <BotaoVoltar onClick={() => navigate(-1)} className="nao-imprimir">Voltar</BotaoVoltar>
      <div className="rounded-cartao border border-linha bg-superficie p-5">
        <div className="text-legenda uppercase tracking-wider text-texto-2">{recibo.marca || recibo.treinadorNome}</div>
        <h1 className="font-display text-titulo font-bold mt-1">Recibo de pagamento</h1>
        <div className="text-apoio text-texto-2">Nº {recibo.numero}</div>
        <div className="font-num text-numero-grande mt-4">{formatBRL(recibo.valor)}</div>
        <dl className="mt-4 space-y-2 text-corpo">
          <div className="flex justify-between gap-4"><dt className="text-texto-2">Pago por</dt><dd className="font-bold text-right">{recibo.alunoNome}</dd></div>
          <div className="flex justify-between gap-4"><dt className="text-texto-2">Referente a</dt><dd className="font-bold text-right">{recibo.referencia}</dd></div>
          <div className="flex justify-between gap-4"><dt className="text-texto-2">Vencimento</dt><dd className="font-bold text-right">{formatDateBR(recibo.vencimento)}</dd></div>
          <div className="flex justify-between gap-4"><dt className="text-texto-2">Pagamento em</dt><dd className="font-bold text-right">{formatDateBR(recibo.pagoEm)}</dd></div>
          <div className="flex justify-between gap-4"><dt className="text-texto-2">Recebido por</dt><dd className="font-bold text-right">{recibo.treinadorNome}</dd></div>
        </dl>
        <div className="text-legenda text-texto-2 mt-5 leading-relaxed">Emitido pelo Foco Personal. Este recibo comprova o pagamento da mensalidade acima.</div>
      </div>
      <div className="nao-imprimir mt-4 space-y-2">
        <button onClick={() => window.print()} className="w-full min-h-[52px] rounded-cartao bg-marca text-sobre-marca font-extrabold text-corpo">Salvar em PDF ou imprimir</button>
        {role === "treinador" && (
          <a href={whatsappUrl("", texto)} target="_blank" rel="noopener noreferrer" className="w-full min-h-[52px] rounded-cartao border-2 border-marca text-marca-texto font-extrabold text-corpo flex items-center justify-center">
            Enviar pelo WhatsApp
          </a>
        )}
      </div>
    </div>
  );
}
