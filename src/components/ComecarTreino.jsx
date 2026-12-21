import React from "react";
import { useNavigate } from "react-router-dom";
import { Sheet, Spinner } from "./ui";
import { useTreinoAtribuido, useCorrida } from "../hooks/useData";
import { ehIOS } from "../lib/pwa";
import { ACOES_ALUNO } from "../lib/navegacao";
import { km } from "../lib/corridaUi";
import { IconDumbbell, IconTimer, IconHeartbeat, IconChevronRight } from "../icons";

// Uma opção da lista: ícone, nome, uma linha de apoio e o caminho. A primeira (a de hoje) ganha a cor de destaque.
function Opcao({ icone: Icone, titulo, sub, destaque, onClick, ...resto }) {
  return (
    <button type="button" onClick={onClick} className={`toque w-full min-h-[64px] rounded-[14px] px-4 flex items-center gap-3 text-left ${destaque ? "bg-green text-onGreen" : "bg-surface2 text-ink"}`} {...resto}>
      <Icone size={22} />
      <span className="flex-1 min-w-0">
        <span className="block font-display font-extrabold text-[1rem] leading-snug break-words">{titulo}</span>
        {sub && <span className={`block text-[0.8125rem] leading-snug mt-0.5 ${destaque ? "opacity-85" : "text-muted"}`}>{sub}</span>}
      </span>
      <IconChevronRight size={16} />
    </button>
  );
}

// "Começar treino": o aluno escolhe aqui o que vai fazer agora, entre o que o personal deixou para ele (musculação, corrida e cardio).
export default function ComecarTreino({ onClose }) {
  const navigate = useNavigate();
  const { data: treino, loading: carregandoTreino } = useTreinoAtribuido();
  const { data: corrida, loading: carregandoCorrida } = useCorrida();
  const ir = (rota) => {
    onClose();
    navigate(rota);
  };

  const exercicios = treino?.treinoHoje?.exercicios || [];
  const sessao = corrida?.ativo ? corrida.hoje || corrida.proxima : null;
  const opcoes = [];
  if (exercicios.length) opcoes.push({ id: "treino", icone: IconDumbbell, titulo: treino.treinoHoje.title, sub: `Musculação · ${exercicios.length} ${exercicios.length === 1 ? "exercício" : "exercícios"}`, rota: ACOES_ALUNO.principal.destino });
  if (corrida?.ativo) opcoes.push({ id: "corrida", icone: IconTimer, titulo: sessao ? sessao.nome : "Registrar uma corrida", sub: sessao ? `Corrida · ${corrida.hoje ? "hoje" : "próxima"} · ${km(sessao.distanciaKm)}` : "Anote a que você fez", rota: "/aluno/corrida" });
  if (!ehIOS()) opcoes.push({ id: "cardio", icone: IconHeartbeat, titulo: "Cardio e aula ao vivo", sub: "Com o monitor de batimentos", rota: "/aluno/cardio" });
  const carregando = carregandoTreino || carregandoCorrida;

  return (
    <Sheet title="Começar treino" onClose={onClose}>
      <div data-testid="comecar-escolha">
        <p className="text-[0.8125rem] text-muted leading-relaxed mb-3">O que você vai fazer agora?</p>
        {carregando && !opcoes.length ? (
          <div className="py-6 flex justify-center"><Spinner size={20} color="rgb(var(--c-marca))" /></div>
        ) : opcoes.length ? (
          <div className="space-y-2.5">
            {opcoes.map((o, i) => <Opcao key={o.id} icone={o.icone} titulo={o.titulo} sub={o.sub} destaque={i === 0} onClick={() => ir(o.rota)} data-testid={`comecar-${o.id}`} />)}
          </div>
        ) : (
          <p className="text-[0.875rem] text-muted leading-relaxed py-3">Seu personal ainda não deixou um treino para hoje. Quando ele atribuir, aparece aqui.</p>
        )}
      </div>
    </Sheet>
  );
}
