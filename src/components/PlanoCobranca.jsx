import React, { useState } from "react";
import { Card, PrimaryButton, inputCls } from "./ui";
import { useApiPost } from "../hooks/useData";
import { useToast } from "./Toast";
import { formatBRL } from "../lib/format";

// Plano de cobrança do aluno: valor combinado, dia do vencimento e se a cobrança do mês é criada
// sozinha (5 dias antes do vencimento). Com isso, "Cobrar" nas ações rápidas já vem com o valor certo.
export default function PlanoCobranca({ aluno, onSalvo }) {
  const post = useApiPost();
  const toast = useToast();
  const [valor, setValor] = useState(aluno.mensalidadeValor != null ? String(aluno.mensalidadeValor / 100).replace(".", ",") : "");
  const [dia, setDia] = useState(aluno.diaVencimento ? String(aluno.diaVencimento) : "");
  const [auto, setAuto] = useState(!!aluno.cobrancaAuto);
  const [salvando, setSalvando] = useState(false);

  const centavos = valor.trim() === "" ? null : Math.round(Number(valor.replace(/\./g, "").replace(",", ".")) * 100);
  const salvar = async () => {
    if (centavos !== null && (!Number.isFinite(centavos) || centavos < 0)) return toast("Valor inválido. Use o formato 150,00.");
    if (dia && (Number(dia) < 1 || Number(dia) > 28)) return toast("O vencimento deve ser um dia de 1 a 28.");
    if (auto && (centavos === null || !dia)) return toast("Para cobrar automaticamente, informe o valor e o dia do vencimento.");
    setSalvando(true);
    try {
      await post("/api/alunos?acao=atualizar", { alunoId: aluno.id, mensalidadeValor: centavos, diaVencimento: dia ? Number(dia) : null, cobrancaAuto: auto });
      toast(auto ? "Plano salvo. A cobrança será criada sozinha todo mês." : "Plano salvo.", "ok");
      onSalvo?.();
    } catch (err) {
      toast(err.message || "Não foi possível salvar o plano.");
    } finally {
      setSalvando(false);
    }
  };

  return (
    <Card className="!p-4">
      <div className="grid grid-cols-2 gap-2.5">
        <label className="block text-[0.75rem] font-bold text-muted">
          Mensalidade (R$)
          <input className={inputCls} inputMode="decimal" placeholder="150,00" value={valor} onChange={(e) => setValor(e.target.value)} aria-label="Valor da mensalidade em reais" />
        </label>
        <label className="block text-[0.75rem] font-bold text-muted">
          Vence todo dia
          <input className={inputCls} inputMode="numeric" placeholder="10" value={dia} onChange={(e) => setDia(e.target.value.replace(/\D/g, "").slice(0, 2))} aria-label="Dia do vencimento" />
        </label>
      </div>
      <div className="flex items-center justify-between gap-4 mt-3">
        <div>
          <div className="font-bold text-[0.875rem]">Cobrar automaticamente</div>
          <div className="text-[0.75rem] text-muted mt-0.5 leading-relaxed">O app cria a cobrança do mês 5 dias antes do vencimento e avisa o aluno.</div>
        </div>
        <button role="switch" aria-checked={auto} aria-label="Cobrar automaticamente" onClick={() => setAuto((v) => !v)} className={`relative w-11 h-6 rounded-full flex-shrink-0 transition-colors ${auto ? "bg-green" : "bg-line"}`}>
          <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white transition-all ${auto ? "left-[22px]" : "left-0.5"}`} />
        </button>
      </div>
      {centavos != null && Number.isFinite(centavos) && <div className="text-[0.75rem] text-muted mt-2">{formatBRL(centavos)}{dia ? ` todo dia ${dia}` : ""}</div>}
      <PrimaryButton onClick={salvar} disabled={salvando}>Salvar plano</PrimaryButton>
    </Card>
  );
}
