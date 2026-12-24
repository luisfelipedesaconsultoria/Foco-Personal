import React, { useEffect, useState } from "react";
import { OutlineButton, Spinner } from "./ui";
import { useToast } from "./Toast";
import { montarPix } from "../lib/pix";
import { IconCopy, IconCheck } from "../icons";

const ROTULO_TIPO = { cpf: "CPF", cnpj: "CNPJ", email: "E-mail", telefone: "Telefone", aleatoria: "Chave aleatória" };

// Como pagar por Pix: QR code, "copia e cola" (já com o valor) e a chave. Serve à cobrança do aluno e à assinatura do personal.
//   pix: { chave, tipo?, recebedor, cidade? }   valorCentavos: 0 = o pagador digita o valor   identificador: vai no código para conferir o pagamento
export default function PixPagamento({ pix, valorCentavos, identificador }) {
  const toast = useToast();
  const [qr, setQr] = useState("");
  const [copiado, setCopiado] = useState("");

  const codigo = montarPix({ chave: pix.chave, recebedor: pix.recebedor, cidade: pix.cidade, valorCentavos: valorCentavos || 0, identificador });

  useEffect(() => {
    let ativo = true;
    // A biblioteca de QR só é baixada quando alguém abre esta área.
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

  return (
    <div data-testid="pix-pagamento">
      <div className="mt-4 flex justify-center">
        {qr ? (
          <img src={qr} alt="QR code do Pix" width={220} height={220} className="rounded-controle bg-white p-2" />
        ) : (
          <div className="w-[220px] h-[220px] rounded-controle bg-superficie-2 flex items-center justify-center">
            <Spinner size={22} color="rgb(var(--cor-marca))" />
          </div>
        )}
      </div>

      <div className="f-secao mt-4 mb-1.5"><h2>Pix copia e cola</h2></div>
      <div className="bg-superficie-2 border border-linha rounded-controle p-3 text-legenda break-all max-h-[84px] overflow-y-auto select-all">{codigo}</div>
      <OutlineButton onClick={() => copiar(codigo, "codigo")}>
        {copiado === "codigo" ? <IconCheck size={16} /> : <IconCopy size={16} />} {copiado === "codigo" ? "Copiado" : "Copiar código Pix"}
      </OutlineButton>

      <div className="text-legenda text-texto-2 mt-4 leading-relaxed">
        Ou pague pela chave ({ROTULO_TIPO[pix.tipo] || "Pix"}) de <span className="text-texto font-bold">{pix.recebedor}</span>:
      </div>
      <div className="flex items-center gap-2 mt-1.5">
        <div className="flex-1 bg-superficie-2 border border-linha rounded-controle px-3 py-2.5 text-legenda break-all select-all">{pix.chave}</div>
        <button onClick={() => copiar(pix.chave, "chave")} aria-label="Copiar chave Pix" className="p-2.5 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-controle border border-linha text-marca">
          {copiado === "chave" ? <IconCheck size={16} /> : <IconCopy size={16} />}
        </button>
      </div>
    </div>
  );
}
