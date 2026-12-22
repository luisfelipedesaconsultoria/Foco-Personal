import React, { useState } from "react";
import { Badge, Card, Chip } from "./ui";
import { useToast } from "./Toast";
import { whatsappUrl } from "../lib/format";
import { suave } from "../lib/tema";
import { formatoDaFicha } from "../lib/formatoAtendimento";

const COR = "rgb(var(--c-atencao-texto))";

function quando(iso) {
  const d = new Date(iso);
  if (!iso || Number.isNaN(d.getTime())) return "";
  return `${d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })} às ${d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`;
}

// Aluno que se cadastrou sozinho (com o seu código) e espera você: escolhe o atendimento e aprova, ou recusa.
// `decidir(alunoId, "aprovar" | "recusar", tipo?)` é quem fala com o servidor.
export default function AprovarAluno({ aluno, decidir, abrirFicha }) {
  const toast = useToast();
  const [tipo, setTipo] = useState(aluno.tipo === "presencial" ? "presencial" : "consultoria");
  const [ocupado, setOcupado] = useState(false);
  const [confirmarRecusa, setConfirmarRecusa] = useState(false);
  const primeiro = String(aluno.nome || "").split(" ")[0];

  const rodar = async (acao, mensagem) => {
    setOcupado(true);
    try {
      await decidir(aluno.id, acao, acao === "aprovar" ? tipo : undefined);
      toast(mensagem, "ok");
    } catch (err) {
      toast(err.message || "Não foi possível concluir.");
      setOcupado(false);
    }
  };

  return (
    <div role="listitem" className="f-linha !block" data-testid="aluno-aguardando">
      <div className="flex items-start justify-between gap-2">
        <div className="font-bold text-[0.9375rem] break-words">{aluno.nome}</div>
        <Badge color={COR} bg={suave(COR, 18)}>Aguardando aprovação</Badge>
      </div>
      <div className="text-[0.8125rem] text-muted mt-1 leading-snug">
        Se cadastrou com o seu código{aluno.criadoEm ? ` · ${quando(aluno.criadoEm)}` : ""}
        {formatoDaFicha(aluno) ? <span data-testid="aluno-pediu"> · escolheu: {formatoDaFicha(aluno).rotulo.toLowerCase()}</span> : null}
      </div>

      <div className="f-secao mt-3 mb-1.5"><h2>Como você vai atender</h2></div>
      <div className="flex gap-2" role="group" aria-label={`Atendimento de ${aluno.nome}`}>
        <Chip ativo={tipo === "consultoria"} onClick={() => setTipo("consultoria")}>Consultoria</Chip>
        <Chip ativo={tipo === "presencial"} onClick={() => setTipo("presencial")}>Presencial</Chip>
      </div>

      {confirmarRecusa ? (
        <div className="mt-3 rounded-[12px] bg-surface2 px-3 py-3">
          <div className="text-[0.8125rem] leading-relaxed">Recusar o cadastro de {primeiro}? Ele não vai conseguir entrar no app.</div>
          <div className="flex gap-2 mt-2.5">
            <button disabled={ocupado} onClick={() => rodar("recusar", `Cadastro de ${primeiro} recusado.`)} className="min-h-[44px] px-4 rounded-[12px] bg-coral text-bg font-extrabold text-[0.8125rem] toque disabled:opacity-60">
              Sim, recusar
            </button>
            <button disabled={ocupado} onClick={() => setConfirmarRecusa(false)} className="min-h-[44px] px-4 rounded-[12px] bg-surface font-bold text-[0.8125rem] toque">
              Voltar
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2 mt-3">
          <button disabled={ocupado} onClick={() => rodar("aprovar", `${primeiro} aprovado. Já pode usar o app.`)} aria-label={`Aprovar ${aluno.nome}`} className="min-h-[44px] px-5 rounded-[12px] bg-green text-onGreen font-extrabold text-[0.8125rem] toque disabled:opacity-60">
            Aprovar
          </button>
          {aluno.telefone && (
            <a href={whatsappUrl(aluno.telefone, `Oi, ${primeiro}! Vi que você se cadastrou no meu app. `)} target="_blank" rel="noopener noreferrer" aria-label={`Chamar ${aluno.nome} no WhatsApp`} className="min-h-[44px] px-4 rounded-[12px] bg-surface2 font-bold text-[0.8125rem] toque flex items-center">
              WhatsApp
            </a>
          )}
          {abrirFicha && (
            <button onClick={abrirFicha} aria-label={`Ver ficha de ${aluno.nome}`} className="min-h-[44px] px-4 rounded-[12px] bg-surface2 font-bold text-[0.8125rem] toque">
              Ver ficha
            </button>
          )}
          <button disabled={ocupado} onClick={() => setConfirmarRecusa(true)} aria-label={`Recusar ${aluno.nome}`} className="f-btn-sm f-btn-s btn-3d min-h-[44px] justify-center">
            Recusar
          </button>
        </div>
      )}
    </div>
  );
}
