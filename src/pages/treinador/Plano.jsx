import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useAssinatura, useApiPost } from "../../hooks/useData";
import { Card, PrimaryButton, ErrorState, Spinner, ListaSkeleton, Badge } from "../../components/ui";
import { useToast } from "../../components/Toast";
import { formatBRL } from "../../lib/format";
import { suave } from "../../lib/tema";
import { IconCheck } from "../../icons";

const dataBR = (iso) => new Date(iso).toLocaleDateString("pt-BR");
const plural = (n) => `${n} dia${n === 1 ? "" : "s"}`;

// Como cada situação aparece: selo, cor, título e a frase que explica o que acontece agora.
function descrever(a) {
  const d = a.diasRestantes;
  switch (a.estado) {
    case "trial":
      return {
        selo: "Teste grátis", cor: "rgb(var(--c-atencao-texto))",
        titulo: d == null ? "Teste grátis em andamento" : d <= 0 ? "Seu teste termina hoje" : `Seu teste termina em ${plural(d)}`,
        texto: `Tudo está liberado. Para continuar depois do teste, assine por ${formatBRL(a.valor)} por mês.`,
        acao: "Quero assinar",
      };
    case "trial_vencido":
      return { selo: "Teste terminou", cor: "rgb(var(--c-coral))", titulo: "Seu teste terminou", texto: "O painel está só para consulta: não dá para cadastrar nem alterar nada até assinar. Seus alunos continuam com acesso normal.", acao: "Quero assinar" };
    case "em_atraso":
      return { selo: "Em atraso", cor: "rgb(var(--c-atencao-texto))", titulo: "Seu mês pago venceu", texto: "Você está na carência: tudo continua liberado por alguns dias. Renove para não ficar só com a consulta.", acao: "Já paguei / quero renovar" };
    case "vencido":
      return { selo: "Vencida", cor: "rgb(var(--c-coral))", titulo: "Sua assinatura venceu", texto: "O painel está só para consulta até renovar. Seus alunos continuam com acesso normal.", acao: "Já paguei / quero renovar" };
    default:
      return {
        selo: "Ativo", cor: "rgb(var(--c-marca-texto))",
        titulo: a.planoAte ? `Pago até ${dataBR(a.planoAte)}` : "Plano ativo",
        texto: a.planoAte ? (d != null && d <= 5 ? `Faltam ${plural(Math.max(d, 0))} para o fim do mês pago. Renove para não interromper.` : "Tudo liberado. A renovação é mensal.") : "Plano ativo, sem data de vencimento.",
        acao: a.planoAte && d != null && d <= 5 ? "Já paguei / quero renovar" : null,
      };
  }
}

// "Meu plano": o plano fixo do personal (R$ 29,90 por mês), a situação da assinatura e o histórico de pagamentos.
export default function Plano() {
  const { data: a, loading, error, reload } = useAssinatura();
  const post = useApiPost();
  const toast = useToast();
  const [enviando, setEnviando] = useState(false);
  const [pedido, setPedido] = useState(false);

  const pedir = async () => {
    setEnviando(true);
    try {
      await post("/api/assinatura", {});
      setPedido(true);
      toast("Pedido enviado. Assim que o pagamento for confirmado o plano é ativado.", "ok");
    } catch (err) {
      toast(err.message || "Não foi possível enviar o pedido.");
    } finally {
      setEnviando(false);
    }
  };

  const copiar = async (texto) => {
    try {
      await navigator.clipboard.writeText(texto);
      toast("Chave Pix copiada.", "ok");
    } catch (e) {
      toast("Não foi possível copiar. Selecione e copie a chave.");
    }
  };

  return (
    <div className="px-[18px] pt-6 pb-6 page-enter">
      <Link to="/treinador/perfil" className="text-[0.8125rem] font-bold text-muted">
        ← Perfil
      </Link>
      <h1 className="font-display text-[1.625rem] font-bold mt-3">Plano e assinatura</h1>

      {loading ? (
        <ListaSkeleton />
      ) : error && !a ? (
        <div className="mt-4">
          <ErrorState message={error} onRetry={reload} />
        </div>
      ) : (
        (() => {
          const d = descrever(a);
          const jaPediu = pedido || a.solicitada;
          return (
            <>
              <Card featured className="mt-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-[0.75rem] text-muted">{a.plano?.nome || "Foco Personal"}</div>
                    <div className="font-num text-[2rem] text-greenText mt-1 leading-none">
                      {formatBRL(a.valor)}
                      <span className="text-[0.875rem] text-muted font-semibold"> /mês</span>
                    </div>
                  </div>
                  <Badge color={d.cor} bg={d.cor === "rgb(var(--c-marca-texto))" ? "rgb(var(--c-marca) / 0.14)" : suave(d.cor, 14)}>
                    {d.selo}
                  </Badge>
                </div>
                <div className="font-bold text-[0.9375rem] mt-4">{d.titulo}</div>
                <div className="text-[0.8125rem] text-muted mt-1 leading-relaxed">{d.texto}</div>

                {d.acao &&
                  (jaPediu ? (
                    <div className="text-[0.8125rem] font-bold mt-3 text-greenText">Pedido enviado. Aguarde a confirmação do pagamento.</div>
                  ) : (
                    <PrimaryButton onClick={pedir} disabled={enviando}>
                      {enviando ? <Spinner size={16} color="rgb(var(--c-on-marca))" /> : d.acao}
                    </PrimaryButton>
                  ))}
              </Card>

              {d.acao && (
                <Card className="mt-3">
                  <div className="font-bold text-[0.78125rem]">Como pagar</div>
                  {a.pix?.chave ? (
                    <>
                      <div className="text-[0.75rem] text-muted mt-1 leading-relaxed">
                        Pague {formatBRL(a.valor)} por Pix na chave abaixo e toque em "{d.acao}". Confirmamos o pagamento e o mês é somado ao seu plano.
                      </div>
                      <div className="mt-3 flex items-center gap-2">
                        <div className="flex-1 min-w-0 rounded-xl border border-line bg-surface2 px-3 py-2.5 text-[0.8125rem] font-semibold break-all">{a.pix.chave}</div>
                        <button onClick={() => copiar(a.pix.chave)} className="min-h-[44px] px-4 rounded-full bg-green text-onGreen text-[0.75rem] font-extrabold">
                          Copiar
                        </button>
                      </div>
                    </>
                  ) : (
                    <div className="text-[0.75rem] text-muted mt-1 leading-relaxed">
                      Toque em "{d.acao}" e você recebe a chave Pix para pagar {formatBRL(a.valor)}. Confirmado o pagamento, o mês é somado ao seu plano.
                    </div>
                  )}
                </Card>
              )}

              <div className="text-[0.75rem] font-bold tracking-wider uppercase text-muted mt-6 mb-2.5">O que está incluído</div>
              <Card>
                <ul className="space-y-2">
                  {(a.plano?.recursos || []).map((r) => (
                    <li key={r} className="flex items-start gap-2 text-[0.8125rem]">
                      <IconCheck size={14} className="mt-0.5 flex-shrink-0 text-greenText" />
                      {r}
                    </li>
                  ))}
                </ul>
                <div className="text-[0.75rem] text-muted mt-3 leading-relaxed">Sem limite de alunos. Seus alunos nunca perdem o acesso por causa da sua assinatura.</div>
              </Card>

              <div className="text-[0.75rem] font-bold tracking-wider uppercase text-muted mt-6 mb-2.5">Pagamentos</div>
              {a.pagamentos?.length ? (
                <div className="space-y-2">
                  {a.pagamentos.map((p) => (
                    <Card key={p.id} className="!p-3.5 flex items-center justify-between">
                      <div>
                        <div className="font-bold text-[0.78125rem]">{p.referencia}</div>
                        <div className="text-[0.75rem] text-muted mt-0.5">
                          Pago em {dataBR(p.pagoEm)} · vale até {dataBR(p.periodoAte)}
                        </div>
                      </div>
                      <div className="font-num text-[0.9375rem] text-greenText">{formatBRL(p.valor)}</div>
                    </Card>
                  ))}
                </div>
              ) : (
                <div className="text-[0.8125rem] text-muted">Nenhum pagamento ainda.</div>
              )}
            </>
          );
        })()
      )}
    </div>
  );
}
