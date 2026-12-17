import React from "react";
import { Link } from "react-router-dom";
import { suave } from "../lib/tema";

// Aviso curto quando o PAR-Q do aluno tem alerta e a liberação médica ainda não foi registrada. Some sozinho quando o
// personal registra. `travado`: a regra "exigir liberação" está ligada, então a periodização fica bloqueada.
//   saude  o que o servidor devolve (useSaude); sem ficha ou sem pendência, não mostra nada
export default function AvisoSaude({ saude, alunoId, nome, travado = false, className = "" }) {
  if (!saude || !saude.exigeLiberacao) return null;
  const primeiro = String(nome || "o aluno").split(" ")[0];
  const cor = "rgb(var(--c-atencao-texto))";
  return (
    <div role="status" data-testid="aviso-saude" className={`rounded-[12px] p-3 text-[0.8125rem] leading-relaxed ${className}`} style={{ background: suave(cor, 14), border: `1px solid ${suave(cor, 40)}` }}>
      <div className="font-bold" style={{ color: cor }}>{travado ? "Periodização bloqueada" : "Atenção à saúde"}</div>
      <div className="mt-0.5">
        O PAR-Q de {primeiro} tem alerta e a liberação médica ainda não foi registrada.
        {travado ? " Você ligou a regra que exige a liberação antes de periodizar." : " Considere pedir liberação antes de intensificar o treino."}
      </div>
      <Link to={`/treinador/alunos/${alunoId}?saude=1`} className="inline-flex items-center min-h-[44px] font-bold underline" style={{ color: cor }}>Abrir a ficha de saúde</Link>
    </div>
  );
}
