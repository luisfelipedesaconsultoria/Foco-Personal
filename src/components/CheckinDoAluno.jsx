import React from "react";
import { useCheckinDiario } from "../hooks/useData";
import RotinaSemana from "./RotinaSemana";
import ResumoCheckin from "./ResumoCheckin";
import { ultimosDias, quandoFoi } from "../lib/checkinDiario";
import { hojeISO } from "../lib/format";

// Rotina de um aluno, para o personal: os últimos 7 dias de check-in (o que o aluno responde no Início do app e o que o próprio
// personal registra na chegada do atendimento), as leituras do servidor ("sono baixo", "dor repetida", "melhorou") e o último
// check-in com os pontos de atenção.
export default function CheckinDoAluno({ alunoId, nome }) {
  const { data: r } = useCheckinDiario(alunoId);
  if (!r) return null;
  const hoje = hojeISO();
  const ultimo = r.dias.length ? r.dias[r.dias.length - 1] : null;
  const primeiro = String(nome || "o aluno").split(" ")[0];
  return (
    <section data-testid="checkin-do-aluno" className="mt-5 rounded-[18px] bg-surface border border-line p-3.5">
      <RotinaSemana
        semBorda
        quem="personal"
        dias={ultimosDias(hoje)}
        registros={r.dias}
        medias={r.medias}
        leituras={r.leituras}
        periodo="dos últimos 7 dias"
        titulo="Rotina · últimos 7 dias"
        vazio={`${primeiro} ainda não fez check-in. Ele responde pelo Início do app, e você registra a chegada no atendimento.`}
      />
      {ultimo && (
        <div data-testid="rotina-ultimo" className="mt-3 pt-3 border-t border-line">
          <div className="text-[0.75rem] font-extrabold text-muted mb-1">
            Último check-in · {quandoFoi(ultimo.data, hoje)} · {ultimo.origem === "treinador" ? "registrado por você" : `respondido por ${primeiro}`}
          </div>
          <ResumoCheckin checkin={{ ...ultimo, ...(ultimo.habitos || {}) }} />
        </div>
      )}
    </section>
  );
}
