import React from "react";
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

  return (
    <div className="px-[18px] pt-6 pb-4 page-enter">
      <div className="font-display text-[1.3125rem] font-bold">Faturamento</div>
      <div className="text-[0.75rem] text-muted mt-0.5">Receita recorrente da plataforma</div>

      <Card featured className="mt-5">
        <div className="text-[0.75rem] text-muted">MRR total</div>
        <div className="font-num text-[2rem] text-greenText mt-1">{formatBRL(stats?.mrr)}</div>
        <div className="text-[0.75rem] text-muted mt-1">{stats?.ativos || 0} treinadores em plano ativo</div>
      </Card>

      <SectionLabel>Por treinador</SectionLabel>
      {error && !treinadores ? (
        <ErrorState message={error} onRetry={reload} />
      ) : !loading && !ativos.length ? (
        <EmptyState icon={IconWallet} title="Nenhum treinador ativo ainda" description="Assim que um treinador converter do trial para o plano pago, aparece aqui." />
      ) : (
        <div className="space-y-2">
          {ativos.map((t) => (
            <Card key={t.id} className="!p-3.5 flex items-center justify-between">
              <div>
                <div className="font-bold text-[0.78125rem]">{t.nome}</div>
                <div className="text-[0.75rem] text-muted mt-0.5">{t.totalAlunos} alunos</div>
              </div>
              <div className="font-num text-[0.9375rem] text-greenText">{formatBRL(t.mensalidade)}</div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
