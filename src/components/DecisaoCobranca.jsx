import React from "react";
import { Sheet, PrimaryButton, Chip } from "./ui";
import { formatBRL, formatDateBR, whatsappUrl } from "../lib/format";
import { PRAZOS_COBRANCA, textoVencimento, textoAcesso, textoCobrado } from "../lib/cobranca";

// A decisão de uma cobrança em aberto: pagar, cobrar de novo ou dar mais prazo. O app já diz o que acontece com o treino do aluno.
export default function DecisaoCobranca({ pendencia: p, telefone, ocupado, onPago, onCobrar, onPrazo, onRecusar, onClose }) {
  const primeiro = String(p.alunoNome || "").split(" ")[0];
  const cobrado = textoCobrado(p);
  const mensagem = `Oi, ${primeiro}! Passando para lembrar da mensalidade de ${p.referencia}, que ${p.grupo === "atrasada" ? "venceu" : "vence"} em ${formatDateBR(p.data)}. Qualquer dúvida é só me chamar.`;
  return (
    <Sheet title={p.alunoNome} onClose={onClose}>
      <div data-testid="decisao-cobranca">
        <div className="text-apoio text-texto-2 -mt-1">{p.referencia}{p.valor ? ` · ${formatBRL(p.valor)}` : ""} · vencimento {formatDateBR(p.data)}</div>
        <div className="mt-3 rounded-cartao bg-superficie-2 px-3.5 py-3 text-apoio leading-relaxed">
          <div className={`font-extrabold ${p.grupo === "atrasada" ? "text-erro" : ""}`}>{textoVencimento(p)}{cobrado ? ` · ${cobrado}` : ""}</div>
          <div className="text-texto-2 mt-1">{textoAcesso(p)}</div>
        </div>
        {p.avisoPagamentoEm && !p.avisoRecusadoEm && <div className="mt-3 text-apoio font-bold text-marca-texto">O aluno avisou que pagou e treina até você conferir (até 2 dias). Confira no Pix e dê baixa.</div>}
        {p.avisoRecusadoEm && <div className="mt-3 text-apoio font-bold text-erro">Você recusou o aviso do aluno. Se o dinheiro chegar, é só marcar como pago.</div>}

        <PrimaryButton onClick={onPago} disabled={ocupado} data-testid="decisao-pago" className="!mt-4">Marcar como pago</PrimaryButton>

        {p.avisoPagamentoEm && !p.avisoRecusadoEm && (
          <button onClick={onRecusar} disabled={ocupado} data-testid="decisao-recusar" className="mt-2.5 min-h-[48px] w-full rounded-cartao border border-linha flex items-center justify-center font-extrabold text-corpo text-erro toque disabled:opacity-50">
            Não recebi o pagamento
          </button>
        )}

        {telefone && (
          <a
            href={whatsappUrl(telefone, mensagem)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onCobrar}
            data-testid="decisao-cobrar"
            className="mt-2.5 min-h-[48px] w-full rounded-cartao border border-linha flex items-center justify-center font-extrabold text-corpo toque"
          >
            Cobrar no WhatsApp
          </a>
        )}

        <div className="mt-5 text-legenda font-bold text-texto-2">Dar mais prazo{p.grupo === "atrasada" ? " (conta a partir de hoje)" : ""}</div>
        <div className="mt-2 flex gap-2 flex-wrap" role="group" aria-label="Dar mais prazo">
          {PRAZOS_COBRANCA.map((d) => (
            <Chip key={d} ativo={false} disabled={ocupado} className="!min-h-[44px]" onClick={() => onPrazo(d)}>{d} dias</Chip>
          ))}
        </div>
      </div>
    </Sheet>
  );
}
