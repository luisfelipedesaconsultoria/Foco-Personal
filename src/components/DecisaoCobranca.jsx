import React from "react";
import { Sheet, PrimaryButton, Chip } from "./ui";
import { formatBRL, formatDateBR, whatsappUrl } from "../lib/format";
import { PRAZOS_COBRANCA, textoVencimento, textoAcesso, textoCobrado } from "../lib/cobranca";

// A decisão de uma cobrança em aberto: pagar, cobrar de novo ou dar mais prazo. O app já diz o que acontece com o treino do aluno.
export default function DecisaoCobranca({ pendencia: p, telefone, ocupado, onPago, onCobrar, onPrazo, onClose }) {
  const primeiro = String(p.alunoNome || "").split(" ")[0];
  const cobrado = textoCobrado(p);
  const mensagem = `Oi, ${primeiro}! Passando para lembrar da mensalidade de ${p.referencia}, que ${p.grupo === "atrasada" ? "venceu" : "vence"} em ${formatDateBR(p.data)}. Qualquer dúvida é só me chamar.`;
  return (
    <Sheet title={p.alunoNome} onClose={onClose}>
      <div data-testid="decisao-cobranca">
        <div className="text-[0.8125rem] text-muted -mt-1">{p.referencia}{p.valor ? ` · ${formatBRL(p.valor)}` : ""} · vencimento {formatDateBR(p.data)}</div>
        <div className="mt-3 rounded-[14px] bg-surface2 px-3.5 py-3 text-[0.8125rem] leading-relaxed">
          <div className={`font-extrabold ${p.grupo === "atrasada" ? "text-coral" : ""}`}>{textoVencimento(p)}{cobrado ? ` · ${cobrado}` : ""}</div>
          <div className="text-muted mt-1">{textoAcesso(p)}</div>
        </div>
        {p.avisoPagamentoEm && <div className="mt-3 text-[0.8125rem] font-bold text-greenText">O aluno avisou que pagou. Confira no Pix e dê baixa.</div>}

        <PrimaryButton onClick={onPago} disabled={ocupado} data-testid="decisao-pago" className="!mt-4">Marcar como pago</PrimaryButton>

        {telefone && (
          <a
            href={whatsappUrl(telefone, mensagem)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onCobrar}
            data-testid="decisao-cobrar"
            className="mt-2.5 min-h-[48px] w-full rounded-[14px] border border-line flex items-center justify-center font-extrabold text-[0.875rem] toque"
          >
            Cobrar no WhatsApp
          </a>
        )}

        <div className="mt-5 text-[0.75rem] font-bold text-muted">Dar mais prazo{p.grupo === "atrasada" ? " (conta a partir de hoje)" : ""}</div>
        <div className="mt-2 flex gap-2 flex-wrap" role="group" aria-label="Dar mais prazo">
          {PRAZOS_COBRANCA.map((d) => (
            <Chip key={d} ativo={false} disabled={ocupado} className="!min-h-[44px]" onClick={() => onPrazo(d)}>{d} dias</Chip>
          ))}
        </div>
      </div>
    </Sheet>
  );
}
