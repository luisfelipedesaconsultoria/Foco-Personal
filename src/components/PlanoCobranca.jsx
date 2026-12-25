import { planoServeAoTipo } from "../lib/tipoAluno";
import React, { useState } from "react";
import { Card, PrimaryButton, inputCls } from "./ui";
import { useApiPost } from "../hooks/useData";
import { useToast } from "./Toast";
import { formatBRL, reaisParaCentavos, centavosParaCampo } from "../lib/format";
import { useOutletContext } from "react-router-dom";
import { PERIODOS } from "./PlanosPagamento";

// Plano de cobrança do aluno: valor combinado, dia do vencimento e se a cobrança do mês é criada
// sozinha (5 dias antes do vencimento). Com isso, "Cobrar" nas ações rápidas já vem com o valor certo.
export default function PlanoCobranca({ aluno, onSalvo }) {
  const post = useApiPost();
  const toast = useToast();
  const { treinador } = useOutletContext() || {};
  const catalogo = (treinador?.planosPagamento || []).filter((p) => !p.tipo && planoServeAoTipo(p, aluno.tipo)); // aula avulsa e pacote são vendas (aba Vendas), não plano de cobrança
  const [planoId, setPlanoId] = useState(aluno.planoPagamentoId || "");
  const [meses, setMeses] = useState(aluno.intervaloMeses || 1);
  const [valor, setValor] = useState(centavosParaCampo(aluno.mensalidadeValor));
  const [dia, setDia] = useState(aluno.diaVencimento ? String(aluno.diaVencimento) : "");
  const [auto, setAuto] = useState(!!aluno.cobrancaAuto);
  const [salvando, setSalvando] = useState(false);

  const centavos = reaisParaCentavos(valor);

  // Escolher um plano do catálogo já preenche o valor e a periodicidade (dá para ajustar para este aluno).
  const escolherPlano = (id) => {
    setPlanoId(id);
    const p = catalogo.find((x) => x.id === id);
    if (p) {
      setValor(centavosParaCampo(p.valor));
      setMeses(p.meses);
    }
  };
  const salvar = async () => {
    if (centavos === undefined) return toast("Valor inválido. Use o formato 149,90.");
    if (dia && (Number(dia) < 1 || Number(dia) > 28)) return toast("O vencimento deve ser um dia de 1 a 28.");
    if (auto && (centavos === null || !dia)) return toast("Para cobrar automaticamente, informe o valor e o dia do vencimento.");
    setSalvando(true);
    try {
      await post("/api/alunos?acao=atualizar", { alunoId: aluno.id, mensalidadeValor: centavos, diaVencimento: dia ? Number(dia) : null, cobrancaAuto: auto, planoPagamentoId: planoId || null, intervaloMeses: meses });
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
      {catalogo.length > 0 && (
        <label className="block text-legenda font-bold text-texto-2 mb-2.5">
          Plano de pagamento
          <select className={inputCls} value={planoId} onChange={(e) => escolherPlano(e.target.value)} aria-label="Plano de pagamento do aluno">
            <option value="">Valor combinado (sem plano)</option>
            {catalogo.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nome} · {formatBRL(p.valor)} · {p.meses === 1 ? "todo mês" : `a cada ${p.meses} meses`}
              </option>
            ))}
          </select>
        </label>
      )}
      <div className="grid grid-cols-2 gap-2.5">
        <label className="block text-legenda font-bold text-texto-2">
          {meses > 1 ? "Valor da cobrança (R$)" : "Mensalidade (R$)"}
          <input className={inputCls} inputMode="decimal" placeholder="150,00" value={valor} onChange={(e) => setValor(e.target.value)} aria-label="Valor da mensalidade em reais" />
        </label>
        <label className="block text-legenda font-bold text-texto-2">
          Vence todo dia
          <input className={inputCls} inputMode="numeric" placeholder="10" value={dia} onChange={(e) => setDia(e.target.value.replace(/\D/g, "").slice(0, 2))} aria-label="Dia do vencimento" />
        </label>
      </div>
      <label className="block text-legenda font-bold text-texto-2 mt-2.5">
        Cobrar
        <select className={inputCls} value={meses} onChange={(e) => setMeses(Number(e.target.value))} aria-label="Periodicidade da cobrança">
          {PERIODOS.map((x) => (
            <option key={x.meses} value={x.meses}>
              {x.meses === 1 ? "Todo mês" : `A cada ${x.meses} meses`}
            </option>
          ))}
        </select>
      </label>
      <div className="flex items-center justify-between gap-4 mt-3">
        <div>
          <div className="font-bold text-corpo">Cobrar automaticamente</div>
          <div className="text-legenda text-texto-2 mt-0.5 leading-relaxed">O app cria a cobrança 5 dias antes do vencimento (de cada período do plano) e avisa o aluno.</div>
        </div>
        <button role="switch" aria-checked={auto} aria-label="Cobrar automaticamente" onClick={() => setAuto((v) => !v)} className={`relative w-11 h-6 rounded-full flex-shrink-0 transition-colors ${auto ? "bg-marca" : "bg-linha"}`}>
          <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white transition-all ${auto ? "left-[22px]" : "left-0.5"}`} />
        </button>
      </div>
      {centavos != null && Number.isFinite(centavos) && <div className="text-legenda text-texto-2 mt-2">{formatBRL(centavos)}{meses > 1 ? ` a cada ${meses} meses` : ""}{dia ? ` · vence dia ${dia}` : ""}</div>}
      <PrimaryButton onClick={salvar} disabled={salvando}>Salvar plano</PrimaryButton>
    </Card>
  );
}
