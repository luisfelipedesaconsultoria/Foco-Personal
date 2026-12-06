import React from "react";
import { useNavigate } from "react-router-dom";
import { useAdminStats } from "../../hooks/useData";
import { Card, FeatureGrid, FeatureTile, SectionLabel } from "../../components/ui";
import { IconPeople, IconWallet, IconVideo, IconSettings } from "../../icons";

function formatBRL(cents) {
  return ((cents || 0) / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export default function AdminOverview() {
  const navigate = useNavigate();
  const stats = useAdminStats();

  return (
    <div className="px-[18px] pt-6 pb-4 page-enter">
      <div className="font-display text-[1.3125rem] font-bold">Plataforma</div>
      <div className="text-[0.75rem] text-muted mt-0.5">Visão geral de todos os treinadores</div>

      <div className="grid grid-cols-2 gap-2.5 mt-5">
        <Card className="!p-3.5">
          <div className="font-num text-[1.625rem] text-greenText">{stats?.totalTreinadores ?? "—"}</div>
          <div className="text-[0.75rem] text-muted">Treinadores</div>
        </Card>
        <Card className="!p-3.5">
          <div className="font-num text-[1.625rem]">{stats ? formatBRL(stats.mrr) : "—"}</div>
          <div className="text-[0.75rem] text-muted">MRR</div>
        </Card>
        <Card className="!p-3.5">
          <div className="font-num text-[1.625rem]">{stats?.emTrial ?? "—"}</div>
          <div className="text-[0.75rem] text-muted">Em trial</div>
        </Card>
        <Card className="!p-3.5">
          <div className="font-num text-[1.625rem]">{stats?.totalAlunos ?? "—"}</div>
          <div className="text-[0.75rem] text-muted">Alunos (total)</div>
        </Card>
      </div>

      <SectionLabel>Funil de uso</SectionLabel>
      <Card>
        {!stats ? (
          <div className="space-y-2" aria-busy="true" aria-label="Carregando">
            {[0, 1, 2].map((i) => <div key={i} className="h-5 rounded bg-surface2 animate-pulse" />)}
          </div>
        ) : stats?.funil?.length ? (
          <table className="w-full text-[0.8125rem]">
            <thead>
              <tr className="text-muted text-left">
                <th className="font-bold pb-2">Etapa</th>
                <th className="font-bold pb-2 text-right">30 dias</th>
                <th className="font-bold pb-2 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {stats.funil.map((e) => (
                <tr key={e.tipo}>
                  <td className="py-2 pr-2">{e.rotulo}</td>
                  <td className="py-2 text-right font-num">{e.ultimos30}</td>
                  <td className="py-2 text-right font-num">{e.total}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="text-[0.8125rem] text-muted">Os números aparecem aqui a partir do próximo convite e do primeiro treino.</div>
        )}
      </Card>

      <SectionLabel>Funções</SectionLabel>
      <FeatureGrid>
        <FeatureTile icon={IconPeople} label="Treinadores" sublabel="Cadastrar e gerenciar" accent="rgb(var(--c-marca))" onClick={() => navigate("/admin/treinadores")} />
        <FeatureTile icon={IconWallet} label="Faturamento" sublabel="MRR e planos" accent="#5FA8FF" onClick={() => navigate("/admin/faturamento")} />
        <FeatureTile icon={IconVideo} label="Biblioteca" sublabel="Exercícios compartilhados" accent="#E8A23D" onClick={() => navigate("/admin/biblioteca")} />
        <FeatureTile icon={IconSettings} label="Configurações" sublabel="Trial e planos padrão" accent="#B98EFF" onClick={() => navigate("/admin/configuracoes")} />
      </FeatureGrid>
    </div>
  );
}
