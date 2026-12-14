import React, { useEffect, useState } from "react";
import { useLocation, useNavigate, useOutletContext, useSearchParams } from "react-router-dom";
import PlanosPagamento from "../../components/PlanosPagamento";
import ConfigPix from "../../components/ConfigPix";
import { useFinanceiro, useAlunos, useApiPost } from "../../hooks/useData";
import { Card, Spinner, EmptyState, ErrorState, Sheet, PrimaryButton, OutlineButton, SectionLabel, inputCls, ListaSkeleton, Campo, Chip } from "../../components/ui";
import { useToast } from "../../components/Toast";
import { formatBRL, formatDateBR, hojeISO, whatsappUrl, reaisParaCentavos, centavosParaCampo } from "../../lib/format";
import { apiGet } from "../../lib/api";
import { montarCSV, baixarArquivo, reaisCSV } from "../../lib/csv";
import { useAuth } from "../../hooks/useAuth";
import { IconWallet, IconPlus } from "../../icons";
import { alunoAtivo } from "../../lib/situacaoAluno";

function referenciaDoMes() {
  const mes = new Date().toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
  return mes.charAt(0).toUpperCase() + mes.slice(1).replace(" de ", "/");
}

const ABAS_FINANCEIRO = [["cobrancas", "Cobranças"], ["planos", "Planos"], ["pix", "Pix"]];

export default function Financeiro() {
  const { data, loading, error, refetch, reload } = useFinanceiro();
  const { data: alunos } = useAlunos();
  const post = useApiPost();
  const toast = useToast();
  const navigate = useNavigate();
  const { treinador } = useOutletContext();
  const { hash } = useLocation();
  // Links de outras telas usam #planos/#pix (ou ?nova=1) pra cair já na aba certa aqui.
  const [aba, setAba] = useState(() => (hash === "#planos" ? "planos" : hash === "#pix" ? "pix" : "cobrancas"));
  useEffect(() => {
    if (hash === "#planos") setAba("planos");
    else if (hash === "#pix") setAba("pix");
  }, [hash]);
  const [, setVersaoPix] = useState(0); // a chave Pix é guardada no próprio perfil carregado: força a tela a refletir quando muda

  const [aberto, setAberto] = useState(false);
  const [form, setForm] = useState({ alunoId: "", referencia: "", data: "", valor: "" });
  const [salvando, setSalvando] = useState(false);
  const [marcando, setMarcando] = useState(null);
  const { isDemo } = useAuth();
  const [exportando, setExportando] = useState(null); // null | { de, ate }
  const [gerando, setGerando] = useState(false);

  const exportar = async () => {
    setGerando(true);
    try {
      const linhas = isDemo ? [{ aluno: "João Pedro", referencia: "Agosto/2026", vencimento: "2026-08-12", valor: 15000, status: "pendente", pagoEm: null, origem: "manual" }] : (await apiGet(`/api/pagamentos?acao=exportar&de=${exportando.de}&ate=${exportando.ate}`)).linhas;
      if (!linhas.length) {
        toast("Nenhuma cobrança nesse período.");
      } else {
        const csv = montarCSV(["Aluno", "Referência", "Vencimento", "Valor (R$)", "Situação", "Pago em", "Origem"], linhas.map((l) => [l.aluno, l.referencia, formatDateBR(l.vencimento), reaisCSV(l.valor), l.status === "pago" ? "Pago" : "Pendente", l.pagoEm ? formatDateBR(l.pagoEm) : "", l.origem === "auto" ? "Automática" : "Manual"]));
        baixarArquivo(`cobrancas-${exportando.de}-a-${exportando.ate}.csv`, csv);
        toast("Planilha baixada.", "ok");
        setExportando(null);
      }
    } catch (err) {
      toast(err.message || "Não foi possível gerar a planilha.");
    } finally {
      setGerando(false);
    }
  };

  const resumo = data?.resumo;
  const pendencias = data?.pendencias || [];
  const hoje = hojeISO();
  const telefoneDe = (alunoId) => (alunos || []).find((a) => a.id === alunoId)?.telefone;
  const pagos = data?.pagos || [];
  const alunosAtivos = (alunos || []).filter(alunoAtivo);

  const abrir = () => {
    setForm({ alunoId: "", referencia: referenciaDoMes(), data: hojeISO(5), valor: treinador?.mensalidadeAluno ? centavosParaCampo(treinador.mensalidadeAluno) : "" });
    setAberto(true);
  };

  // Vindo das ações rápidas (?nova=1&aluno=ID): abre a nova cobrança já com o aluno escolhido.
  const [params, setParams] = useSearchParams();
  useEffect(() => {
    if (!params.get("nova") || !alunos) return;
    const alunoId = params.get("aluno") || "";
    const al = alunos.find((x) => x.id === alunoId);
    setForm({ alunoId, referencia: referenciaDoMes(), data: hojeISO(5), valor: al?.mensalidadeValor != null ? centavosParaCampo(al.mensalidadeValor) : treinador?.mensalidadeAluno ? centavosParaCampo(treinador.mensalidadeAluno) : "" });
    setAberto(true);
    setAba("cobrancas");
    setParams({}, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params, alunos]);

  const criar = async () => {
    if (!form.alunoId) {
      toast("Escolha o aluno.");
      return;
    }
    if (!form.referencia.trim() || !form.data) {
      toast("Preencha a referência e o vencimento.");
      return;
    }
    setSalvando(true);
    try {
      const centavosForm = reaisParaCentavos(form.valor);
      const reais = centavosForm === null || centavosForm === undefined ? centavosForm : centavosForm / 100;
      if (reais !== null && (!Number.isFinite(reais) || reais < 0)) {
        toast("Valor inválido.");
        setSalvando(false);
        return;
      }
      await post("/api/pagamentos", { alunoId: form.alunoId, referencia: form.referencia.trim(), data: form.data, valor: reais === null ? null : Math.round(reais * 100) });
      toast("Cobrança registrada. O aluno vê no app.", "ok");
      setAberto(false);
      refetch();
    } catch (err) {
      toast(err.message || "Não foi possível registrar a cobrança.");
    } finally {
      setSalvando(false);
    }
  };

  const marcar = async (id, status) => {
    setMarcando(id);
    try {
      await post("/api/pagamentos?acao=marcar", { id, status });
      toast(status === "pago" ? "Pagamento confirmado. O acesso do aluno foi liberado." : "Cobrança reaberta.", "ok");
      refetch();
    } catch (err) {
      toast(err.message || "Não foi possível atualizar a cobrança.");
    } finally {
      setMarcando(null);
    }
  };

  return (
    <div className="px-[18px] pt-6 pb-4 page-enter">
      <div className="flex items-center justify-between mb-4">
        <h1 className="font-display text-[1.625rem] font-bold">Financeiro</h1>
        <button onClick={abrir} aria-label="Nova cobrança" className="w-11 h-11 rounded-full bg-green text-onGreen flex items-center justify-center flex-shrink-0">
          <IconPlus size={17} />
        </button>
      </div>

      {resumo && (
        <div className="grid grid-cols-3 gap-2.5 mb-4">
          <div className="rounded-[20px] border border-line bg-surface p-3.5 shadow-card">
            <div className="font-num text-[1.25rem] leading-none text-greenText">{formatBRL(resumo.recebidoMes)}</div>
            <div className="text-[0.75rem] text-muted mt-1.5 leading-tight">Recebido neste mês</div>
          </div>
          <div className="rounded-[20px] border border-line bg-surface p-3.5 shadow-card">
            <div className="font-num text-[1.25rem] leading-none">{formatBRL(resumo.aReceber)}</div>
            <div className="text-[0.75rem] text-muted mt-1.5 leading-tight">A receber</div>
          </div>
          <div className="rounded-[20px] border border-line bg-surface p-3.5 shadow-card">
            <div className={`font-num text-[1.25rem] leading-none ${resumo.atrasado > 0 ? "text-coral" : ""}`}>{formatBRL(resumo.atrasado)}</div>
            <div className="text-[0.75rem] text-muted mt-1.5 leading-tight">{resumo.qtdAtrasadas > 0 ? `Atrasado (${resumo.qtdAtrasadas})` : "Atrasado"}</div>
          </div>
        </div>
      )}

      {resumo?.previstoMes > 0 && (
        <div className="text-[0.8125rem] text-muted -mt-1 mb-4 px-1">
          Previsto para este mês: <span className="font-bold text-ink">{formatBRL(resumo.previstoMes)}</span>
        </div>
      )}

      {resumo && resumo.mrr != null && <SaudeDoCaixa resumo={resumo} />}

      <nav aria-label="Seções do financeiro" className="fileira mb-4">
        {ABAS_FINANCEIRO.map(([v, r]) => (
          <Chip key={v} ativo={aba === v} onClick={() => setAba(v)}>
            {r}
          </Chip>
        ))}
      </nav>

      {aba === "cobrancas" && (
        <>
          {!treinador?.pix?.chave && (
            <Card className="mb-4 !p-3.5">
              <div className="text-[0.75rem] font-bold">Cadastre sua chave Pix</div>
              <div className="text-[0.75rem] text-muted mt-1 leading-relaxed">Sem ela o aluno não vê QR code nem copia e cola para pagar.</div>
              <button onClick={() => setAba("pix")} className="mt-2 text-[0.75rem] font-bold text-greenText">
                Cadastrar na aba Pix
              </button>
            </Card>
          )}

          <div className="text-[0.75rem] font-bold tracking-wider uppercase text-muted mb-2.5">Pendências</div>
          {loading ? (
            <ListaSkeleton />
          ) : error && !data ? (
            <ErrorState message={error} onRetry={reload} />
          ) : !pendencias.length ? (
            <EmptyState icon={IconWallet} title="Nenhuma pendência" description="Registre a cobrança do mês no botão +. Se o vencimento passar sem pagamento, o aluno fica sem acesso ao treino até você dar baixa." />
          ) : (
            <div className="space-y-2">
              {pendencias.map((p) => (
                <Card key={p.id} className="!p-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-bold text-[0.78125rem] break-words">{p.alunoNome}</div>
                    <div className="text-[0.75rem] text-muted mt-0.5">
                      {p.referencia} · vence {formatDateBR(p.data)}{p.valor ? ` · ${formatBRL(p.valor)}` : ""}
                    </div>
                    {p.avisoPagamentoEm && <div className="text-[0.75rem] font-bold text-greenText mt-0.5">Aluno avisou que pagou. Confira no Pix.</div>}
                    {String(p.data).slice(0, 10) < hoje && !p.avisoPagamentoEm && <div className="text-[0.75rem] font-bold text-coral mt-0.5">Em atraso</div>}
                  </div>
                  <div className="flex flex-col items-end gap-1 flex-shrink-0">
                    <button onClick={() => marcar(p.id, "pago")} disabled={marcando === p.id} className="min-h-[36px] text-[0.75rem] font-bold text-greenText disabled:opacity-50">
                      {marcando === p.id ? "..." : "Marcar pago"}
                    </button>
                    {telefoneDe(p.alunoId) && String(p.data).slice(0, 10) < hoje && (
                      <a
                        href={whatsappUrl(telefoneDe(p.alunoId), `Oi, ${String(p.alunoNome || "").split(" ")[0]}! Passando para lembrar da mensalidade de ${p.referencia}, que venceu em ${formatDateBR(p.data)}. Qualquer dúvida é só me chamar.`)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[36px] flex items-center text-[0.75rem] font-bold text-muted underline"
                      >
                        Cobrar no WhatsApp
                      </a>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          )}

          {pagos.length > 0 && (
            <>
              <SectionLabel>Pagos recentemente</SectionLabel>
              <div className="space-y-2">
                {pagos.map((p) => (
                  <Card key={p.id} className="!p-3.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-bold text-[0.78125rem] break-words">{p.alunoNome}</div>
                      <div className="text-[0.75rem] text-muted mt-0.5">
                        {p.referencia} · {formatDateBR(p.data)}
                      </div>
                    </div>
                    <div className="flex flex-col items-end flex-shrink-0">
                      <button onClick={() => navigate(`/treinador/recibo/${p.id}`)} className="min-h-[36px] text-[0.75rem] font-bold text-greenText">
                        Recibo
                      </button>
                      <button onClick={() => marcar(p.id, "pendente")} disabled={marcando === p.id} className="min-h-[36px] text-[0.75rem] text-muted underline disabled:opacity-50">
                        Reabrir
                      </button>
                    </div>
                  </Card>
                ))}
              </div>
            </>
          )}

          <div className="mt-6">
            <OutlineButton onClick={() => { const h = hojeISO(); setExportando({ de: h.slice(0, 8) + "01", ate: h }); }}>Exportar para o contador (planilha)</OutlineButton>
          </div>
        </>
      )}

      {aba === "planos" && <PlanosPagamento treinador={treinador} />}

      {aba === "pix" && <ConfigPix pixAtual={treinador.pix} onSalvo={(novo) => { treinador.pix = novo; setVersaoPix((v) => v + 1); }} />}

      {exportando && (
        <Sheet title="Exportar cobranças" onClose={() => setExportando(null)}>
          <div className="text-[0.8125rem] text-muted -mt-1 mb-3 leading-relaxed">Planilha (CSV, abre no Excel) com todas as cobranças que vencem no período: aluno, valor, situação e data do pagamento.</div>
          <div className="grid grid-cols-2 gap-2.5">
            <label className="block text-[0.75rem] font-bold text-muted">De<input type="date" className={inputCls} value={exportando.de} onChange={(e) => setExportando({ ...exportando, de: e.target.value })} /></label>
            <label className="block text-[0.75rem] font-bold text-muted">Até<input type="date" className={inputCls} value={exportando.ate} onChange={(e) => setExportando({ ...exportando, ate: e.target.value })} /></label>
          </div>
          <PrimaryButton onClick={exportar} disabled={gerando || !exportando.de || !exportando.ate}>{gerando ? <Spinner size={16} color="rgb(var(--c-on-marca))" /> : "Baixar planilha"}</PrimaryButton>
        </Sheet>
      )}

      {aberto && (
        <Sheet title="Nova cobrança" onClose={() => setAberto(false)}>
          <div className="space-y-3.5">
            <Campo rotulo="Aluno">
            <select
              className={inputCls}
              aria-label="Aluno"
              value={form.alunoId}
              onChange={(e) => {
                // A mensalidade combinada com o aluno já vem preenchida.
                const al = alunosAtivos.find((x) => x.id === e.target.value);
                setForm({ ...form, alunoId: e.target.value, valor: al?.mensalidadeValor != null ? centavosParaCampo(al.mensalidadeValor) : form.valor });
              }}
            >
              <option value="">Escolha o aluno…</option>
              {alunosAtivos.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.nome}
                </option>
              ))}
            </select>
            </Campo>
            <Campo rotulo="Referência" dica="O que está sendo cobrado, como aparece para o aluno.">
              <input className={inputCls} placeholder="Ex.: Dezembro/2026" aria-label="Referência" value={form.referencia} onChange={(e) => setForm({ ...form, referencia: e.target.value })} maxLength={60} />
            </Campo>
            <Campo rotulo="Valor (R$)">
              <input className={inputCls} placeholder="Ex.: 150,00" aria-label="Valor em reais" inputMode="decimal" value={form.valor} onChange={(e) => setForm({ ...form, valor: e.target.value })} />
            </Campo>
            <Campo rotulo="Vencimento">
              <input id="venc" className={inputCls} type="date" value={form.data} onChange={(e) => setForm({ ...form, data: e.target.value })} />
            </Campo>
            <PrimaryButton onClick={criar} disabled={salvando}>
              {salvando ? <Spinner size={16} color="rgb(var(--c-on-marca))" /> : "Registrar cobrança"}
            </PrimaryButton>
            <OutlineButton onClick={() => setAberto(false)}>Cancelar</OutlineButton>
          </div>
        </Sheet>
      )}
    </div>
  );
}

// Painel curto do que o personal precisa para decidir no financeiro: recorrência, comparação, o que vem aí e onde está o vazamento.
function SaudeDoCaixa({ resumo: r }) {
  const dif = r.recebidoMesAnterior > 0 ? Math.round(((r.recebidoMes - r.recebidoMesAnterior) / r.recebidoMesAnterior) * 100) : null;
  const linhas = [
    { rotulo: "Receita recorrente (mensalidades ativas)", valor: formatBRL(r.mrr), nota: r.alunosComMensalidade ? `${r.alunosComMensalidade} alunos · ticket médio ${formatBRL(r.ticketMedio)}` : "Defina a mensalidade na ficha de cada aluno" },
    { rotulo: "Mês passado", valor: formatBRL(r.recebidoMesAnterior), nota: dif == null ? null : `Este mês está ${dif >= 0 ? "+" : ""}${dif}% em relação ao anterior`, tom: dif != null && dif < 0 ? "ruim" : null },
    { rotulo: "Vence nos próximos 7 dias", valor: formatBRL(r.proximos7.valor), nota: r.proximos7.qtd ? `${r.proximos7.qtd} ${r.proximos7.qtd === 1 ? "cobrança" : "cobranças"}` : "Nada vencendo" },
  ];
  if (r.aguardandoBaixa.qtd > 0) linhas.push({ rotulo: "Aluno avisou que pagou, falta sua baixa", valor: formatBRL(r.aguardandoBaixa.valor), nota: `Confira o Pix e dê baixa (${r.aguardandoBaixa.qtd})`, tom: "atencao" });
  if (r.alunosAtrasados > 0) linhas.push({ rotulo: "Inadimplência", valor: `${r.inadimplenciaPct}%`, nota: `${r.alunosAtrasados} ${r.alunosAtrasados === 1 ? "aluno atrasado" : "alunos atrasados"} de ${r.alunosComMensalidade} com mensalidade`, tom: "ruim" });
  if (r.alunosSemMensalidade > 0) linhas.push({ rotulo: "Sem mensalidade definida", valor: String(r.alunosSemMensalidade), nota: "Alunos ativos que não geram cobrança", tom: "atencao" });
  return (
    <Card className="mb-4 !p-0 overflow-hidden" data-testid="saude-caixa">
      <div className="px-3.5 pt-3 pb-1 text-[0.75rem] font-bold tracking-wider uppercase text-muted">Saúde do caixa</div>
      <ul className="divide-y divide-line">
        {linhas.map((l) => (
          <li key={l.rotulo} className="px-3.5 py-2.5 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[0.8125rem] font-semibold leading-snug">{l.rotulo}</div>
              {l.nota && <div className={`text-[0.75rem] mt-0.5 leading-snug ${l.tom === "ruim" ? "text-coral" : "text-muted"}`}>{l.nota}</div>}
            </div>
            <div className={`font-num text-[1.0625rem] flex-shrink-0 ${l.tom === "ruim" ? "text-coral" : ""}`}>{l.valor}</div>
          </li>
        ))}
      </ul>
    </Card>
  );
}
