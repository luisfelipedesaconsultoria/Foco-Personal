import React, { useState } from "react";
import { useToast } from "./Toast";
import { whatsappUrl } from "../lib/format";

// Sugestão pronta do sistema para o personal aprovar em um toque: aluno, assunto, o que motivou, o texto que vai ao aluno e as saídas.
// Serve aos avisos de cuidado (aniversário, voltou a treinar...) e ao assistente (acolhimento, retomada, marco, encaixe, dica, ciclo).
//   item: { alunoId, nome, titulo, detalhe, mensagem?, plano?, resumoProposta?, link?: { rotulo, caminho }, rotuloEnviar?, telefone, pushAtivo }
//   agir(acao, item): "enviar" (o app faz), "whatsapp" (só registra a conversa) ou "dispensar"
// Sem `mensagem` (ex.: renovar o ciclo) não há envio: o botão principal abre a tela da ação (`link`).
export default function CartaoSugestao({ item, agir, etiqueta = "aviso de cuidado", abrir }) {
  const toast = useToast();
  const [ocupado, setOcupado] = useState(false);
  const primeiro = String(item.nome).split(" ")[0];
  const rodar = async (acao, mensagem) => {
    setOcupado(true);
    try {
      await agir(acao, item);
      toast(mensagem, "ok");
    } catch (err) {
      toast(err.message || "Não foi possível concluir.");
      setOcupado(false);
    }
  };
  const encaixe = item.tipo === "agenda";
  return (
    <div role="listitem" className="f-linha !block" data-testid={`sugestao-${item.tipo}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="font-bold text-[0.9375rem] break-words">{item.nome}</div>
        <span className="f-selo atn">{item.titulo}</span>
      </div>
      <div className="text-[0.8125rem] text-muted mt-1.5 leading-snug">{item.detalhe}</div>
      {item.plano && (
        <ul className="mt-2 text-[0.8125rem] leading-snug list-disc pl-5 space-y-0.5" aria-label="Plano dos primeiros dias">
          {item.plano.map((linha) => <li key={linha}>{linha}</li>)}
        </ul>
      )}
      {item.resumoProposta && <div className="mt-2 text-[0.8125rem] font-bold" data-testid="proposta-agenda">Horários propostos: {item.resumoProposta}</div>}
      {item.mensagem && <div className="mt-2.5 border-l-[3px] border-green pl-3 py-0.5 text-[0.8125rem] leading-relaxed">{item.mensagem}</div>}
      <div className="flex flex-wrap gap-2 mt-3">
        {item.mensagem && (
          <button disabled={ocupado} onClick={() => rodar("enviar", encaixe ? `Horários de ${primeiro} marcados e aluno avisado.` : `Aviso enviado para ${primeiro}.`)} aria-label={encaixe ? `Encaixar ${item.nome} na agenda e avisar` : `Enviar ${etiqueta} para ${item.nome}`} className="min-h-[44px] px-4 rounded-[12px] bg-green text-onGreen font-extrabold text-[0.8125rem] toque disabled:opacity-60">
            {encaixe ? "Encaixar e avisar" : "Enviar pelo app"}
          </button>
        )}
        {item.link && (
          <button onClick={() => abrir(item.link.caminho)} aria-label={`${item.link.rotulo}: ${item.nome}`} className={`min-h-[44px] px-4 rounded-[12px] font-extrabold text-[0.8125rem] toque ${item.mensagem ? "bg-surface2 font-bold" : "bg-green text-onGreen"}`}>
            {item.link.rotulo}
          </button>
        )}
        {item.mensagem && !encaixe && (
          <a
            href={whatsappUrl(item.telefone, item.mensagem)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => rodar("whatsapp", "Contato registrado.")}
            aria-label={`Enviar pelo WhatsApp para ${item.nome}`}
            className="min-h-[44px] px-4 rounded-[12px] bg-surface2 font-bold text-[0.8125rem] toque flex items-center"
          >
            WhatsApp
          </a>
        )}
        <button disabled={ocupado} onClick={() => rodar("dispensar", "Sugestão dispensada.")} aria-label={`Dispensar sugestão para ${item.nome}`} className="min-h-[44px] px-3 text-[0.8125rem] font-bold text-muted underline disabled:opacity-60">
          Dispensar
        </button>
      </div>
      {item.mensagem && !encaixe && !item.pushAtivo && <div className="text-[0.6875rem] text-muted mt-1.5">Este aluno ainda não ativou os avisos no celular: o aviso fica só no sino do app dele.</div>}
    </div>
  );
}
