import React, { useEffect, useState } from "react";
import { Recolhe } from "./ui";
import Complementos, { resumoComplementos } from "./periodizacao/Complementos";
import MetodosAvancados, { resumoMetodos } from "./periodizacao/MetodosAvancados";
import { useComplementosSugeridos, useMetodosSugeridos } from "../hooks/useData";

export const temComplemento = (c) => !!c && !!(c.mobilidade || c.alongamento || c.cardio);

// Mobilidade, alongamento, cardio e métodos avançados ao atribuir um programa solto. Começam desligados (a escolha é do
// personal); o sistema sugere pelo perfil do aluno e o personal aceita com um toque. Os mesmos blocos do assistente de periodização.
//   perfil  do diagnóstico do aluno · complementos / metodos  valores atuais · onComplementos / onMetodos  mudanças
//   onContexto({ regioes, local })  o que o servidor precisa para escolher os exercícios de mobilidade e alongamento
export default function ExtrasDoSistema({ alunoId, perfil, complementos, onComplementos, metodos, onMetodos, onContexto }) {
  const sugerirComplementos = useComplementosSugeridos();
  const sugerirMetodos = useMetodosSugeridos();
  const [sugComp, setSugComp] = useState(null);
  const [sugMet, setSugMet] = useState(null);
  const [mexidoComp, setMexidoComp] = useState(false);

  useEffect(() => {
    if (!perfil) return undefined;
    let vivo = true;
    const base = { objetivo: perfil.objetivo, nivel: perfil.nivel, idade: perfil.idade || undefined, restricoes: perfil.restricoes, pausa: perfil.pausa, modalidade: perfil.modalidade, conservador: perfil.conservador };
    sugerirComplementos({ alunoId, ...base })
      .then((r) => { if (vivo) { setSugComp(r); onContexto?.({ regioes: [...new Set([...(perfil.restricoes || []), ...(r?.regioes || [])])], local: perfil.local }); } })
      .catch(() => vivo && setSugComp(null));
    sugerirMetodos({ ...base, dias: perfil.dias })
      .then((r) => vivo && setSugMet(r))
      .catch(() => vivo && setSugMet(null));
    return () => { vivo = false; };
  }, [perfil, alunoId]); // eslint-disable-line react-hooks/exhaustive-deps

  const mudarComp = (c) => { setMexidoComp(true); onComplementos(c); };
  const usarComp = () => mudarComp({ mobilidade: !!sugComp?.mobilidade, alongamento: sugComp?.alongamento || null, cardio: sugComp?.cardio || null, cardioMin: sugComp?.cardioMin || 10 });
  const usarMet = () => onMetodos({ incluir: !!sugMet?.incluir, metodos: sugMet?.metodos || [], intensidade: sugMet?.intensidade || "moderada" });

  return (
    <div className="mt-3" data-testid="extras-do-sistema">
      <Recolhe titulo="Mobilidade, alongamento e cardio" resumo={resumoComplementos(temComplemento(complementos) ? complementos : null)} semMargem className="!bg-superficie">
        <Complementos valor={complementos} onChange={mudarComp} sugestao={sugComp} onUsarSugestao={usarComp} mexido={mexidoComp} />
      </Recolhe>
      <Recolhe titulo="Métodos avançados" resumo={resumoMetodos(metodos)} className="!bg-superficie">
        <MetodosAvancados valor={metodos} onChange={onMetodos} sugestao={sugMet} onUsarSugestao={usarMet} />
      </Recolhe>
    </div>
  );
}
