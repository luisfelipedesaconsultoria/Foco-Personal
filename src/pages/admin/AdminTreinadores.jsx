import React, { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Titulo } from "../../components/Campo";
import { useAdminTreinadores, useAdminConfig, useInviteTreinador, useApiPost } from "../../hooks/useData";
import { Badge, PrimaryButton, OutlineButton, EmptyState, ErrorState, Sheet, Spinner, inputCls, ListaSkeleton, Campo, LinhaLink } from "../../components/ui";
import LinkConvite from "../../components/LinkConvite";
import { useToast } from "../../components/Toast";
import { formatBRL, diasAte, plural } from "../../lib/format";
import { precoDoPlano } from "../../lib/plataforma";
import { IconPeople, IconPlus, IconWallet } from "../../icons";

const FORM_VAZIO = { nome: "", email: "", marca: "", mensalidade: "" };

const dias = (n) => plural(n, "dia", "dias");
const dataBR = (iso) => new Date(iso).toLocaleDateString("pt-BR");
const COR_ESTADO = {
  ativo: ["rgb(var(--cor-marca-texto))", "rgb(var(--cor-marca) / 0.14)", "Ativo"],
  em_atraso: ["rgb(var(--cor-atencao-texto))", "rgba(232,162,61,0.14)", "Em atraso"],
  vencido: ["rgb(var(--cor-laranja-texto))", "rgba(255,122,69,0.14)", "Vencido"],
  trial: ["rgb(var(--cor-atencao-texto))", "rgba(232,162,61,0.14)", "Trial"],
  trial_vencido: ["rgb(var(--cor-laranja-texto))", "rgba(255,122,69,0.14)", "Trial vencido"],
};

function textoTrial(t) {
  if (t.plano === "ativo") {
    const valor = t.mensalidade != null ? `${formatBRL(t.mensalidade)}/mês` : "Plano ativo";
    if (!t.planoAte) return `${valor} · sem vencimento`;
    const dv = diasAte(t.planoAte);
    if (dv != null && dv < 0) return `Venceu há ${dias(-dv)} · ${valor}`;
    return `Pago até ${dataBR(t.planoAte)} · ${valor}`;
  }
  const d = diasAte(t.trialTerminaEm);
  if (d == null) return "Trial sem data de fim";
  if (d < 0) return `Trial vencido há ${-d} dia${-d === 1 ? "" : "s"}`;
  if (d === 0) return "Trial termina hoje";
  return `Trial: ${d} dia${d === 1 ? "" : "s"} restantes`;
}

export default function AdminTreinadores() {
  const navigate = useNavigate();
  const { data: treinadores, loading, error, refetch, reload } = useAdminTreinadores();
  const inviteTreinador = useInviteTreinador();
  const post = useApiPost();
  const toast = useToast();
  const { data: config } = useAdminConfig();
  const [params, setParams] = useSearchParams();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(FORM_VAZIO);
  const [sending, setSending] = useState(false);
  const [link, setLink] = useState("");

  // Gerenciar plano de um treinador existente
  const [gerenciando, setGerenciando] = useState(null);
  const [mensalidadeEdit, setMensalidadeEdit] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [linkReenvio, setLinkReenvio] = useState("");

  // Vindo do Financeiro ou do Início ("?abrir=id"): abre direto a ficha do treinador.
  const abrirId = params.get("abrir");
  useEffect(() => {
    if (!abrirId || !treinadores) return;
    const t = treinadores.find((x) => x.id === abrirId);
    if (t) {
      setGerenciando(t);
      setMensalidadeEdit(t.mensalidade != null ? (t.mensalidade / 100).toFixed(2) : "");
      setLinkReenvio("");
    }
    setParams({}, { replace: true });
  }, [abrirId, treinadores, setParams]);

  const handleCriar = async () => {
    if (!form.nome.trim() || !form.email.trim()) {
      toast("Preencha nome e e-mail.");
      return;
    }
    setSending(true);
    try {
      const res = await inviteTreinador({
        nome: form.nome.trim(),
        email: form.email.trim(),
        marca: form.marca.trim() || null,
        mensalidade: form.mensalidade ? Math.round(parseFloat(form.mensalidade) * 100) : null,
      });
      setLink(res.link || "");
      refetch();
    } catch (err) {
      toast(err.message || "Não foi possível cadastrar o treinador.");
    } finally {
      setSending(false);
    }
  };

  const handleFechar = () => {
    setOpen(false);
    setForm(FORM_VAZIO);
    setLink("");
  };

  const abrirGerenciar = (t) => {
    setGerenciando(t);
    setMensalidadeEdit(t.mensalidade != null ? (t.mensalidade / 100).toFixed(2) : "");
    setLinkReenvio("");
  };

  const fecharGerenciar = () => {
    setGerenciando(null);
    setLinkReenvio("");
  };

  // Aplica uma mudança de plano e mantém a folha aberta com os dados novos.
  const atualizar = async (corpo, mensagemOk) => {
    setSalvando(true);
    try {
      await post("/api/admin/treinadores?acao=atualizar", { id: gerenciando.id, ...corpo });
      toast(mensagemOk, "ok");
      refetch();
      fecharGerenciar();
    } catch (err) {
      toast(err.message || "Não foi possível atualizar o plano.");
    } finally {
      setSalvando(false);
    }
  };

  const mensalidadeEmCentavos = () => {
    if (mensalidadeEdit === "") return null;
    const v = parseFloat(mensalidadeEdit);
    return Number.isFinite(v) && v >= 0 ? Math.round(v * 100) : undefined;
  };

  const handleSalvarMensalidade = () => {
    const valor = mensalidadeEmCentavos();
    if (valor === undefined) {
      toast("Valor de mensalidade inválido.");
      return;
    }
    atualizar({ mensalidade: valor }, "Mensalidade atualizada.");
  };

  // Registra que o treinador pagou: ativa o plano e soma meses ao período pago (o valor vem da mensalidade combinada).
  const handleRegistrarPagamento = (meses) => {
    const valor = mensalidadeEmCentavos();
    if (valor === undefined) {
      toast("Valor de mensalidade inválido.");
      return;
    }
    atualizar({ registrarPagamento: true, meses, ...(valor != null ? { mensalidade: valor } : {}) }, meses === 1 ? "Pagamento registrado: +1 mês." : `Pagamento registrado: +${meses} meses.`);
  };

  // Cortesia: ativa sem data de vencimento.
  const handleAtivarCortesia = () => {
    const valor = mensalidadeEmCentavos();
    if (valor === undefined) {
      toast("Valor de mensalidade inválido.");
      return;
    }
    atualizar({ plano: "ativo", mensalidade: valor }, "Plano ativado sem vencimento.");
  };

  const handleReenviar = async () => {
    setSalvando(true);
    try {
      const res = await post("/api/admin/treinadores?acao=reenviar-convite", { id: gerenciando.id });
      setLinkReenvio(res.link || "");
    } catch (err) {
      toast(err.message || "Não foi possível gerar o link.");
    } finally {
      setSalvando(false);
    }
  };

  return (
    <div className="px-[18px] pt-6 pb-4 page-enter">
      <div className="flex items-center justify-end">
        <Titulo>Treinadores</Titulo>
        <button
          onClick={() => setOpen(true)}
          aria-label="Novo treinador"
          className="w-9 h-9 rounded-controle bg-marca text-sobre-marca flex items-center justify-center flex-shrink-0 mr-8"
        >
          <IconPlus size={17} />
        </button>
      </div>

      {loading ? (
        <ListaSkeleton />
      ) : error && !treinadores ? (
        <ErrorState message={error} onRetry={reload} />
      ) : !treinadores?.length ? (
        <EmptyState icon={IconPeople} title="Nenhum treinador ainda" description="Cadastre o primeiro treinador da plataforma." />
      ) : (
        <div className="mt-3">
          {treinadores.map((t) => {
            const [cor, fundo, rotulo] = COR_ESTADO[t.estado] || COR_ESTADO.trial;
            const vencido = t.estado === "vencido" || t.estado === "trial_vencido" || t.estado === "em_atraso";
            return (
              <div
                key={t.id}
                role="button"
                tabIndex={0}
                onClick={() => abrirGerenciar(t)}
                onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && abrirGerenciar(t)}
                className="f-linha !block cursor-pointer toque"
              >
                <div className="flex items-center justify-between">
                  <div className="font-bold text-apoio">{t.nome}</div>
                  <Badge color={cor} bg={fundo}>
                    {rotulo}
                  </Badge>
                </div>
                <div className="text-legenda text-texto-2 mt-1">{t.marca || t.email}</div>
                {t.assinaturaSolicitadaEm && (
                  <div className="text-legenda font-bold mt-1.5" style={{ color: "rgb(var(--cor-marca))" }}>
                    Pediu para assinar em {new Date(t.assinaturaSolicitadaEm).toLocaleDateString("pt-BR")}{t.assinaturaRecusada ? " · você recusou" : " · liberado por 2 dias até você conferir"}
                  </div>
                )}
                <div className="flex items-center justify-between text-legenda text-texto-2 mt-2">
                  <span>
                    {t.alunosAtivos} de {t.totalAlunos} alunos ativos
                  </span>
                  <span className={vencido ? "text-erro font-bold" : ""}>{textoTrial(t)}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {open && (
        <Sheet title="Novo treinador" onClose={handleFechar}>
          {link ? (
            <LinkConvite link={link} nome={form.nome.trim()} papel="treinador" />
          ) : (
            <div className="space-y-2.5">
              <Campo rotulo="Nome">
                <input className={inputCls} placeholder="Ex.: Ana Souza" aria-label="Nome" value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} />
              </Campo>
              <Campo rotulo="E-mail">
                <input className={inputCls} placeholder="nome@exemplo.com" aria-label="E-mail" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </Campo>
              <Campo rotulo="Marca" dica="Opcional. Nome do estúdio ou da marca do personal.">
                <input className={inputCls} placeholder="Ex.: Studio Ana Souza" aria-label="Marca" value={form.marca} onChange={(e) => setForm({ ...form, marca: e.target.value })} />
              </Campo>
              <Campo rotulo="Mensalidade (R$)" dica="Opcional.">
                <input className={inputCls} placeholder="Ex.: 29,90" aria-label="Mensalidade em reais" type="number" inputMode="decimal" value={form.mensalidade} onChange={(e) => setForm({ ...form, mensalidade: e.target.value })} />
              </Campo>
              <PrimaryButton onClick={handleCriar} disabled={sending}>
                {sending ? <Spinner size={16} color="rgb(var(--cor-on-marca))" /> : "Cadastrar e gerar link"}
              </PrimaryButton>
            </div>
          )}
        </Sheet>
      )}

      {gerenciando && (
        <Sheet title={gerenciando.nome} onClose={fecharGerenciar}>
          {linkReenvio ? (
            <LinkConvite link={linkReenvio} nome={gerenciando.nome} papel="treinador" />
          ) : (
            <div>
              <div className="text-legenda text-texto-2 mb-3">
                {gerenciando.email} · {textoTrial(gerenciando)}
              </div>

              <label className="text-legenda font-extrabold tracking-wide uppercase text-texto-2 block mb-1.5" htmlFor="mensalidade-edit">
                Mensalidade (R$) <span className="normal-case font-semibold">· plano padrão {precoDoPlano(config?.plano ? { valor: config.plano.preco } : undefined)}</span>
              </label>
              <input
                id="mensalidade-edit"
                className={inputCls}
                type="number"
                inputMode="decimal"
                min="0"
                placeholder="Ex.: 99,90"
                value={mensalidadeEdit}
                onChange={(e) => setMensalidadeEdit(e.target.value)}
              />

              <PrimaryButton onClick={() => handleRegistrarPagamento(1)} disabled={salvando}>
                {salvando ? <Spinner size={16} color="rgb(var(--cor-on-marca))" /> : "Registrar pagamento: +1 mês"}
              </PrimaryButton>
              <div className="grid grid-cols-2 gap-2 mt-2">
                <OutlineButton onClick={() => handleRegistrarPagamento(3)} disabled={salvando} className="!mt-0">
                  +3 meses
                </OutlineButton>
                <OutlineButton onClick={() => handleRegistrarPagamento(12)} disabled={salvando} className="!mt-0">
                  +12 meses
                </OutlineButton>
              </div>
              <div className="text-legenda text-texto-2 mt-2 leading-relaxed">O mês é somado ao fim do período já pago (ou a partir de hoje, se venceu). O pagamento fica no histórico do treinador.</div>
              {gerenciando.assinaturaSolicitadaEm && !gerenciando.assinaturaRecusada && (
                <OutlineButton onClick={() => atualizar({ recusarPedido: true }, "Pedido recusado. O painel do treinador voltou a só consulta e ele foi avisado.")} disabled={salvando} className="!mt-3 !text-erro">
                  Não recebi o pagamento
                </OutlineButton>
              )}

              {gerenciando.plano === "trial" ? (
                <>
                  <div className="f-secao mt-4 mb-1.5"><h2>Estender trial</h2></div>
                  <div className="grid grid-cols-3 gap-2">
                    {[7, 14, 30].map((d) => (
                      <OutlineButton key={d} onClick={() => atualizar({ estenderTrialDias: d }, `Trial estendido em ${d} dias.`)} disabled={salvando} className="!mt-0">
                        +{d} dias
                      </OutlineButton>
                    ))}
                  </div>
                  <OutlineButton onClick={handleAtivarCortesia} disabled={salvando} className="!mt-3">
                    Ativar sem vencimento (cortesia)
                  </OutlineButton>
                </>
              ) : (
                <>
                  <OutlineButton onClick={handleSalvarMensalidade} disabled={salvando} className="!mt-3">
                    Salvar só a mensalidade
                  </OutlineButton>
                  <OutlineButton onClick={() => atualizar({ estenderTrialDias: 14 }, "Treinador voltou para trial de 14 dias.")} disabled={salvando}>
                    Voltar para trial (14 dias)
                  </OutlineButton>
                </>
              )}

              <LinhaLink icon={IconWallet} titulo="Pagamentos deste treinador" sub="Histórico e estorno ficam no Faturamento" onClick={() => navigate(`/admin/faturamento?treinador=${encodeURIComponent(gerenciando.id)}`)} data-testid="admin-pagamentos-link" />

              <OutlineButton onClick={handleReenviar} disabled={salvando} className="!mt-5">
                Gerar novo link de acesso
              </OutlineButton>
            </div>
          )}
        </Sheet>
      )}
    </div>
  );
}
