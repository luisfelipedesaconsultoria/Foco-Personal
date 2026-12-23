import React, { useState } from "react";
import { Card, PrimaryButton, inputCls } from "./ui";
import Interruptor from "./Interruptor";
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

// Planos recorrentes não têm `tipo`; aula avulsa e pacote de aulas são produtos que o personal vende uma vez (aba Vendas).
const TIPOS = [["", "Plano com cobrança recorrente"], ["aula", "Aula avulsa"], ["pacote", "Pacote de aulas"]];

// O catálogo de planos do personal: nome, valor (com centavos, ex.: 149,90) e de quantos em quantos meses cobra.
// Depois, na ficha de cada aluno, ele escolhe um desses planos e o valor e o vencimento já ficam combinados.
// Aula avulsa e pacote de aulas ficam aqui também: o valor é o da hora de aula, e a quantidade escolhida na venda gera o total.
export default function PlanosPagamento({ treinador }) {
  const post = useApiPost();
  const toast = useToast();
  const [planos, setPlanos] = useState(() => (treinador.planosPagamento || []).map((p) => ({ ...p, tipo: p.tipo || "", valorTexto: centavosParaCampo(p.valor), validadeTexto: p.validadeDias ? String(p.validadeDias) : "" })));
  const [salvando, setSalvando] = useState(false);
  const [sujo, setSujo] = useState(false);
  const [vendas, setVendas] = useState(treinador.vendasAtivas !== false);

  const mudar = (i, campo, valor) => {
    setPlanos((l) => l.map((p, j) => (j === i ? { ...p, [campo]: valor } : p)));
    setSujo(true);
  };
  const novo = () => {
    setPlanos((l) => [...l, { id: `n${Date.now().toString(36)}`, nome: "", tipo: "", valorTexto: "", validadeTexto: "", meses: 1, descricao: "", novo: true }]);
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
      lista.push({ id: p.novo ? undefined : p.id, nome: p.nome.trim(), valor: centavos, meses: p.tipo ? 1 : p.meses, descricao: (p.descricao || "").trim(), ...(p.tipo ? { tipo: p.tipo } : {}), ...(p.tipo === "pacote" && p.validadeTexto ? { validadeDias: p.validadeTexto } : {}) });
    }
    setSalvando(true);
    try {
      const r = await post("/api/config-treinador", { planosPagamento: lista });
      const salvos = r?.planosPagamento || lista.map((p, i) => ({ ...p, id: planos[i].id }));
      treinador.planosPagamento = salvos;
      setPlanos(salvos.map((p) => ({ ...p, tipo: p.tipo || "", valorTexto: centavosParaCampo(p.valor), validadeTexto: p.validadeDias ? String(p.validadeDias) : "" })));
      setSujo(false);
      toast("Planos salvos. Escolha o plano de cada aluno na ficha dele, em Cobrança.", "ok");
    } catch (err) {
      toast(err.message || "Não foi possível salvar os planos.");
    } finally {
      setSalvando(false);
    }
  };

  const alternarVendas = async () => {
    const novoValor = !vendas;
    setVendas(novoValor);
    try {
      await post("/api/config-treinador", { vendasAtivas: novoValor });
      treinador.vendasAtivas = novoValor;
      toast(novoValor ? "Vendas avulsas ligadas." : "Vendas avulsas desligadas. O que você já vendeu continua guardado.", "ok");
    } catch (err) {
      setVendas(!novoValor);
      toast(err.message || "Não foi possível mudar agora.");
    }
  };

  const resumo = (p) => {
    const centavos = reaisParaCentavos(p.valorTexto);
    if (!centavos) return "Informe o valor";
    if (p.tipo === "aula") return `${formatBRL(centavos)} por aula`;
    if (p.tipo === "pacote") return `${formatBRL(centavos)} a hora · a quantidade é escolhida na venda`;
    return `${formatBRL(centavos)} · ${nomeDoPeriodo(p.meses).toLowerCase()}`;
  };

  return (
    <div className="grid gap-2.5">
      {planos.length === 0 && (
        <Card className="!p-4">
          <div className="text-[0.8125rem] text-muted leading-relaxed">
            Crie os planos que você oferece (Mensal, Trimestral...) e os produtos avulsos (aula avulsa, pacote de aulas). Aceita valores com centavos, como 149,90.
          </div>
        </Card>
      )}
      {planos.map((p, i) => (
        <Card key={p.id} className="!p-4" data-testid="plano-linha">
          <div className="grid grid-cols-2 gap-2.5">
            <label className="block text-[0.75rem] font-bold text-muted col-span-2">
              Tipo
              <select className={inputCls} value={p.tipo} onChange={(e) => mudar(i, "tipo", e.target.value)} aria-label={`Tipo do plano ${i + 1}`} data-testid="plano-tipo">
                {TIPOS.map(([v, r]) => <option key={v} value={v}>{r}</option>)}
              </select>
            </label>
            <label className="block text-[0.75rem] font-bold text-muted col-span-2">
              Nome do plano
              <input className={inputCls} value={p.nome} maxLength={40} placeholder={p.tipo === "aula" ? "Ex.: Aula avulsa" : p.tipo === "pacote" ? "Ex.: Pacote de aulas" : "Ex.: Trimestral"} onChange={(e) => mudar(i, "nome", e.target.value)} aria-label={`Nome do plano ${i + 1}`} />
            </label>
            <label className="block text-[0.75rem] font-bold text-muted">
              {p.tipo === "aula" ? "Valor da aula (R$)" : p.tipo === "pacote" ? "Valor da hora (R$)" : "Valor (R$)"}
              <input className={inputCls} inputMode="decimal" placeholder="149,90" value={p.valorTexto} onChange={(e) => mudar(i, "valorTexto", e.target.value)} aria-label={`Valor do plano ${i + 1} em reais`} />
            </label>
            {!p.tipo && (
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
            )}
            {p.tipo === "pacote" && (
              <label className="block text-[0.75rem] font-bold text-muted">
                Validade (dias)
                <input className={inputCls} inputMode="numeric" placeholder="Ex.: 90" value={p.validadeTexto} onChange={(e) => mudar(i, "validadeTexto", e.target.value.replace(/\D/g, "").slice(0, 3))} aria-label={`Validade do pacote ${i + 1} em dias`} />
              </label>
            )}
          </div>
          <div className="flex items-center justify-between mt-2 gap-3">
            <div className="text-[0.75rem] text-muted">{resumo(p)}</div>
            <button onClick={() => tirar(i)} className="f-btn-sm f-btn-s btn-3d justify-center flex-shrink-0" aria-label={`Remover o plano ${i + 1}`}>
              Remover
            </button>
          </div>
        </Card>
      ))}
      {planos.length < 12 && (
        <button onClick={novo} className="w-full min-h-[48px] rounded-[14px] border border-dashed border-line text-[0.8125rem] font-bold text-greenText">
          + Novo plano
        </button>
      )}
      {sujo && <PrimaryButton onClick={salvar} disabled={salvando}>{salvando ? "Salvando…" : "Salvar planos"}</PrimaryButton>}

      <Card className="!p-4 mt-1" data-testid="planos-vendas-regra">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="font-bold text-[0.875rem]">Vender aulas avulsas e pacotes</div>
            <div className="text-[0.75rem] text-muted mt-0.5 leading-relaxed">Liga a aba Vendas e o atalho no botão +. Desligado, o que você já vendeu continua guardado.</div>
          </div>
          <Interruptor ligado={vendas} onChange={alternarVendas} rotulo="Vender aulas avulsas e pacotes" />
        </div>
      </Card>
    </div>
  );
}
