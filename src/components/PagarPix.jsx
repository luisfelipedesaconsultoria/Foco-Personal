import React, { useState } from "react";
import { Sheet, PrimaryButton, Spinner } from "./ui";
import { useToast } from "./Toast";
import { useApiPost } from "../hooks/useData";
import PixPagamento from "./PixPagamento";
import { formatBRL, formatDateBR } from "../lib/format";

// Folha "Pagar mensalidade": QR code + copia e cola + chave, e o botão "Já paguei, avisar o treinador"
// que avisa o treinador (ele confere no banco e dá a baixa). Avisar libera o treino por até 48h até a conferência
// (regra do personal). Sem chave Pix cadastrada a folha só tem o aviso: quem pagou por outro meio também precisa avisar.
export default function PagarPix({ cobranca, pix, onClose, onAvisado }) {
  const post = useApiPost();
  const toast = useToast();
  const [avisando, setAvisando] = useState(false);

  const avisar = async () => {
    setAvisando(true);
    try {
      const r = await post("/api/pagamentos?acao=avisar", { id: cobranca.id });
      toast(r?.liberado ? "Aviso enviado. Seu treino está liberado por 2 dias, até seu treinador confirmar." : "Aviso enviado ao seu treinador. Ele confirma o pagamento em breve.", "ok");
      onAvisado();
    } catch (err) {
      toast(err.message || "Não foi possível enviar o aviso.");
    } finally {
      setAvisando(false);
    }
  };

  return (
    <Sheet title="Pagar mensalidade" onClose={onClose}>
      <div className="text-legenda text-texto-2">
        {cobranca.referencia} · vence {formatDateBR(cobranca.data)}
      </div>
      <div className="font-display text-titulo font-bold mt-1">{cobranca.valor ? formatBRL(cobranca.valor) : "Valor combinado com o treinador"}</div>

      {pix && <PixPagamento pix={pix} valorCentavos={cobranca.valor} identificador={String(cobranca.id).replace(/-/g, "")} />}

      {cobranca.avisoRecusadoEm ? (
        <div className="mt-5 text-legenda font-bold text-erro text-center">Seu treinador não encontrou esse pagamento. Fale com ele para conferir.</div>
      ) : cobranca.avisoPagamentoEm ? (
        <div className="mt-5 text-legenda font-bold text-marca text-center">Você já avisou o treinador em {formatDateBR(cobranca.avisoPagamentoEm)}.</div>
      ) : (
        <PrimaryButton onClick={avisar} disabled={avisando} className="mt-5">
          {avisando ? <Spinner size={16} color="rgb(var(--cor-on-marca))" /> : "Já paguei, avisar o treinador"}
        </PrimaryButton>
      )}
    </Sheet>
  );
}
