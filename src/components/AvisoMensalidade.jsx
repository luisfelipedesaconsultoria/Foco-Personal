import React from "react";
import { useNavigate } from "react-router-dom";
import { usePagamentos } from "../hooks/useData";
import { suave } from "../lib/tema";
import { formatDateBR, hojeLocal } from "../lib/format";
import { CORES } from "../lib/cores";

// Faixa da mensalidade no início do aluno: só quando vence em até 7 dias ou já atrasou (A1: o Início mostra o que pede ação). O resto está em Meus pagamentos.
export default function AvisoMensalidade() {
  const navigate = useNavigate();
  const { data: pagamentos } = usePagamentos();
  const hoje = hojeLocal();
  const pendente = (pagamentos || []).filter((p) => p.status === "pendente").sort((a, b) => String(a.data).localeCompare(String(b.data)))[0];
  if (!pendente) return null;
  const venc = String(pendente.data).slice(0, 10);
  const atrasada = venc < hoje;
  if (!atrasada && venc > hojeLocal(7)) return null;
  const cor = atrasada ? CORES.erro : CORES.alerta;
  return (
    <button onClick={() => navigate("/aluno/pagamentos")} className="w-full text-left rounded-cartao p-4 min-h-[44px] toque" style={{ background: suave(cor, 14), boxShadow: `inset 0 0 0 1.5px ${suave(cor, 55)}` }}>
      <div className="text-corpo font-bold" style={{ color: atrasada ? "rgb(var(--cor-erro))" : "rgb(var(--cor-atencao-texto))" }}>
        {atrasada ? "Mensalidade em atraso" : "Mensalidade a vencer"}
      </div>
      <div className="text-apoio text-texto-2 mt-0.5">
        {pendente.referencia} · {atrasada ? "venceu" : "vence"} em {formatDateBR(pendente.data)}. {pendente.avisoPagamentoEm && !pendente.avisoRecusadoEm ? "Você avisou que pagou: aguardando seu treinador conferir." : "Toque para pagar."}
      </div>
    </button>
  );
}
