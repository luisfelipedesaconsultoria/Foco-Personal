import React, { useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { useFinanceiro, useAlunos, useApiPost } from "../../hooks/useData";
import { Card, Spinner, EmptyState, ErrorState, Sheet, PrimaryButton, OutlineButton, SectionLabel, inputCls, ListaSkeleton } from "../../components/ui";
import { useToast } from "../../components/Toast";
import { formatBRL, formatDateBR, hojeISO } from "../../lib/format";
import { IconWallet, IconPlus } from "../../icons";

function referenciaDoMes() {
  const mes = new Date().toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
  return mes.charAt(0).toUpperCase() + mes.slice(1).replace(" de ", "/");
}

export default function Financeiro() {
  const { data, loading, error, refetch, reload } = useFinanceiro();
  const { data: alunos } = useAlunos();
  const post = useApiPost();
  const toast = useToast();
  const navigate = useNavigate();
  const { treinador } = useOutletContext();

  const [aberto, setAberto] = useState(false);
  const [form, setForm] = useState({ alunoId: "", referencia: "", data: "", valor: "" });
  const [salvando, setSalvando] = useState(false);
  const [marcando, setMarcando] = useState(null);

  const pendencias = data?.pendencias || [];
  const pagos = data?.pagos || [];
  const alunosAtivos = (alunos || []).filter((a) => a.status !== "inativo");

  const abrir = () => {
    setForm({ alunoId: "", referencia: referenciaDoMes(), data: hojeISO(5), valor: treinador?.mensalidadeAluno ? String(treinador.mensalidadeAluno / 100) : "" });
    setAberto(true);
  };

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
      const reais = form.valor === "" ? null : Number(String(form.valor).replace(",", "."));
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
        <div className="font-display text-[1.3125rem] font-bold">Financeiro</div>
        <button onClick={abrir} aria-label="Nova cobrança" className="w-9 h-9 rounded-full bg-green text-onGreen flex items-center justify-center flex-shrink-0 mr-8">
          <IconPlus size={17} />
        </button>
      </div>

      {!treinador?.pix?.chave && (
        <Card className="mb-4 !p-3.5">
          <div className="text-[0.75rem] font-bold">Cadastre sua chave Pix</div>
          <div className="text-[0.75rem] text-muted mt-1 leading-relaxed">Sem ela o aluno não vê QR code nem copia e cola para pagar.</div>
          <button onClick={() => navigate("/treinador/perfil")} className="mt-2 text-[0.75rem] font-bold text-greenText">
            Cadastrar no perfil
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
                <div className="font-bold text-[0.78125rem] truncate">{p.alunoNome}</div>
                <div className="text-[0.75rem] text-muted mt-0.5">
                  {p.referencia} · vence {formatDateBR(p.data)}{p.valor ? ` · ${formatBRL(p.valor)}` : ""}
                </div>
                {p.avisoPagamentoEm && <div className="text-[0.75rem] font-bold text-greenText mt-0.5">Aluno avisou que pagou. Confira no Pix.</div>}
              </div>
              <button onClick={() => marcar(p.id, "pago")} disabled={marcando === p.id} className="text-[0.75rem] font-bold text-greenText flex-shrink-0 disabled:opacity-50">
                {marcando === p.id ? "..." : "Marcar pago"}
              </button>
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
                  <div className="font-bold text-[0.78125rem] truncate">{p.alunoNome}</div>
                  <div className="text-[0.75rem] text-muted mt-0.5">
                    {p.referencia} · {formatDateBR(p.data)}
                  </div>
                </div>
                <button onClick={() => marcar(p.id, "pendente")} disabled={marcando === p.id} className="text-[0.75rem] text-muted underline flex-shrink-0 disabled:opacity-50">
                  Reabrir
                </button>
              </Card>
            ))}
          </div>
        </>
      )}

      {aberto && (
        <Sheet title="Nova cobrança" onClose={() => setAberto(false)}>
          <div className="space-y-2.5">
            <select className={inputCls} aria-label="Aluno" value={form.alunoId} onChange={(e) => setForm({ ...form, alunoId: e.target.value })}>
              <option value="">Escolha o aluno…</option>
              {alunosAtivos.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.nome}
                </option>
              ))}
            </select>
            <input className={inputCls} placeholder="Referência (ex.: Dezembro/2026)" aria-label="Referência" value={form.referencia} onChange={(e) => setForm({ ...form, referencia: e.target.value })} maxLength={60} />
            <input className={inputCls} placeholder="Valor em R$ (ex.: 150,00)" aria-label="Valor em reais" inputMode="decimal" value={form.valor} onChange={(e) => setForm({ ...form, valor: e.target.value })} />
            <label className="block text-[0.75rem] font-extrabold tracking-wide uppercase text-muted" htmlFor="venc">
              Vencimento
            </label>
            <input id="venc" className={inputCls} type="date" value={form.data} onChange={(e) => setForm({ ...form, data: e.target.value })} />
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
