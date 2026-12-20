import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { NoCampo, Titulo } from "../../components/Campo";
import BotaoVoltar from "../../components/BotaoVoltar";
import GuiaDoTeste, { decorrido } from "../../components/treino/GuiaDoTeste";
import { Card, ErrorState, ListaSkeleton, OutlineButton, PrimaryButton } from "../../components/ui";
import { useToast } from "../../components/Toast";
import { useRegistrarPedidoDeTestes, useTestesPedidosAluno } from "../../hooks/useData";
import { nomeLimpo } from "../../lib/metodos";
import { num, protocolo } from "../../lib/testes";
import { IconCheck } from "../../icons";

const PRIORIDADE = { essencial: "Essencial", recomendado: "Recomendado", opcional: "Opcional" };
const UNIDADE = { s: "segundos", m: "metros", min: "minutos", cm: "centímetros", reps: "repetições", passos: "passos" };

// Testes de entrada que o personal (ou o app, pelo que você contou) pediu para fazer em casa. Só testes simples e seguros:
// cada um tem o guia passo a passo e o relógio; você digita o resultado e manda tudo de uma vez. Dá para pular um teste.
export default function TestesPedidos() {
  const navigate = useNavigate();
  const toast = useToast();
  const { data, loading, error, reload, refetch } = useTestesPedidosAluno();
  const registrar = useRegistrarPedidoDeTestes();
  const [valores, setValores] = useState({});
  const [pulados, setPulados] = useState([]);
  const [guia, setGuia] = useState(null); // nome do teste com o guia aberto
  const [aba, setAba] = useState("preparar");
  const [passos, setPassos] = useState([]);
  const [cron, setCron] = useState(null);
  const [enviando, setEnviando] = useState(false);

  const pedido = data ? data.pedido : null;
  const pendentes = pedido ? pedido.testes.filter((t) => t.estado === "pendente") : [];
  const resolvidos = pedido ? pedido.testes.filter((t) => t.estado !== "pendente") : [];
  const preenchidos = pendentes.filter((t) => num(valores[t.nome]) > 0);
  const podeEnviar = preenchidos.length > 0 || pulados.length > 0;

  const abrirGuia = (nome) => { setGuia(nome); setAba("preparar"); setPassos([]); setCron(null); };
  const def = guia ? protocolo(guia) : null;
  const usarTempo = () => {
    const seg = decorrido(cron);
    if (!(seg > 0) || !def || def.medida !== "valor") return;
    const v = def.unidade === "min" ? Math.round((seg / 60) * 100) / 100 : Math.round(seg * 100) / 100;
    setValores((x) => ({ ...x, [guia]: String(v).replace(".", ",") }));
    setGuia(null);
  };

  const enviar = async () => {
    setEnviando(true);
    try {
      const r = await registrar(pedido.id, preenchidos.map((t) => ({ nome: t.nome, valor: num(valores[t.nome]) })), pulados);
      toast(r.concluido ? "Pronto! Seu personal já recebeu os resultados." : "Resultados enviados. Dá para fazer os outros depois.", "ok");
      setValores({});
      setPulados([]);
      await refetch();
      if (r.concluido) navigate("/aluno/avaliacao", { replace: true });
    } catch (err) {
      toast(err.message || "Não foi possível enviar agora. Tente de novo.");
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="px-[18px] pt-4 pb-4 page-enter" data-testid="testes-pedidos">
      <NoCampo><BotaoVoltar onClick={() => navigate("/aluno")}>Início</BotaoVoltar></NoCampo>
      <Titulo>Seus testes de entrada</Titulo>
      <div className="text-[0.8125rem] text-muted mt-0.5 leading-relaxed">Poucos minutos, em casa. Pare se sentir dor, tontura ou falta de ar.</div>

      {loading ? (
        <ListaSkeleton />
      ) : error && !data ? (
        <ErrorState message={error} onRetry={reload} />
      ) : !pedido ? (
        <Card className="mt-5 text-[0.875rem] text-muted" data-testid="testes-vazio">Nenhum teste esperando por você. Quando seu personal pedir, ele aparece aqui.</Card>
      ) : (
        <>
          <div className="mt-4 space-y-2.5">
            {pendentes.map((t) => {
              const un = UNIDADE[t.unidade] || t.unidade;
              const pulado = pulados.includes(t.nome);
              return (
                <Card key={t.nome} className={pulado ? "opacity-60" : ""} data-testid={`teste-${t.nome}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-bold text-[0.9375rem] leading-snug">{nomeLimpo(t.nome)}</div>
                      <div className="text-[0.75rem] text-muted mt-0.5 leading-relaxed">{t.motivo}</div>
                    </div>
                    <span className="text-[0.6875rem] font-extrabold uppercase tracking-wider text-muted flex-shrink-0 mt-0.5">{PRIORIDADE[t.prioridade]}</span>
                  </div>
                  <div className="flex items-center gap-2 mt-3">
                    <input
                      inputMode="decimal"
                      autoComplete="off"
                      value={valores[t.nome] || ""}
                      disabled={pulado}
                      onChange={(e) => setValores((x) => ({ ...x, [t.nome]: e.target.value.replace(/[^0-9,.]/g, "").slice(0, 8) }))}
                      placeholder={un}
                      aria-label={`Resultado de ${nomeLimpo(t.nome)} em ${un}`}
                      className="flex-1 min-w-0 min-h-[48px] rounded-[12px] bg-surface2 border border-line px-3 text-[1rem] font-bold"
                      data-testid={`resultado-${t.nome}`}
                    />
                    <button type="button" onClick={() => abrirGuia(t.nome)} className="min-h-[48px] px-3 rounded-[12px] border border-line bg-surface text-[0.8125rem] font-bold toque" data-testid={`guia-${t.nome}`}>Ver o guia</button>
                  </div>
                  <button type="button" onClick={() => setPulados((p) => (pulado ? p.filter((x) => x !== t.nome) : [...p, t.nome]))} className="min-h-[44px] mt-1 text-[0.8125rem] font-bold text-muted underline toque" data-testid={`pular-${t.nome}`}>{pulado ? "Desfazer" : "Não consigo fazer este"}</button>
                </Card>
              );
            })}
            {resolvidos.map((t) => (
              <div key={t.nome} className="flex items-center gap-2 px-1 min-h-[44px] text-[0.8125rem] text-muted">
                <IconCheck size={16} />
                <span>{nomeLimpo(t.nome)} · {t.estado === "feito" ? "feito" : "pulado"}</span>
              </div>
            ))}
          </div>
          <div className="mt-5">
            <PrimaryButton onClick={enviar} disabled={!podeEnviar || enviando} data-testid="testes-enviar">{enviando ? "Enviando…" : `Enviar resultados${preenchidos.length ? ` (${preenchidos.length})` : ""}`}</PrimaryButton>
            <OutlineButton onClick={() => navigate("/aluno")}>Fazer depois</OutlineButton>
          </div>
        </>
      )}

      {guia && def && (
        <GuiaDoTeste
          def={def}
          titulo={nomeLimpo(guia)}
          aba={aba}
          onAba={setAba}
          feitos={passos}
          onPasso={(i) => setPassos((l) => (l.includes(i) ? l.filter((x) => x !== i) : [...l, i]))}
          cron={cron}
          onIniciar={() => setCron((c) => ({ base: c ? c.base : 0, inicio: Date.now() }))}
          onParar={() => setCron((c) => (c ? { base: (c.base || 0) + (c.inicio ? Date.now() - c.inicio : 0), inicio: null } : c))}
          onZerar={() => setCron(null)}
          onUsar={usarTempo}
          onClose={() => setGuia(null)}
        />
      )}
    </div>
  );
}
