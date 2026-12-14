import React, { useState } from "react";
import { Badge, Card, Chip } from "./ui";
import { useToast } from "./Toast";
import { whatsappUrl } from "../lib/format";
import { suave } from "../lib/tema";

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
    <Card role="listitem" className="!p-3.5" data-testid="aluno-aguardando">
      <div className="flex items-start justify-between gap-2">
        <div className="font-bold text-[0.9375rem] break-words">{aluno.nome}</div>
        <Badge color={COR} bg={suave(COR, 18)}>Aguardando aprovação</Badge>
      </div>
      <div className="text-[0.8125rem] text-muted mt-1 leading-snug">
        Se cadastrou com o seu código{aluno.criadoEm ? ` · ${quando(aluno.criadoEm)}` : ""}
      </div>

      <div className="text-[0.75rem] font-extrabold uppercase tracking-wide text-muted mt-3 mb-1.5">Como você vai atender</div>
      <div className="flex gap-2" role="group" aria-label={`Atendimento de ${aluno.nome}`}>
        <Chip ativo={tipo === "consultoria"} onClick={() => setTipo("consultoria")}>Consultoria</Chip>
        <Chip ativo={tipo === "presencial"} onClick={() => setTipo("presencial")}>Presencial</Chip>
      </div>

      {confirmarRecusa ? (
        <div className="mt-3 rounded-xl bg-surface2 px-3 py-3">
          <div className="text-[0.8125rem] leading-relaxed">Recusar o cadastro de {primeiro}? Ele não vai conseguir entrar no app.</div>
          <div className="flex gap-2 mt-2.5">
            <button disabled={ocupado} onClick={() => rodar("recusar", `Cadastro de ${primeiro} recusado.`)} className="min-h-[44px] px-4 rounded-2xl bg-coral text-white font-extrabold text-[0.8125rem] toque disabled:opacity-60">
              Sim, recusar
            </button>
            <button disabled={ocupado} onClick={() => setConfirmarRecusa(false)} className="min-h-[44px] px-4 rounded-2xl bg-surface font-bold text-[0.8125rem] toque">
              Voltar
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2 mt-3">
          <button disabled={ocupado} onClick={() => rodar("aprovar", `${primeiro} aprovado. Já pode usar o app.`)} aria-label={`Aprovar ${aluno.nome}`} className="min-h-[44px] px-5 rounded-2xl bg-green text-onGreen font-extrabold text-[0.8125rem] toque disabled:opacity-60">
            Aprovar
          </button>
          {aluno.telefone && (
            <a href={whatsappUrl(aluno.telefone, `Oi, ${primeiro}! Vi que você se cadastrou no meu app. `)} target="_blank" rel="noopener noreferrer" aria-label={`Chamar ${aluno.nome} no WhatsApp`} className="min-h-[44px] px-4 rounded-2xl bg-surface2 font-bold text-[0.8125rem] toque flex items-center">
              WhatsApp
            </a>
          )}
          {abrirFicha && (
            <button onClick={abrirFicha} aria-label={`Ver ficha de ${aluno.nome}`} className="min-h-[44px] px-4 rounded-2xl bg-surface2 font-bold text-[0.8125rem] toque">
              Ver ficha
            </button>
          )}
          <button disabled={ocupado} onClick={() => setConfirmarRecusa(true)} aria-label={`Recusar ${aluno.nome}`} className="min-h-[44px] px-3 text-[0.8125rem] font-bold text-muted underline">
            Recusar
          </button>
        </div>
      )}
    </Card>
  );
}
