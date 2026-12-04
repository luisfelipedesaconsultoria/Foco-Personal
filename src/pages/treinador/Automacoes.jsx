import React, { useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { useAutomacoes, useApiPost } from "../../hooks/useData";
import { Card, ErrorState, ListaSkeleton, inputCls, OutlineButton } from "../../components/ui";
import { useToast } from "../../components/Toast";
import { IconChevronLeft } from "../../icons";

// Quais textos pertencem a cada automação (a de pagamento tem três momentos).
const TEXTOS_DA_REGRA = {
  pagamento: [["pagamento_antes", "3 dias antes"], ["pagamento_hoje", "No dia do vencimento"], ["pagamento_atraso", "Em atraso (1 e 7 dias depois)"]],
  treino: [["treino", "Mensagem"]],
  bemestar: [["bemestar", "Mensagem"]],
  resumo: [["resumo", "Mensagem"]],
  avaliacao: [["avaliacao", "Mensagem"]],
};

function Interruptor({ ligado, onChange, rotulo, desabilitado }) {
  return (
    <button role="switch" aria-checked={ligado} aria-label={rotulo} onClick={onChange} disabled={desabilitado} className={`relative w-11 h-6 rounded-full flex-shrink-0 transition-colors disabled:opacity-50 ${ligado ? "bg-green" : "bg-line"}`}>
      <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white transition-all ${ligado ? "left-[22px]" : "left-0.5"}`} />
    </button>
  );
}

function EditorTexto({ chave, rotulo, texto, padrao, onSalvar }) {
  const [titulo, setTitulo] = useState(texto.titulo);
  const [corpo, setCorpo] = useState(texto.corpo);
  const mudou = titulo !== texto.titulo || corpo !== texto.corpo;
  return (
    <div className="mt-3">
      <div className="text-[0.75rem] font-bold text-muted mb-1">{rotulo}</div>
      <input className={inputCls} aria-label={`Título: ${rotulo}`} value={titulo} onChange={(e) => setTitulo(e.target.value)} maxLength={80} />
      <textarea className={`${inputCls} resize-none mt-2`} rows={3} aria-label={`Mensagem: ${rotulo}`} value={corpo} onChange={(e) => setCorpo(e.target.value)} maxLength={300} />
      <div className="flex items-center gap-4 mt-1">
        <button disabled={!mudou} onClick={() => onSalvar(chave, { titulo, corpo })} className="min-h-[44px] text-[0.8125rem] font-bold text-greenText disabled:opacity-40">Salvar texto</button>
        <button onClick={() => { setTitulo(padrao.titulo); setCorpo(padrao.corpo); onSalvar(chave, null); }} className="min-h-[44px] text-[0.8125rem] text-muted underline">Voltar ao padrão</button>
      </div>
    </div>
  );
}

// Automações: o que o app manda sozinho ao aluno, ligado ou desligado, com o texto editável.
export default function Automacoes() {
  const navigate = useNavigate();
  const { treinador } = useOutletContext();
  const { data, loading, error, refetch, reload } = useAutomacoes();
  const post = useApiPost();
  const toast = useToast();
  const [aberto, setAberto] = useState(null);
  const [salvando, setSalvando] = useState(false);
  const [sumiu, setSumiu] = useState(null);

  const salvar = async (corpo, ok) => {
    setSalvando(true);
    try {
      await post("/api/automacoes", corpo);
      toast(ok, "ok");
      refetch();
    } catch (err) {
      toast(err.message || "Não foi possível salvar.");
    } finally {
      setSalvando(false);
    }
  };

  const alternarSumiu = async () => {
    const novo = !(sumiu ?? data?.sumiu?.ativo);
    setSalvando(true);
    try {
      await post("/api/config-treinador", { lembretesAuto: novo });
      setSumiu(novo);
      if (treinador) treinador.lembretesAuto = novo;
      toast(novo ? "Lembretes para quem sumiu ligados." : "Lembretes para quem sumiu desligados.", "ok");
    } catch (err) {
      toast(err.message || "Não foi possível salvar.");
    } finally {
      setSalvando(false);
    }
  };

  return (
    <div className="px-[18px] pt-4 pb-4 page-enter">
      <button onClick={() => navigate(-1)} className="inline-flex items-center gap-1 min-h-[44px] text-[0.8125rem] font-bold text-muted -ml-1">
        <IconChevronLeft size={14} /> Voltar
      </button>
      <h1 className="font-display text-[1.3125rem] font-bold">Automações</h1>
      <div className="text-[0.8125rem] text-muted mt-0.5 leading-relaxed">O app manda esses avisos por você, no push e no feed do aluno. No máximo um lembrete de treino por dia, e nada duas vezes.</div>

      {loading ? (
        <ListaSkeleton />
      ) : error && !data ? (
        <ErrorState message={error} onRetry={reload} />
      ) : (
        <div className="space-y-3 mt-4">
          {data.regras.map((r) => (
            <Card key={r.id} className="!p-4">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="font-bold text-[0.9375rem]">{r.nome}</div>
                  <div className="text-[0.8125rem] text-muted mt-1 leading-relaxed">{r.descricao}</div>
                </div>
                <Interruptor ligado={r.ativo} rotulo={r.nome} desabilitado={salvando} onChange={() => salvar({ ativo: { [r.id]: !r.ativo } }, r.ativo ? `${r.nome} desligado.` : `${r.nome} ligado.`)} />
              </div>
              {r.id === "pagamento" && <div className="text-[0.75rem] text-muted mt-2 leading-relaxed">Para as cobranças serem criadas sozinhas todo mês, defina valor e vencimento na ficha de cada aluno e ligue "Cobrar automaticamente".</div>}
              {r.id === "avaliacao" && <div className="text-[0.75rem] text-muted mt-2 leading-relaxed">O intervalo e o modelo de cada aluno ficam na ficha dele.</div>}
              <button onClick={() => setAberto(aberto === r.id ? null : r.id)} className="mt-2 min-h-[44px] text-[0.8125rem] font-bold text-greenText">
                {aberto === r.id ? "Fechar mensagem" : "Editar mensagem"}
              </button>
              {aberto === r.id && (
                <div>
                  {TEXTOS_DA_REGRA[r.id].map(([chave, rotulo]) => (
                    <EditorTexto key={chave + JSON.stringify(data.textos[chave])} chave={chave} rotulo={rotulo} texto={data.textos[chave]} padrao={data.padroes[chave]} onSalvar={(k, t) => salvar({ textos: { [k]: t } }, t ? "Texto salvo." : "Texto padrão restaurado.")} />
                  ))}
                  <div className="text-[0.75rem] text-muted mt-1 leading-relaxed">Marcadores que o app preenche: {"{nome}"}, {"{valor}"}, {"{data}"}, {"{treino}"}, {"{treinos}"}, {"{meta}"}.</div>
                </div>
              )}
            </Card>
          ))}

          <Card className="!p-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="font-bold text-[0.9375rem]">Quem sumiu</div>
                <div className="text-[0.8125rem] text-muted mt-1 leading-relaxed">Todo dia às 9h, o aluno que ficou de 3 a 14 dias sem treinar recebe um lembrete. No máximo um a cada 4 dias.</div>
              </div>
              <Interruptor ligado={sumiu ?? !!data.sumiu?.ativo} rotulo="Lembretes para quem sumiu" desabilitado={salvando} onChange={alternarSumiu} />
            </div>
          </Card>
          <OutlineButton onClick={() => navigate("/treinador/financeiro")}>Ir para o Financeiro</OutlineButton>
        </div>
      )}
    </div>
  );
}
