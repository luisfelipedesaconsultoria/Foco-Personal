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
      <div className="font-display text-[21px] font-bold">Faturamento</div>
      <div className="text-[11.5px] text-muted mt-0.5">Receita recorrente da plataforma</div>

      <Card featured className="mt-5">
        <div className="text-[11px] text-muted">MRR total</div>
        <div className="font-num text-[32px] text-green mt-1">{formatBRL(stats?.mrr)}</div>
        <div className="text-[11px] text-muted mt-1">{stats?.ativos || 0} treinadores em plano ativo</div>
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
                <div className="font-bold text-[12.5px]">{t.nome}</div>
                <div className="text-[10.5px] text-muted mt-0.5">{t.totalAlunos} alunos</div>
              </div>
              <div className="font-num text-[15px] text-green">{formatBRL(t.mensalidade)}</div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
