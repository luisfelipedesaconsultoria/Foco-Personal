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
      <h1 className="font-display text-[1.625rem] font-bold">Plataforma</h1>
      <div className="text-[0.75rem] text-muted mt-0.5">Visão geral de todos os treinadores</div>

      <div className="rounded-[26px] bg-green text-onGreen p-5 mt-5 shadow-card" data-testid="admin-heroi">
        <div className="text-[0.6875rem] font-extrabold tracking-[0.14em] uppercase opacity-75">MRR · receita mensal recorrente</div>
        <div className="font-num text-[2.5rem] leading-none mt-2">{stats ? formatBRL(stats.mrr) : "—"}</div>
        <div className="text-[0.8125rem] font-semibold opacity-85 mt-2">
          {stats ? `${stats.pagantes ?? 0} ${stats.pagantes === 1 ? "treinador pagante" : "treinadores pagantes"} · ${stats.totalTreinadores ?? 0} no total` : "Carregando"}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5 mt-2.5">
        <Card className="!p-3.5">
          <div className="font-num text-[1.625rem]">{stats?.emTrial ?? "—"}</div>
          <div className="text-[0.75rem] text-muted">Em trial</div>
        </Card>
        <Card className="!p-3.5">
          <div className="font-num text-[1.625rem]">{stats?.totalAlunos ?? "—"}</div>
          <div className="text-[0.75rem] text-muted">Alunos (total)</div>
        </Card>
      </div>

      {stats?.atencao && (
        <>
          <SectionLabel>Precisa da sua atenção{stats.atencao.length ? ` · ${stats.atencao.length}` : ""}</SectionLabel>
          {stats.atencao.length ? (
            <Card className="!p-0 overflow-hidden" data-testid="admin-atencao">
              <ul className="divide-y divide-line">
                {stats.atencao.slice(0, 8).map((a) => (
                  <li key={a.tipo + a.id}>
                    <button onClick={() => navigate("/admin/treinadores")} className="w-full text-left px-3.5 py-3 flex items-start gap-3 toque">
                      <span className="mt-1.5 w-2 h-2 rounded-full flex-shrink-0" style={{ background: a.peso <= 1 ? "rgb(var(--c-coral))" : "#C98A1F" }} aria-hidden="true" />
                      <span className="min-w-0">
                        <span className="block font-bold text-[0.875rem] break-words">{a.nome}</span>
                        <span className="block text-[0.75rem] text-muted leading-snug">{a.texto}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </Card>
          ) : (
            <Card><div className="text-[0.8125rem] text-muted">Nada pendente: nenhum teste acabando, pedido de assinatura ou plano em atraso.</div></Card>
          )}
          <SectionLabel>Saúde da carteira</SectionLabel>
          <div className="grid grid-cols-2 gap-2.5">
            <Card className="!p-3.5"><div className="font-num text-[1.375rem]">{stats.pagantes}</div><div className="text-[0.75rem] text-muted">Pagantes</div></Card>
            <Card className="!p-3.5"><div className="font-num text-[1.375rem]">{stats.conversaoPct == null ? "—" : `${stats.conversaoPct}%`}</div><div className="text-[0.75rem] text-muted">Teste que virou plano</div></Card>
            <Card className="!p-3.5"><div className="font-num text-[1.375rem]">{stats.novos7}</div><div className="text-[0.75rem] text-muted">Novos nos últimos 7 dias</div></Card>
            <Card className="!p-3.5"><div className={`font-num text-[1.375rem] ${stats.semAlunos ? "text-coral" : ""}`}>{stats.semAlunos}</div><div className="text-[0.75rem] text-muted">Sem nenhum aluno ativo</div></Card>
          </div>
        </>
      )}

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
        <FeatureTile icon={IconWallet} label="Faturamento" sublabel="MRR e planos" accent="#E8A23D" onClick={() => navigate("/admin/faturamento")} />
        <FeatureTile icon={IconVideo} label="Biblioteca" sublabel="Exercícios compartilhados" accent="#C98A1F" onClick={() => navigate("/admin/biblioteca")} />
        <FeatureTile icon={IconSettings} label="Configurações" sublabel="Trial e planos padrão" accent="#D9B65C" onClick={() => navigate("/admin/configuracoes")} />
      </FeatureGrid>
    </div>
  );
}
