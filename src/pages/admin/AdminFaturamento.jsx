import React from "react";
import { Titulo } from "../../components/Campo";
import { useAdminTreinadores, useAdminStats } from "../../hooks/useData";
import { Card, SectionLabel, EmptyState, ErrorState } from "../../components/ui";
import { IconWallet } from "../../icons";

function formatBRL(cents) {
  return ((cents || 0) / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export default function AdminFaturamento() {
  const stats = useAdminStats();
  const { data: treinadores, loading, error, reload } = useAdminTreinadores();
  const ativos = (treinadores || []).filter((t) => t.plano === "ativo");
  const emTrial = (treinadores || [])
    .filter((t) => t.plano === "trial")
    .map((t) => ({ ...t, diasRestantes: t.trialTerminaEm ? Math.ceil((new Date(t.trialTerminaEm).getTime() - Date.now()) / 86400000) : null }))
    .sort((a, b) => (a.diasRestantes ?? 999) - (b.diasRestantes ?? 999));
  const dataBR = (iso) => new Date(iso).toLocaleDateString("pt-BR");
  const situacao = (t) => (t.estado === "vencido" ? "Vencido" : t.estado === "em_atraso" ? "Em atraso" : t.planoAte ? `Pago até ${dataBR(t.planoAte)}` : "Sem vencimento");

  return (
    <div className="px-[18px] pt-6 pb-4 page-enter">
      <Titulo>Faturamento</Titulo>
      <div className="text-[0.75rem] text-muted mt-0.5">Receita recorrente da plataforma</div>

      <div className="mt-5">
        <div className="rotulo-atleta text-muted">MRR total</div>
        <div className="numeral text-[3.5rem] text-greenText mt-1.5">{formatBRL(stats?.mrr)}</div>
        <div className="text-[0.8125rem] text-muted mt-1">
          {stats?.ativos || 0} treinadores em plano ativo{stats?.emAtraso ? ` · ${stats.emAtraso} com pagamento pendente` : ""}
        </div>
      </div>

      <SectionLabel>Por treinador</SectionLabel>
      {error && !treinadores ? (
        <ErrorState message={error} onRetry={reload} />
      ) : !loading && !ativos.length ? (
        <EmptyState icon={IconWallet} title="Nenhum treinador ativo ainda" description="Assim que um treinador converter do trial para o plano pago, aparece aqui." />
      ) : (
        <div>
          {ativos.map((t) => (
            <div key={t.id} className="f-linha justify-between">
              <div>
                <div className="font-bold text-[0.78125rem]">{t.nome}</div>
                <div className="text-[0.75rem] text-muted mt-0.5">
                  {t.totalAlunos} alunos · <span className={t.estado === "vencido" || t.estado === "em_atraso" ? "text-coral font-bold" : ""}>{situacao(t)}</span>
                </div>
              </div>
              <div className="numeral text-[1.25rem] text-greenText">{formatBRL(t.mensalidade)}</div>
            </div>
          ))}
        </div>
      )}

      {!loading && emTrial.length > 0 && (
        <>
          <SectionLabel>Em trial · {emTrial.length}</SectionLabel>
          <div>
            {emTrial.map((t) => (
              <div key={t.id} className="f-linha justify-between">
                <div>
                  <div className="font-bold text-[0.78125rem]">{t.nome}</div>
                  <div className="text-[0.75rem] text-muted mt-0.5">
                    {t.totalAlunos} alunos ·{" "}
                    <span className={t.diasRestantes != null && t.diasRestantes <= 3 ? "text-coral font-bold" : ""}>
                      {t.diasRestantes == null ? "Sem data de fim" : t.diasRestantes <= 0 ? "Trial venceu" : `Termina em ${t.diasRestantes} ${t.diasRestantes === 1 ? "dia" : "dias"}`}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
