import React, { useEffect, useState } from "react";
import { Sheet, PrimaryButton, OutlineButton, Spinner } from "./ui";
import { useToast } from "./Toast";
import { useApiPost } from "../hooks/useData";
import { montarPix } from "../lib/pix";
import { formatBRL, formatDateBR } from "../lib/format";
import { IconCopy, IconCheck } from "../icons";

const ROTULO_TIPO = { cpf: "CPF", cnpj: "CNPJ", email: "E-mail", telefone: "Telefone", aleatoria: "Chave aleatória" };

// Folha "Pagar com Pix": QR code + copia e cola + chave, e o botão "Já paguei"
// que avisa o treinador (ele confere no banco e dá a baixa).
export default function PagarPix({ cobranca, pix, onClose, onAvisado }) {
  const post = useApiPost();
  const toast = useToast();
  const [qr, setQr] = useState("");
  const [copiado, setCopiado] = useState("");
  const [avisando, setAvisando] = useState(false);

  const codigo = montarPix({
    chave: pix.chave,
    recebedor: pix.recebedor,
    cidade: pix.cidade,
    valorCentavos: cobranca.valor || 0,
    identificador: String(cobranca.id).replace(/-/g, "").slice(0, 25),
  });

  useEffect(() => {
    let ativo = true;
    // A biblioteca de QR só é baixada quando alguém abre esta folha.
    import("qrcode")
      .then((m) => m.toDataURL(codigo, { margin: 1, width: 240, color: { dark: "#000000", light: "#ffffff" } }))
      .then((url) => ativo && setQr(url))
      .catch(() => ativo && setQr(""));
    return () => {
      ativo = false;
    };
  }, [codigo]);

  const copiar = async (texto, qual) => {
    try {
      await navigator.clipboard.writeText(texto);
      setCopiado(qual);
      setTimeout(() => setCopiado(""), 1600);
    } catch {
      toast("Não foi possível copiar. Selecione o texto e copie manualmente.");
    }
  };

  const avisar = async () => {
    setAvisando(true);
    try {
      await post("/api/pagamentos?acao=avisar", { id: cobranca.id });
      toast("Aviso enviado ao seu treinador. Ele confirma o pagamento em breve.", "ok");
      onAvisado();
    } catch (err) {
      toast(err.message || "Não foi possível enviar o aviso.");
    } finally {
      setAvisando(false);
    }
  };

  return (
    <Sheet title="Pagar com Pix" onClose={onClose}>
      <div className="text-[0.75rem] text-muted">
        {cobranca.referencia} · vence {formatDateBR(cobranca.data)}
      </div>
      <div className="font-display text-[1.625rem] font-bold mt-1">{cobranca.valor ? formatBRL(cobranca.valor) : "Valor combinado com o treinador"}</div>

      <div className="mt-4 flex justify-center">
        {qr ? (
          <img src={qr} alt="QR code do Pix" width={220} height={220} className="rounded-xl bg-white p-2" />
        ) : (
          <div className="w-[220px] h-[220px] rounded-xl bg-surface2 flex items-center justify-center">
            <Spinner size={22} color="rgb(var(--c-marca))" />
          </div>
        )}
      </div>

      <div className="text-[0.75rem] font-extrabold tracking-wide uppercase text-muted mt-4 mb-1.5">Pix copia e cola</div>
      <div className="bg-[#0C0F0C] border border-line rounded-xl p-3 text-[0.75rem] break-all max-h-[84px] overflow-y-auto select-all">{codigo}</div>
      <OutlineButton onClick={() => copiar(codigo, "codigo")}>
        {copiado === "codigo" ? <IconCheck size={16} /> : <IconCopy size={16} />} {copiado === "codigo" ? "Copiado" : "Copiar código Pix"}
      </OutlineButton>

      <div className="text-[0.75rem] text-muted mt-4 leading-relaxed">
        Ou pague pela chave ({ROTULO_TIPO[pix.tipo] || "Pix"}) de <span className="text-ink font-bold">{pix.recebedor}</span>:
      </div>
      <div className="flex items-center gap-2 mt-1.5">
        <div className="flex-1 bg-[#0C0F0C] border border-line rounded-xl px-3 py-2.5 text-[0.75rem] break-all select-all">{pix.chave}</div>
        <button onClick={() => copiar(pix.chave, "chave")} aria-label="Copiar chave Pix" className="p-2.5 rounded-xl border border-line text-green">
          {copiado === "chave" ? <IconCheck size={16} /> : <IconCopy size={16} />}
        </button>
      </div>

      {cobranca.avisoPagamentoEm ? (
        <div className="mt-5 text-[0.75rem] font-bold text-green text-center">Você já avisou o treinador em {formatDateBR(cobranca.avisoPagamentoEm)}.</div>
      ) : (
        <PrimaryButton onClick={avisar} disabled={avisando} className="mt-5">
          {avisando ? <Spinner size={16} color="#04140A" /> : "Já paguei, avisar o treinador"}
        </PrimaryButton>
      )}
    </Sheet>
  );
}
