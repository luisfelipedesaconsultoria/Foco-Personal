import React from "react";
import { Titulo, NoCampo } from "../../components/Campo";
import { useNavigate } from "react-router-dom";
import { useAdminStats } from "../../hooks/useData";
import { ListaLinhas, LinhaLink } from "../../components/ui";
import { Blocos } from "../../components/Medidores";
import { IconPeople, IconWallet, IconVideo, IconSettings, IconTimer, IconTarget } from "../../icons";

function formatBRL(cents) {
  return ((cents || 0) / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: cents % 100 ? 2 : 0 });
}

export default function AdminOverview() {
  const navigate = useNavigate();
  const stats = useAdminStats();
  const funil = stats?.funil || [];
  const maior = Math.max(1, ...funil.map((e) => e.ultimos30 || 0));

  return (
    <div className="px-[18px] pt-5 pb-4 page-enter">
      <Titulo>Plataforma</Titulo>
      <NoCampo>
        <div className="order-2 mt-2" data-testid="admin-heroi">
          <span className="rotulo-atleta opacity-80">MRR · receita mensal recorrente</span>
          <div className="numeral text-[4.5rem] mt-2.5 mb-3">{stats ? formatBRL(stats.mrr) : "—"}</div>
          <div className="f-vidro">
            <span>{stats ? `${stats.pagantes ?? 0} ${stats.pagantes === 1 ? "treinador pagante" : "treinadores pagantes"}` : "Carregando"}</span>
            {stats && <span>{stats.totalTreinadores ?? 0} no total</span>}
          </div>
        </div>
      </NoCampo>

      <div className="flex flex-col gap-[22px]">
        <div className="grid grid-cols-2 gap-2.5">
          <div className="f-tile"><div className="l"><IconTimer size={17} />Em trial</div><div className="numeral text-[2.125rem]">{stats?.emTrial ?? "—"}</div></div>
          <div className="f-tile"><div className="l"><IconPeople size={17} />Alunos</div><div className="numeral text-[2.125rem]">{stats?.totalAlunos ?? "—"}</div></div>
        </div>

        {stats?.atencao && (
          <section>
            <div className="f-secao"><h2>Precisa da sua atenção</h2>{stats.atencao.length ? <span className="text-[0.8125rem] font-extrabold text-greenText">{stats.atencao.length}</span> : null}</div>
            {stats.atencao.length ? (
              <div data-testid="admin-atencao">
                {stats.atencao.slice(0, 8).map((a) => (
                  <button key={a.tipo + a.id} onClick={() => navigate(`/admin/treinadores?abrir=${encodeURIComponent(a.id)}`)} className="f-linha toque">
                    <span className="flex-shrink-0" style={{ color: a.peso <= 1 ? "rgb(var(--c-coral))" : "rgb(var(--c-atencao-texto))" }}><IconTarget size={24} /></span>
                    <span className="g"><b>{a.nome}</b><span className="s">{a.texto}</span></span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="text-[0.8125rem] text-muted py-3">Nada pendente: nenhum teste acabando, pedido de assinatura ou plano em atraso.</div>
            )}
          </section>
        )}

        {stats?.atencao && (
          <section>
            <div className="f-secao"><h2>Saúde da carteira</h2></div>
            <div className="f-kpis mt-2">
              <div><div className="numeral text-[1.875rem]">{stats.pagantes}</div><small>pagantes</small></div>
              <div><div className="numeral text-[1.875rem]">{stats.conversaoPct == null ? "—" : `${stats.conversaoPct}%`}</div><small>teste que virou plano</small></div>
              <div><div className="numeral text-[1.875rem]">{stats.novos7}</div><small>novos em 7 dias</small></div>
            </div>
            <div className="f-linha !border-t !border-line mt-3">
              <span className="g"><b>Sem nenhum aluno ativo</b></span>
              <span className={`numeral text-[1.5rem] ${stats.semAlunos ? "text-coral" : ""}`}>{stats.semAlunos}</span>
            </div>
          </section>
        )}

        <section>
          <div className="f-secao"><h2>Funil de uso</h2><span className="text-[0.8125rem] font-extrabold text-greenText">Últimos 30 dias</span></div>
          {!stats ? (
            <div className="space-y-2 mt-2" aria-busy="true" aria-label="Carregando">
              {[0, 1, 2].map((i) => <div key={i} className="h-5 rounded bg-surface2 animate-pulse" />)}
            </div>
          ) : funil.length ? (
            <div className="mt-3">
              {funil.map((e) => (
                <div key={e.tipo} className="mb-3.5">
                  <div className="flex justify-between text-[0.8125rem] font-bold mb-1.5"><span>{e.rotulo}</span><span className="numeral text-[1.125rem]">{e.ultimos30}</span></div>
                  <Blocos total={20} feitos={Math.round(((e.ultimos30 || 0) / maior) * 20)} rotulo={`${e.rotulo}: ${e.ultimos30} nos últimos 30 dias, ${e.total} no total`} />
                </div>
              ))}
            </div>
          ) : (
            <div className="text-[0.8125rem] text-muted py-3">Os números aparecem aqui a partir do próximo convite e do primeiro treino.</div>
          )}
        </section>

        <section>
          <div className="f-secao"><h2>Funções</h2></div>
          <ListaLinhas className="mt-2">
            <LinhaLink icon={IconPeople} titulo="Treinadores" sub="Cadastrar e gerenciar" onClick={() => navigate("/admin/treinadores")} />
            <LinhaLink icon={IconWallet} titulo="Faturamento" sub="MRR e planos" onClick={() => navigate("/admin/faturamento")} />
            <LinhaLink icon={IconVideo} titulo="Biblioteca" sub="Exercícios compartilhados" onClick={() => navigate("/admin/biblioteca")} />
            <LinhaLink icon={IconSettings} titulo="Configurações" sub="Trial e planos padrão" onClick={() => navigate("/admin/configuracoes")} />
          </ListaLinhas>
        </section>
      </div>
    </div>
  );
}
