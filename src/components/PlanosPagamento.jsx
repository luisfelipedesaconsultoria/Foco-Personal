import React, { useState } from "react";
import { Card, PrimaryButton, inputCls } from "./ui";
import { useToast } from "./Toast";
import { useApiPost } from "../hooks/useData";
import { formatBRL, reaisParaCentavos, centavosParaCampo } from "../lib/format";

export const PERIODOS = [
  { meses: 1, nome: "Mensal" },
  { meses: 2, nome: "Bimestral" },
  { meses: 3, nome: "Trimestral" },
  { meses: 4, nome: "Quadrimestral" },
  { meses: 6, nome: "Semestral" },
  { meses: 12, nome: "Anual" },
];
export const nomeDoPeriodo = (meses) => (PERIODOS.find((p) => p.meses === meses) || PERIODOS[0]).nome;

// O catálogo de planos do personal: nome, valor (com centavos, ex.: 149,90) e de quantos em quantos meses cobra.
// Depois, na ficha de cada aluno, ele escolhe um desses planos e o valor e o vencimento já ficam combinados.
export default function PlanosPagamento({ treinador }) {
  const post = useApiPost();
  const toast = useToast();
  const [planos, setPlanos] = useState(() => (treinador.planosPagamento || []).map((p) => ({ ...p, valorTexto: centavosParaCampo(p.valor) })));
  const [salvando, setSalvando] = useState(false);
  const [sujo, setSujo] = useState(false);

  const mudar = (i, campo, valor) => {
    setPlanos((l) => l.map((p, j) => (j === i ? { ...p, [campo]: valor } : p)));
    setSujo(true);
  };
  const novo = () => {
    setPlanos((l) => [...l, { id: `n${Date.now().toString(36)}`, nome: "", valorTexto: "", meses: 1, descricao: "", novo: true }]);
    setSujo(true);
  };
  const tirar = (i) => {
    setPlanos((l) => l.filter((_, j) => j !== i));
    setSujo(true);
  };

  const salvar = async () => {
    const lista = [];
    for (const p of planos) {
      const centavos = reaisParaCentavos(p.valorTexto);
      if (p.nome.trim().length < 2) return toast("Dê um nome a cada plano (ex.: Mensal).");
      if (centavos === null || centavos === undefined || centavos <= 0) return toast(`Valor inválido no plano "${p.nome.trim()}". Use o formato 149,90.`);
      lista.push({ id: p.novo ? undefined : p.id, nome: p.nome.trim(), valor: centavos, meses: p.meses, descricao: (p.descricao || "").trim() });
    }
    setSalvando(true);
    try {
      const r = await post("/api/config-treinador", { planosPagamento: lista });
      const salvos = r?.planosPagamento || lista.map((p, i) => ({ ...p, id: planos[i].id }));
      treinador.planosPagamento = salvos;
      setPlanos(salvos.map((p) => ({ ...p, valorTexto: centavosParaCampo(p.valor) })));
      setSujo(false);
      toast("Planos salvos. Escolha o plano de cada aluno na ficha dele, em Cobrança.", "ok");
    } catch (err) {
      toast(err.message || "Não foi possível salvar os planos.");
    } finally {
      setSalvando(false);
    }
  };

  return (
    <div className="grid gap-2.5">
      {planos.length === 0 && (
        <Card className="!p-4">
          <div className="text-[0.8125rem] text-muted leading-relaxed">
            Crie os planos que você oferece (Mensal, Trimestral, Pacote de 12 aulas...). Aceita valores com centavos, como 149,90.
          </div>
        </Card>
      )}
      {planos.map((p, i) => (
        <Card key={p.id} className="!p-4">
          <div className="grid grid-cols-2 gap-2.5">
            <label className="block text-[0.75rem] font-bold text-muted col-span-2">
              Nome do plano
              <input className={inputCls} value={p.nome} maxLength={40} placeholder="Ex.: Trimestral" onChange={(e) => mudar(i, "nome", e.target.value)} aria-label={`Nome do plano ${i + 1}`} />
            </label>
            <label className="block text-[0.75rem] font-bold text-muted">
              Valor (R$)
              <input className={inputCls} inputMode="decimal" placeholder="149,90" value={p.valorTexto} onChange={(e) => mudar(i, "valorTexto", e.target.value)} aria-label={`Valor do plano ${i + 1} em reais`} />
            </label>
            <label className="block text-[0.75rem] font-bold text-muted">
              Cobrar
              <select className={inputCls} value={p.meses} onChange={(e) => mudar(i, "meses", Number(e.target.value))} aria-label={`Periodicidade do plano ${i + 1}`}>
                {PERIODOS.map((x) => (
                  <option key={x.meses} value={x.meses}>
                    {x.meses === 1 ? "Todo mês" : `A cada ${x.meses} meses`}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="flex items-center justify-between mt-2">
            <div className="text-[0.75rem] text-muted">
              {reaisParaCentavos(p.valorTexto) ? `${formatBRL(reaisParaCentavos(p.valorTexto))} · ${nomeDoPeriodo(p.meses).toLowerCase()}` : "Informe o valor"}
            </div>
            <button onClick={() => tirar(i)} className="min-h-[36px] text-[0.8125rem] font-bold text-muted" aria-label={`Remover o plano ${i + 1}`}>
              Remover
            </button>
          </div>
        </Card>
      ))}
      {planos.length < 12 && (
        <button onClick={novo} className="w-full min-h-[48px] rounded-[16px] border border-dashed border-line text-[0.8125rem] font-bold text-greenText">
          + Novo plano de pagamento
        </button>
      )}
      {sujo && <PrimaryButton onClick={salvar} disabled={salvando}>{salvando ? "Salvando…" : "Salvar planos"}</PrimaryButton>}
    </div>
  );
}
