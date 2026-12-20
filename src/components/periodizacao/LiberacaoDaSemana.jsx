import React, { useState } from "react";
import { useApiPost } from "../../hooks/useData";
import { useToast } from "../Toast";
import { Chip, PrimaryButton, Recolhe } from "../ui";
import { MODOS } from "../../lib/corridaUi";

const MOTIVO = {
  personal: "Você escolheu liberar cada semana: a próxima está esperando.",
  pico: "A próxima semana é de pico: confira o aluno antes de liberar.",
  prova: "A próxima é a semana da prova: confira o aluno antes de liberar.",
  dor: "O aluno relatou dor no último treino. Veja como ele está antes de liberar.",
  pesado: "Os dois últimos treinos foram muito pesados. Veja como ele está antes de liberar.",
};

// Quem libera as semanas da periodização de musculação: a semana que espera (um toque libera) e a regra deste plano.
export default function LiberacaoDaSemana({ alunoId, per, onMudou }) {
  const post = useApiPost();
  const toast = useToast();
  const [ocupado, setOcupado] = useState(false);
  const modo = (per.liberacao && per.liberacao.modo) || "sistema";
  const agir = async (acao, corpo, msg) => {
    if (ocupado) return;
    setOcupado(true);
    try {
      await post(`/api/treinos-atribuidos?acao=${acao}`, { alunoId, ...corpo });
      toast(msg, "ok");
      if (onMudou) await onMudou();
    } catch (err) {
      toast(err.message || "Não foi possível agora.");
    } finally {
      setOcupado(false);
    }
  };
  return (
    <div className="mt-3" data-testid="liberacao-musculacao">
      {per.aguardando && !per.fim && per.proximaSemana && (
        <div className="rounded-[14px] p-3.5 mb-2" role="status" style={{ background: "rgb(255 176 32 / 0.16)" }} data-testid="semana-segurada">
          <div className="text-[0.875rem] font-bold leading-snug" style={{ color: "rgb(var(--c-atencao-texto))" }}>{MOTIVO[per.motivoAguardo] || MOTIVO.personal}</div>
          <PrimaryButton className="!min-h-[48px]" disabled={ocupado} onClick={() => agir("liberar-semana", { semana: per.proximaSemana }, `Semana ${per.proximaSemana} liberada. O aluno foi avisado.`)} data-testid="liberar-semana">Liberar semana {per.proximaSemana}</PrimaryButton>
        </div>
      )}
      <Recolhe titulo="Quem libera as semanas" resumo={(MODOS.find(([id]) => id === modo) || [])[1] || ""} data-testid="liberacao-modo">
        <div className="space-y-1.5" role="radiogroup" aria-label="Quem libera as semanas">
          {MODOS.map(([id, rotulo, dica]) => (
            <Chip key={id} ativo={modo === id} disabled={ocupado} onClick={() => modo !== id && agir("modo-liberacao", { modo: id }, "Regra de liberação atualizada.")} className="w-full !justify-start text-left !h-auto py-2" data-testid={`liberacao-${id}`}>{rotulo}<span className="block text-[0.75rem] font-normal opacity-80">{dica}</span></Chip>
          ))}
        </div>
      </Recolhe>
    </div>
  );
}
