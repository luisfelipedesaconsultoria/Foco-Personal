import React from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Titulo, NoCampo } from "../../components/Campo";
import { useAdminFinanceiro, useAdminTreinadores } from "../../hooks/useData";
import { Recolhe, OutlineButton, EmptyState, ErrorState, Badge } from "../../components/ui";
import { useToast } from "../../components/Toast";
import { formatBRL, hojeLocal, plural } from "../../lib/format";
import { csvPagamentos, baixarCsv } from "../../lib/relatorioAdmin";
import { IconWallet } from "../../icons";
import PagamentosDoTreinador from "../../components/admin/PagamentosDoTreinador";

const dataBR = (iso) => new Date(iso).toLocaleDateString("pt-BR");

// Quanto entrou em cada um dos últimos 6 meses. Barras proporcionais ao maior mês; sem nenhum pagamento, só a frase.
function GraficoMeses({ serie }) {
  const maior = Math.max(0, ...serie.map((m) => m.total));
  if (!maior) return <div className="text-apoio text-texto-2 py-2">Nenhum pagamento nos últimos 6 meses.</div>;
  const descricao = `Recebido por mês: ${serie.map((m) => `${m.rotulo} ${formatBRL(m.total)}`).join(", ")}`;
  return (
    <div role="img" aria-label={descricao} className="flex items-end gap-2 h-[84px]" data-testid="admin-grafico-meses">
      {serie.map((m, i) => (
        <div key={m.mes} className="flex-1 min-w-0 h-full flex flex-col justify-end items-center gap-1">
          <div className="w-full rounded-selo" style={{ height: `${Math.max(m.total ? 8 : 2, Math.round((m.total / maior) * 56))}px`, background: i === serie.length - 1 ? "rgb(var(--cor-marca))" : "rgb(var(--cor-marca) / 0.35)" }} />
          <span className="text-selo text-texto-2 leading-none">{m.rotulo.split("/")[0]}</span>
        </div>
      ))}
    </div>
  );
}

export default function AdminFaturamento() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const toast = useToast();
  const { data, loading, error, reload } = useAdminFinanceiro();
  const { data: treinadores } = useAdminTreinadores();
  const r = data?.resumo;
  const pagamentos = data?.pagamentos || [];

  const treinadorFiltrado = (treinadores || []).find((t) => t.id === params.get("treinador")) || null;
  const pagantes = (treinadores || []).filter((t) => t.plano === "ativo");
  const emTrial = (treinadores || [])
    .filter((t) => t.plano === "trial")
    .map((t) => ({ ...t, diasRestantes: t.trialTerminaEm ? Math.ceil((new Date(t.trialTerminaEm).getTime() - Date.now()) / 86400000) : null }))
    .sort((a, b) => (a.diasRestantes ?? 999) - (b.diasRestantes ?? 999));
  const mes = new Date().toLocaleDateString("pt-BR", { month: "long" });
  const abrir = (id) => navigate(`/admin/treinadores?abrir=${encodeURIComponent(id)}`);

  const baixar = () => {
    baixarCsv(`pagamentos-foco-personal-${hojeLocal()}.csv`, csvPagamentos(pagamentos));
    toast("Planilha baixada.", "ok");
  };

  return (
    <div className="px-[18px] pt-5 pb-4 page-enter">
      <Titulo>Faturamento</Titulo>
      <NoCampo>
        <div className="order-2 mt-2" data-testid="admin-faturamento-heroi">
          <span className="rotulo-atleta opacity-80">Recebido em {mes}</span>
          <div className="numeral text-heroi mt-2 mb-3">{r ? formatBRL(r.recebidoMes) : "—"}</div>
          <div className="f-vidro">
            <span>{r ? `MRR esperado ${formatBRL(r.mrr)}` : "Carregando"}</span>
            {r && <span>mês passado {formatBRL(r.recebidoMesAnterior)}</span>}
          </div>
        </div>
      </NoCampo>

      {error && !data ? (
        <ErrorState message={error} onRetry={reload} />
      ) : (
        <div className="flex flex-col gap-[18px]">
          {r && <GraficoMeses serie={r.serie} />}

          <section>
            <div className="f-secao">
              <h2>Em atraso</h2>
              {r?.atrasados.length ? <span className="text-apoio font-extrabold text-erro">{formatBRL(r.emAbertoTotal)} em aberto</span> : null}
            </div>
            {!loading && !r?.atrasados.length ? (
              <div className="text-apoio text-texto-2 py-2">Ninguém em atraso.</div>
            ) : (
              <div data-testid="admin-atrasados">
                {(r?.atrasados || []).map((t) => (
                  <button key={t.id} onClick={() => abrir(t.id)} className="f-linha toque justify-between">
                    <span className="g">
                      <b>{t.nome}</b>
                      <span className="s text-erro font-bold">
                        {t.estado === "vencido" ? `Vencido há ${plural(t.diasAtraso, "dia", "dias")} · só consulta` : `${plural(t.diasAtraso, "dia", "dias")} de atraso · na carência`}
                      </span>
                    </span>
                    <span className="numeral text-numero-medio text-erro">{formatBRL(t.valor)}</span>
                  </button>
                ))}
              </div>
            )}
          </section>

          <Recolhe
            titulo="Vencem em 30 dias"
            resumo={r ? (r.vencem30.length ? `${plural(r.vencem30.length, "treinador", "treinadores")} · ${formatBRL(r.vencem30Total)} a receber` : "Nenhum vencimento no período") : undefined}
            defaultAberto
            semMargem
          >
            {r?.vencem30.length ? (
              <div data-testid="admin-vencem">
                {r.vencem30.slice(0, 6).map((t) => (
                  <button key={t.id} onClick={() => abrir(t.id)} className="f-linha toque justify-between w-full">
                    <span className="g">
                      <b>{t.nome}</b>
                      <span className="s">{t.dias === 0 ? "Vence hoje" : `Em ${plural(t.dias, "dia", "dias")}`} · {dataBR(t.planoAte)}</span>
                    </span>
                    <span className="numeral text-numero-medio text-marca-texto">{formatBRL(t.valor)}</span>
                  </button>
                ))}
                {r.vencem30.length > 6 && <div className="text-legenda text-texto-2 pt-2">e mais {r.vencem30.length - 6}</div>}
              </div>
            ) : (
              <div className="text-apoio text-texto-2">Quando um plano pago estiver perto de vencer, aparece aqui.</div>
            )}
          </Recolhe>

          {treinadorFiltrado && (
            <div data-testid="faturamento-filtro" className="mb-3">
              <div className="flex items-center justify-between gap-3 mb-2">
                <span className="text-apoio">Pagamentos de <b>{treinadorFiltrado.nome}</b></span>
                <button type="button" onClick={() => setParams({}, { replace: true })} className="min-h-[44px] px-2 text-apoio font-bold underline">Ver todos</button>
              </div>
              <PagamentosDoTreinador treinadorId={treinadorFiltrado.id} onEstornado={() => reload()} />
            </div>
          )}

          <Recolhe titulo="Pagamentos recentes" resumo={pagamentos.length ? `${plural(pagamentos.length, "pagamento", "pagamentos")} registrados` : "Nenhum ainda"} semMargem>
            {pagamentos.length ? (
              <div data-testid="admin-pagamentos">
                {pagamentos.slice(0, 8).map((p) => (
                  <div key={p.id} className="f-linha justify-between">
                    <span className="g">
                      <b>{p.treinador}</b>
                      <span className="s">
                        {p.referencia} · {dataBR(p.pagoEm)}
                        {p.estornado ? " · estornado" : ""}
                      </span>
                    </span>
                    <span className="text-right flex-shrink-0">
                      <span className={`numeral text-secao ${p.estornado ? "line-through text-texto-2" : "text-marca-texto"}`}>{formatBRL(p.valor)}</span>
                      {p.estornado && <span className="block mt-0.5"><Badge color="rgb(var(--cor-atencao-texto))" bg="rgba(232,162,61,0.14)">Estornado</Badge></span>}
                    </span>
                  </div>
                ))}
                <OutlineButton onClick={baixar} className="!mt-3">
                  Baixar planilha ({pagamentos.length})
                </OutlineButton>
              </div>
            ) : (
              <EmptyState icon={IconWallet} title="Nenhum pagamento registrado" description="Os pagamentos que você registrar em Treinadores aparecem aqui." />
            )}
          </Recolhe>

          <Recolhe titulo="Pagantes e testes" resumo={`${plural(pagantes.length, "pagante", "pagantes")} · ${plural(emTrial.length, "em teste", "em teste")}`} semMargem>
            {pagantes.map((t) => (
              <button key={t.id} onClick={() => abrir(t.id)} className="f-linha toque justify-between w-full">
                <span className="g">
                  <b>{t.nome}</b>
                  <span className="s">{t.totalAlunos} alunos · {t.estado === "vencido" ? "Vencido" : t.estado === "em_atraso" ? "Em atraso" : t.planoAte ? `Pago até ${dataBR(t.planoAte)}` : "Sem vencimento"}</span>
                </span>
                <span className="numeral text-secao text-marca-texto">{formatBRL(t.mensalidade)}</span>
              </button>
            ))}
            {emTrial.map((t) => (
              <button key={t.id} onClick={() => abrir(t.id)} className="f-linha toque justify-between w-full">
                <span className="g">
                  <b>{t.nome}</b>
                  <span className="s">
                    {t.totalAlunos} alunos · {t.diasRestantes == null ? "Sem data de fim" : t.diasRestantes <= 0 ? "Teste venceu" : `Termina em ${plural(t.diasRestantes, "dia", "dias")}`}
                  </span>
                </span>
                <Badge>Teste</Badge>
              </button>
            ))}
            {!pagantes.length && !emTrial.length && <div className="text-apoio text-texto-2">Nenhum treinador ainda.</div>}
          </Recolhe>
        </div>
      )}
    </div>
  );
}
