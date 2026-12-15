import React from "react";
import { useNavigate } from "react-router-dom";
import { usePagamentos } from "../hooks/useData";
import { suave } from "../lib/tema";
import { formatDateBR, hojeISO } from "../lib/format";

// Faixa da mensalidade pendente (a vencer ou em atraso) no início do aluno. Só aparece quando há cobrança.
export default function AvisoMensalidade() {
  const navigate = useNavigate();
  const { data: pagamentos } = usePagamentos();
  const hoje = hojeISO();
  const pendente = (pagamentos || []).filter((p) => p.status === "pendente").sort((a, b) => String(a.data).localeCompare(String(b.data)))[0];
  if (!pendente) return null;
  const atrasada = String(pendente.data).slice(0, 10) < hoje;
  const cor = atrasada ? "#FF7A45" : "#E8A23D";
  return (
    <button onClick={() => navigate("/aluno/pagamentos")} className="w-full text-left rounded-[14px] p-4 min-h-[44px] toque" style={{ background: suave(cor, 14), boxShadow: `inset 0 0 0 1.5px ${suave(cor, 55)}` }}>
      <div className="text-[0.875rem] font-bold" style={{ color: atrasada ? "rgb(var(--c-coral))" : "rgb(var(--c-atencao-texto))" }}>
        {atrasada ? "Mensalidade em atraso" : "Mensalidade a vencer"}
      </div>
      <div className="text-[0.8125rem] text-muted mt-0.5">
        {pendente.referencia} · {atrasada ? "venceu" : "vence"} em {formatDateBR(pendente.data)}. Toque para pagar.
      </div>
    </button>
  );
}
