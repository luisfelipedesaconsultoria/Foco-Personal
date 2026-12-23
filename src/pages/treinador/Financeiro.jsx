import React, { useEffect, useState } from "react";
import { Titulo, NoCampo } from "../../components/Campo";
import { useLocation, useNavigate, useOutletContext, useSearchParams } from "react-router-dom";
import PlanosPagamento from "../../components/PlanosPagamento";
import VendasAvulsas from "../../components/VendasAvulsas";
import ConfigPix from "../../components/ConfigPix";
import { useFinanceiro, useAlunos, useApiPost, useRegistrarContato } from "../../hooks/useData";
import { Card, Spinner, EmptyState, ErrorState, Sheet, PrimaryButton, OutlineButton, SectionLabel, inputCls, ListaSkeleton, Campo, Chip, Recolhe } from "../../components/ui";
import DecisaoCobranca from "../../components/DecisaoCobranca";
import { agruparCobrancas, resumoDaLinha } from "../../lib/cobranca";
import { useToast } from "../../components/Toast";
import { formatBRL, formatDateBR, hojeISO, reaisParaCentavos, centavosParaCampo } from "../../lib/format";
import { apiGet } from "../../lib/api";
import { montarCSV, baixarArquivo, reaisCSV } from "../../lib/csv";
import { useAuth } from "../../hooks/useAuth";
import { IconWallet, IconPlus } from "../../icons";
import { alunoAtivo } from "../../lib/situacaoAluno";

function referenciaDoMes() {
  const mes = new Date().toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
  return mes.charAt(0).toUpperCase() + mes.slice(1).replace(" de ", "/");
}

const ABAS_FINANCEIRO = [["cobrancas", "Cobranças"], ["vendas", "Vendas"], ["planos", "Planos"], ["pix", "Pix"]];

export default function Financeiro() {
  const { data, loading, error, refetch, reload } = useFinanceiro();
  const { data: alunos } = useAlunos();
  const post = useApiPost();
  const registrarContato = useRegistrarContato();
  const toast = useToast();
  const navigate = useNavigate();
  const { treinador } = useOutletContext();
  const { hash } = useLocation();
  // Links de outras telas usam #planos/#pix/#vendas (ou ?nova=1) pra cair já na aba certa aqui.
  const [aba, setAba] = useState(() => (hash === "#planos" ? "planos" : hash === "#pix" ? "pix" : hash === "#vendas" ? "vendas" : "cobrancas"));
  useEffect(() => {
    if (hash === "#planos") setAba("planos");
    else if (hash === "#pix") setAba("pix");
    else if (hash === "#vendas") setAba("vendas");
  }, [hash]);
  const [, setVersaoPix] = useState(0); // a chave Pix é guardada no próprio perfil carregado: força a tela a refletir quando muda

  const [aberto, setAberto] = useState(false);
  const [form, setForm] = useState({ alunoId: "", referencia: "", data: "", valor: "" });
  const [salvando, setSalvando] = useState(false);
  const [marcando, setMarcando] = useState(null);
  const [cobrando, setCobrando] = useState(null); // aluno cuja cobrança em um toque está saindo
  const [feitos, setFeitos] = useState([]); // alunos cobrados agora: saem da lista na hora, antes de o servidor responder de novo
  const [decidindo, setDecidindo] = useState(null); // a cobrança aberta na folha de decisão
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
  const telefoneDe = (alunoId) => (alunos || []).find((a) => a.id === alunoId)?.telefone;
  const pagos = data?.pagos || [];
  const faltaCobrar = (data?.semCobranca?.itens || []).filter((s) => !feitos.includes(s.alunoId));
  const faltaTotal = Math.max(0, (data?.semCobranca?.total || 0) - (data?.semCobranca?.itens?.length || 0) + faltaCobrar.length);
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
      toast("Cobrança registrada. O aluno vê no app.", "feito");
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
      setDecidindo(null);
      refetch();
    } catch (err) {
      toast(err.message || "Não foi possível atualizar a cobrança.");
    } finally {
      setMarcando(null);
    }
  };

  const prorrogar = async (p, dias) => {
    setMarcando(p.id);
    try {
      await post("/api/pagamentos?acao=prorrogar", { id: p.id, dias });
      toast(`Prazo de ${dias} dias dado. O aluno foi avisado.`, "ok");
      setDecidindo(null);
      refetch();
    } catch (err) {
      toast(err.message || "Não foi possível dar mais prazo.");
    } finally {
      setMarcando(null);
    }
  };

  // Cobrar em um toque: a cobrança nasce com o valor e o vencimento já combinados com o aluno. O aviso oferece Desfazer
  // (o servidor só aceita nos primeiros minutos e enquanto o aluno não avisou que pagou).
  const cobrarJa = async (s) => {
    setCobrando(s.alunoId);
    try {
      const res = await post("/api/pagamentos", { alunoId: s.alunoId, referencia: s.referencia, data: s.data, valor: s.valor });
      setFeitos((f) => [...f, s.alunoId]);
      toast(`${formatBRL(s.valor)} cobrados de ${String(s.alunoNome).split(" ")[0]}. O aluno vê no app.`, "feito", { rotulo: "Desfazer", onClick: () => desfazerCobranca(res && res.id, s) });
      refetch();
    } catch (err) {
      toast(err.message || "Não foi possível cobrar.");
    } finally {
      setCobrando(null);
    }
  };
  const desfazerCobranca = async (id, s) => {
    try {
      await post("/api/pagamentos?acao=cancelar", { id });
      setFeitos((f) => f.filter((x) => x !== s.alunoId));
      toast("Cobrança desfeita.", "ok");
      refetch();
    } catch (err) {
      toast(err.message || "Não foi possível desfazer.");
    }
  };

  // Cobrar pelo WhatsApp registra o contato: a lista mostra "cobrado há N dias" e a Atenção sabe que o aluno foi chamado.
  const cobrar = (p) => {
    registrarContato(p.alunoId, "whatsapp", "pagamento").then(() => refetch()).catch(() => {});
  };

  const grupos = agruparCobrancas(pendencias, resumo?.vencendoDias || 7);
  const linhas = (itens) => itens.map((p) => (
    <div key={p.id} className="f-linha !items-start justify-between gap-3">
      <div className="min-w-0">
        <div className="font-bold text-[0.78125rem] break-words">{p.alunoNome}</div>
        <div className="text-[0.75rem] text-muted mt-0.5">{p.referencia}{p.valor ? ` · ${formatBRL(p.valor)}` : ""}</div>
        <div className={`text-[0.75rem] font-bold mt-0.5 ${p.grupo === "atrasada" ? "text-coral" : "text-muted"}`}>{resumoDaLinha(p)}</div>
        {p.avisoPagamentoEm && <div className="text-[0.75rem] font-bold text-greenText mt-0.5">Aluno avisou que pagou. Confira no Pix.</div>}
      </div>
      <button onClick={() => setDecidindo(p)} data-testid={`decidir-${p.id}`} aria-label={`Decidir a cobrança de ${p.alunoNome}`} className="f-btn-sm f-btn-s btn-3d min-h-[44px] justify-center flex-shrink-0 toque">Decidir ›</button>
    </div>
  ));

  return (
    <div className="px-[18px] pt-5 pb-4 page-enter">
      <Titulo>Financeiro</Titulo>
      <NoCampo>
        <div className="order-2 flex justify-end -mt-[3.1rem] mb-2 relative z-10">
          <button onClick={abrir} aria-label="Nova cobrança" className="w-[42px] h-[42px] rounded-[12px] flex items-center justify-center toque" style={{ background: "rgb(var(--c-on-marca) / 0.13)" }}>
            <IconPlus size={22} />
          </button>
        </div>
      </NoCampo>

      {resumo && (
        <div className="f-kpis mb-5">
          <div><div className="numeral text-[1.5rem] truncate text-greenText">{formatBRL(resumo.recebidoMes)}</div><small>Recebido neste mês</small></div>
          <div><div className="numeral text-[1.5rem] truncate">{formatBRL(resumo.aReceber)}</div><small>A receber</small></div>
          <div><div className={`numeral text-[1.5rem] truncate ${resumo.atrasado > 0 ? "text-coral" : ""}`}>{formatBRL(resumo.atrasado)}</div><small>{resumo.qtdAtrasadas > 0 ? `Atrasado (${resumo.qtdAtrasadas})` : "Atrasado"}</small></div>
        </div>
      )}

      {resumo?.previstoMes > 0 && (
        <div className="text-[0.8125rem] text-muted -mt-1 mb-4 px-1">
          Previsto para este mês: <span className="font-bold text-ink">{formatBRL(resumo.previstoMes)}</span>
        </div>
      )}

      {resumo && resumo.mrr != null && <SaudeDoCaixa resumo={resumo} />}

      <nav aria-label="Seções do financeiro" className="f-abas-folha mb-4" role="tablist">
        {ABAS_FINANCEIRO.filter(([v]) => v !== "vendas" || treinador?.vendasAtivas !== false).map(([v, r]) => (
          <button key={v} role="tab" aria-selected={aba === v} onClick={() => setAba(v)}>{r}</button>
        ))}
      </nav>

      {aba === "cobrancas" && (
        <>
          {!treinador?.pix?.chave && (
            <Card className="mb-4 !p-3.5">
              <div className="text-[0.75rem] font-bold">Cadastre sua chave Pix</div>
              <div className="text-[0.75rem] text-muted mt-1 leading-relaxed">Sem ela o aluno não vê QR code nem copia e cola para pagar.</div>
              <button onClick={() => setAba("pix")} className="f-btn-sm f-btn-s btn-3d min-h-[44px] justify-center mt-1">
                Cadastrar na aba Pix
              </button>
            </Card>
          )}

          {faltaCobrar.length > 0 && (
            <Recolhe
              titulo="Falta cobrar este mês"
              resumo={`${faltaTotal} ${faltaTotal === 1 ? "aluno" : "alunos"} com mensalidade combinada${faltaTotal === faltaCobrar.length ? ` · ${formatBRL(faltaCobrar.reduce((t, s) => t + s.valor, 0))}` : ""}`}
              contagem={faltaTotal}
              semPadding
              data-testid="falta-cobrar"
            >
              <div className="px-3.5 pb-1.5">
                {faltaCobrar.map((s) => (
                  <div key={s.alunoId} className="f-linha justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-bold text-[0.78125rem] break-words">{s.alunoNome}</div>
                      <div className="text-[0.75rem] text-muted mt-0.5">{s.referencia} · vence {formatDateBR(s.data)}</div>
                    </div>
                    <button
                      onClick={() => cobrarJa(s)}
                      disabled={cobrando === s.alunoId}
                      data-testid={`cobrar-ja-${s.alunoId}`}
                      aria-label={`Cobrar ${formatBRL(s.valor)} de ${s.alunoNome}`}
                      className="min-h-[44px] px-3.5 rounded-[12px] border border-line font-extrabold text-[0.8125rem] text-greenText flex-shrink-0 toque disabled:opacity-50"
                    >
                      Cobrar {formatBRL(s.valor)}
                    </button>
                  </div>
                ))}
              </div>
            </Recolhe>
          )}

          <div className="f-secao"><h2>Pendências</h2></div>
          {loading ? (
            <ListaSkeleton />
          ) : error && !data ? (
            <ErrorState message={error} onRetry={reload} />
          ) : !pendencias.length ? (
            <EmptyState icon={IconWallet} title="Nenhuma pendência" description="Registre a cobrança do mês no botão +. Se o vencimento passar sem pagamento, o aluno fica sem acesso ao treino até você dar baixa." />
          ) : (
            grupos.map((g) =>
              g.id === "adiante" ? (
                <Recolhe key={g.id} titulo={g.titulo} resumo={`${g.itens.length} ${g.itens.length === 1 ? "cobrança" : "cobranças"} · ${formatBRL(g.total)}`} semPadding data-testid="cobranca-adiante">
                  <div className="px-3.5 pb-1.5">{linhas(g.itens)}</div>
                </Recolhe>
              ) : (
                <section key={g.id} data-testid={`cobranca-${g.id}`} aria-label={g.titulo} className="mt-3">
                  <div className="flex items-baseline justify-between text-[0.75rem] font-extrabold tracking-wider uppercase text-muted">
                    <span>{g.titulo} ({g.itens.length})</span>
                    <span className={g.id === "atrasada" ? "text-coral" : ""}>{formatBRL(g.total)}</span>
                  </div>
                  {linhas(g.itens)}
                </section>
              )
            )
          )}

          {pagos.length > 0 && (
            <>
              <SectionLabel>Pagos recentemente</SectionLabel>
              <div>
                {pagos.map((p) => (
                  <div key={p.id} className="f-linha justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-bold text-[0.78125rem] break-words">{p.alunoNome}</div>
                      <div className="text-[0.75rem] text-muted mt-0.5">
                        {p.referencia} · {formatDateBR(p.data)}
                      </div>
                    </div>
                    <div className="flex flex-col items-end flex-shrink-0">
                      <button onClick={() => navigate(`/treinador/recibo/${p.id}`)} className="f-btn-sm f-btn-s btn-3d justify-center">
                        Recibo
                      </button>
                      <button onClick={() => marcar(p.id, "pendente")} disabled={marcando === p.id} className="f-btn-sm f-btn-s btn-3d justify-center disabled:opacity-50">
                        Reabrir
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          <div className="mt-6">
            <OutlineButton onClick={() => { const h = hojeISO(); setExportando({ de: h.slice(0, 8) + "01", ate: h }); }}>Exportar para o contador (planilha)</OutlineButton>
          </div>
        </>
      )}

      {aba === "vendas" && <VendasAvulsas />}

      {aba === "planos" && <PlanosPagamento treinador={treinador} />}

      {aba === "pix" && <ConfigPix pixAtual={treinador.pix} onSalvo={(novo) => { treinador.pix = novo; setVersaoPix((v) => v + 1); }} />}

      {decidindo && (
        <DecisaoCobranca
          pendencia={decidindo}
          telefone={telefoneDe(decidindo.alunoId)}
          ocupado={marcando === decidindo.id}
          onPago={() => marcar(decidindo.id, "pago")}
          onCobrar={() => cobrar(decidindo)}
          onPrazo={(dias) => prorrogar(decidindo, dias)}
          onClose={() => setDecidindo(null)}
        />
      )}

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
  ];
  if (r.alunosAtrasados > 0) linhas.push({ rotulo: "Inadimplência", valor: `${r.inadimplenciaPct}%`, nota: `${r.alunosAtrasados} ${r.alunosAtrasados === 1 ? "aluno atrasado" : "alunos atrasados"} de ${r.alunosComMensalidade} com mensalidade`, tom: "ruim" });
  if (r.alunosSemMensalidade > 0) linhas.push({ rotulo: "Sem mensalidade definida", valor: String(r.alunosSemMensalidade), nota: "Alunos ativos que não geram cobrança", tom: "atencao" });
  return (
    <Recolhe titulo="Saúde do caixa" resumo={`Recorrente ${formatBRL(r.mrr)}${r.alunosAtrasados > 0 ? ` · inadimplência ${r.inadimplenciaPct}%` : ""}`} semPadding className="mb-4" data-testid="saude-caixa">
      <ul className="px-3.5 pb-1.5">
        {linhas.map((l) => (
          <li key={l.rotulo} className="f-linha !items-start">
            <div className="g">
              <b className="!text-[0.875rem]">{l.rotulo}</b>
              {l.nota && <span className={`s ${l.tom === "ruim" ? "!text-coral" : ""}`}>{l.nota}</span>}
            </div>
            <div className={`numeral text-[1.25rem] flex-shrink-0 ${l.tom === "ruim" ? "text-coral" : ""}`}>{l.valor}</div>
          </li>
        ))}
      </ul>
    </Recolhe>
  );
}
