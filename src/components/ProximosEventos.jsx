import React from "react";
import { useNavigate } from "react-router-dom";
import { useProximosEventos } from "../hooks/useData";
import { Card } from "./ui";
import { deIso, hojeLocal, horaDe } from "../lib/agendaUi";
import { IconTrophy, IconChevronRight } from "../icons";

// Os eventos que vêm pela frente (corrida, workshop, confraternização...), na tela de início do personal e do aluno.
// O personal marca em Agenda → Marcar → Evento; cada evento também fica no calendário. Sem evento, não aparece nada.
export default function ProximosEventos({ papel = "treinador", limite = 3, className = "" }) {
  const navigate = useNavigate();
  const { data } = useProximosEventos(papel);
  const agora = Date.now();
  const eventos = (data?.eventos || []).filter((e) => Date.parse(e.quando) + (e.duracaoMin || 60) * 60000 >= agora).slice(0, limite);
  if (!eventos.length) return null;
  const hoje = hojeLocal();
  const ir = () => navigate(papel === "treinador" ? "/treinador/agenda" : "/aluno/agenda");
  const quando = (e) => {
    if (e.dia === hoje) return "Hoje";
    const d = deIso(e.dia);
    return d.toLocaleDateString("pt-BR", { weekday: "short" }).replace(".", "");
  };
  return (
    <Card className={`!p-0 overflow-hidden ${className}`} data-testid="proximos-eventos">
      <button onClick={ir} className="w-full flex items-center gap-3 min-h-[56px] px-4 text-left toque">
        <span className="w-10 h-10 rounded-[14px] flex items-center justify-center flex-shrink-0" style={{ background: "#C77DFF26", color: "#C77DFF" }}>
          <IconTrophy size={20} />
        </span>
        <span className="flex-1 min-w-0">
          <span className="block font-bold text-[0.9375rem]">{eventos.length === 1 ? "Próximo evento" : "Próximos eventos"}</span>
          <span className="block text-[0.75rem] text-muted truncate">{papel === "treinador" ? "Marcados na sua agenda para os alunos" : "Do seu personal"}</span>
        </span>
        <IconChevronRight size={16} color="rgb(var(--c-muted))" />
      </button>
      {eventos.map((e) => (
        <button key={e.id} onClick={ir} data-testid="proximo-evento" className="w-full flex items-center gap-3 min-h-[56px] px-4 border-t border-line text-left toque">
          <span className="w-10 flex flex-col items-center flex-shrink-0 leading-none">
            <span className="font-num text-[1.125rem]">{Number(e.dia.slice(8, 10))}</span>
            <span className="text-[0.6875rem] font-extrabold uppercase text-muted mt-1">{deIso(e.dia).toLocaleDateString("pt-BR", { month: "short" }).replace(".", "")}</span>
          </span>
          <span className="flex-1 min-w-0">
            <span className="block font-bold text-[0.875rem] break-words">{e.titulo}</span>
            <span className="block text-[0.75rem] text-muted truncate first-letter:uppercase">{[quando(e), horaDe(e.quando), e.local].filter(Boolean).join(" · ")}</span>
          </span>
        </button>
      ))}
    </Card>
  );
}
