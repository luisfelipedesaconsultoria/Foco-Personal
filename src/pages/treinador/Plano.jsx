import React, { useState } from "react";
import { Titulo } from "../../components/Campo";
import { useNavigate } from "react-router-dom";
import BotaoVoltar from "../../components/BotaoVoltar";
import { useAssinatura, useApiPost } from "../../hooks/useData";
import { Card, PrimaryButton, ErrorState, Spinner, ListaSkeleton, Badge, TextoDestacado } from "../../components/ui";
import { useToast } from "../../components/Toast";
import PixPagamento from "../../components/PixPagamento";
import { formatBRL, plural, faltaTexto } from "../../lib/format";
import { suave } from "../../lib/tema";
import { IconCheck } from "../../icons";

const dataBR = (iso) => new Date(iso).toLocaleDateString("pt-BR");
const dias = (n) => plural(n, "dia", "dias");
const REAVISO_MS = 24 * 60 * 60 * 1000; // depois disto o pedido sem resposta pode ser avisado de novo (o servidor só reavisa o admin passado esse prazo)
const RECEBEDOR_PIX = { recebedor: "Foco Personal", cidade: "Brasil" };

// Como cada situação aparece: selo, cor, título e a frase que explica o que acontece agora.
function descrever(a) {
  const d = a.diasRestantes;
  // Quem avisou que pagou não fica trancado esperando: o painel segue liberado até a conferência (o servidor decide o prazo).
  if (a.provisorio) {
    return { selo: "Conferindo", cor: "rgb(var(--cor-atencao-texto))", titulo: "Pedido enviado: painel liberado", texto: `Estamos conferindo o seu pagamento. Até ${new Date(a.provisorioAte).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })} você usa tudo normalmente.`, acao: null };
  }
  if (a.recusada && a.somenteLeitura) {
    return { selo: "Não localizado", cor: "rgb(var(--cor-erro))", titulo: "Não encontramos o seu pagamento", texto: "O painel está só para consulta. Confira o Pix e avise de novo, ou fale com o suporte. Seus alunos continuam com acesso normal.", acao: "Já paguei, avisar de novo" };
  }
  switch (a.estado) {
    case "trial":
      return {
        selo: "Teste grátis", cor: "rgb(var(--cor-atencao-texto))",
        titulo: d == null ? "Teste grátis em andamento" : d <= 0 ? "Seu teste termina hoje" : `Seu teste termina em ${dias(d)}`,
        texto: `Tudo está liberado. Para continuar depois do teste, assine por ${formatBRL(a.valor)} por mês.`,
        acao: "Quero assinar",
      };
    case "trial_vencido":
      return { selo: "Teste terminou", cor: "rgb(var(--cor-erro))", titulo: "Seu teste terminou", texto: "O painel está só para consulta: não dá para cadastrar nem alterar nada até assinar. Seus alunos continuam com acesso normal.", acao: "Quero assinar" };
    case "em_atraso":
      return { selo: "Em atraso", cor: "rgb(var(--cor-atencao-texto))", titulo: "Seu mês pago venceu", texto: "Você está na carência: tudo continua liberado por alguns dias. Renove para não ficar só com a consulta.", acao: "Já paguei / quero renovar" };
    case "vencido":
      return { selo: "Vencida", cor: "rgb(var(--cor-erro))", titulo: "Sua assinatura venceu", texto: "O painel está só para consulta até renovar. Seus alunos continuam com acesso normal.", acao: "Já paguei / quero renovar" };
    default:
      return {
        selo: "Ativo", cor: "rgb(var(--cor-marca-texto))",
        titulo: a.planoAte ? `Pago até ${dataBR(a.planoAte)}` : "Plano ativo",
        texto: a.planoAte ? (d != null && d <= 5 ? `${faltaTexto(Math.max(d, 0), "dia", "dias")} para o fim do mês pago. Renove para não interromper.` : "Tudo liberado. A renovação é mensal.") : "Plano ativo, sem data de vencimento.",
        acao: a.planoAte && d != null && d <= 5 ? "Já paguei / quero renovar" : null,
      };
  }
}

// "Meu plano": o plano fixo do personal (R$ 29,90 por mês), a situação da assinatura e o histórico de pagamentos.
export default function Plano() {
  const { data: a, loading, error, reload } = useAssinatura();
  const post = useApiPost();
  const toast = useToast();
  const navigate = useNavigate();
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

  return (
    <div className="px-[18px] pt-6 pb-6 page-enter">
      <BotaoVoltar onClick={() => navigate("/treinador/perfil")}>Perfil</BotaoVoltar>
      <Titulo>Plano e assinatura</Titulo>

      {loading ? (
        <ListaSkeleton />
      ) : error && !a ? (
        <div className="mt-4">
          <ErrorState message={error} onRetry={reload} />
        </div>
      ) : (
        (() => {
          const d = descrever(a);
          // Pedido enviado e ainda dentro de 24h: mostra o estado. Passado esse prazo sem resposta, dá para avisar de novo (o admin é reavisado).
          const jaPediu = (pedido || a.solicitada) && !(a.avisadaEm && !pedido && Date.now() - Date.parse(a.avisadaEm) >= REAVISO_MS);
          return (
            <>
              <Card featured className="mt-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-legenda text-texto-2">{a.plano?.nome || "Foco Personal"}</div>
                    <div className="font-num text-numero-grande text-marca-texto mt-1 leading-none">
                      {formatBRL(a.valor)}
                      <span className="text-corpo text-texto-2 font-semibold"> /mês</span>
                    </div>
                  </div>
                  <Badge color={d.cor} bg={d.cor === "rgb(var(--cor-marca-texto))" ? "rgb(var(--cor-marca) / 0.14)" : suave(d.cor, 14)}>
                    {d.selo}
                  </Badge>
                </div>
                <div className="font-bold text-corpo mt-4">{d.titulo}</div>
                <div className="text-apoio text-texto-2 mt-1 leading-relaxed">{d.texto}</div>

                {(d.acao || a.provisorio) &&
                  (jaPediu || a.provisorio ? (
                    <div className="text-apoio font-bold mt-3 text-marca-texto">Pedido enviado. Confirmamos o pagamento e o mês é somado ao seu plano.</div>
                  ) : (
                    <PrimaryButton onClick={pedir} disabled={enviando}>
                      {enviando ? <Spinner size={16} color="rgb(var(--cor-on-marca))" /> : d.acao}
                    </PrimaryButton>
                  ))}
              </Card>

              {d.acao && (
                <Card className="mt-3">
                  <div className="font-bold text-legenda">Como pagar</div>
                  {a.pix?.chave ? (
                    <>
                      <div className="text-legenda text-texto-2 mt-1 leading-relaxed">
                        Pague {formatBRL(a.valor)} por Pix pelo código abaixo (o valor já vai preenchido) e toque em "{d.acao}". Confirmamos o pagamento e o mês é somado ao seu plano.
                      </div>
                      <PixPagamento pix={{ chave: a.pix.chave, ...RECEBEDOR_PIX }} valorCentavos={a.valor} identificador="ASSINATURA" />
                    </>
                  ) : (
                    <div className="text-legenda text-texto-2 mt-1 leading-relaxed">
                      A chave Pix da assinatura ainda não está disponível aqui. Peça pelo <button onClick={() => navigate("/treinador/suporte")} className="font-bold underline min-h-[44px] inline-flex items-center">Suporte</button>: respondemos em até 1 dia útil. Se já pagou, toque em "{d.acao}" e conferimos.
                    </div>
                  )}
                </Card>
              )}

              <div className="f-secao mt-6 mb-2.5"><h2>O que está incluído</h2></div>
              <Card>
                <ul className="space-y-2">
                  {(a.plano?.recursos || []).map((r) => (
                    <li key={r} className="flex items-start gap-2 text-apoio">
                      <IconCheck size={14} className="mt-0.5 flex-shrink-0 text-marca-texto" />
                      {r}
                    </li>
                  ))}
                </ul>
                <TextoDestacado compacto className="mt-3" texto={"Sem limite de alunos. Seus alunos nunca perdem o acesso por causa da sua assinatura."} />
              </Card>

              <div className="f-secao mt-6 mb-2.5"><h2>Pagamentos</h2></div>
              {a.pagamentos?.length ? (
                <div className="space-y-2">
                  {a.pagamentos.map((p) => (
                    <Card key={p.id} className="!p-3.5 flex items-center justify-between">
                      <div>
                        <div className="font-bold text-legenda">{p.referencia}</div>
                        <div className="text-legenda text-texto-2 mt-0.5">
                          Pago em {dataBR(p.pagoEm)} · vale até {dataBR(p.periodoAte)}
                        </div>
                      </div>
                      <div className="font-num text-corpo text-marca-texto">{formatBRL(p.valor)}</div>
                    </Card>
                  ))}
                </div>
              ) : (
                <div className="text-apoio text-texto-2">Nenhum pagamento ainda.</div>
              )}
            </>
          );
        })()
      )}
    </div>
  );
}
