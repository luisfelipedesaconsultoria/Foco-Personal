import React, { useState } from "react";
import { useAdminPagamentos, useApiPost } from "../../hooks/useData";
import { PrimaryButton, OutlineButton, Spinner, inputCls, Recolhe } from "../ui";
import { useToast } from "../Toast";
import { formatBRL } from "../../lib/format";

const dataBR = (iso) => new Date(iso).toLocaleDateString("pt-BR");

// Pagamentos de um treinador. O mais recente que ainda vale pode ser estornado (com o motivo): o vencimento volta ao do pagamento anterior.
export default function PagamentosDoTreinador({ treinadorId, onEstornado }) {
  const { data: pagamentos, loading } = useAdminPagamentos(treinadorId);
  const post = useApiPost();
  const toast = useToast();
  const [estornando, setEstornando] = useState(null);
  const [motivo, setMotivo] = useState("");
  const [enviando, setEnviando] = useState(false);
  const lista = pagamentos || [];
  const maisRecente = lista.filter((p) => !p.estornado).sort((a, b) => new Date(b.periodoAte) - new Date(a.periodoAte))[0];

  const confirmar = async () => {
    if (motivo.trim().length < 3) {
      toast("Conte o motivo do estorno.");
      return;
    }
    setEnviando(true);
    try {
      await post("/api/admin/financeiro?acao=estornar", { pagamentoId: estornando, motivo: motivo.trim() });
      toast("Pagamento estornado. O vencimento do plano foi ajustado.", "ok");
      onEstornado();
    } catch (err) {
      toast(err.message || "Não foi possível estornar.");
    } finally {
      setEnviando(false);
    }
  };

  return (
    <Recolhe titulo="Pagamentos" aberto resumo={loading ? "Carregando" : lista.length ? `${lista.length} registrados` : "Nenhum ainda"} className="!mt-4">
      {!lista.length ? (
        <div className="text-apoio text-texto-2">Quando você registrar o primeiro pagamento, ele aparece aqui.</div>
      ) : (
        <div data-testid="admin-pagamentos-treinador">
          {lista.slice(0, 6).map((p) => (
            <div key={p.id} className="py-2 border-b border-linha last:border-0">
              <div className="flex items-center justify-between gap-3">
                <span className="min-w-0">
                  <span className="block font-bold text-apoio">{p.referencia}</span>
                  <span className="block text-legenda text-texto-2">{dataBR(p.pagoEm)} · vale até {dataBR(p.periodoAte)}</span>
                </span>
                <span className={`numeral text-secao flex-shrink-0 ${p.estornado ? "line-through text-texto-2" : ""}`}>{formatBRL(p.valor)}</span>
              </div>
              {p.estornado && <div className="text-legenda text-texto-2 mt-1">Estornado: {p.estornoMotivo}</div>}
              {maisRecente && p.id === maisRecente.id && estornando !== p.id && (
                <button type="button" onClick={() => { setEstornando(p.id); setMotivo(""); }} className="min-h-[44px] text-apoio font-bold text-erro">
                  Estornar este pagamento
                </button>
              )}
              {estornando === p.id && (
                <div className="mt-2">
                  <input className={inputCls} aria-label="Motivo do estorno" placeholder="Motivo (ex.: digitei meses a mais)" maxLength={140} value={motivo} onChange={(e) => setMotivo(e.target.value)} />
                  <div className="grid grid-cols-2 gap-2 mt-2">
                    <OutlineButton onClick={() => setEstornando(null)} disabled={enviando} className="!mt-0">Cancelar</OutlineButton>
                    <PrimaryButton onClick={confirmar} disabled={enviando} className="!mt-0">
                      {enviando ? <Spinner size={16} color="rgb(var(--cor-on-marca))" /> : "Confirmar estorno"}
                    </PrimaryButton>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </Recolhe>
  );
}
