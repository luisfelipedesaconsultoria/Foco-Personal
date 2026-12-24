import React, { useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { useAutomacoes, useApiPost } from "../../hooks/useData";
import { Card, Chip, ErrorState, ListaSkeleton, inputCls, OutlineButton, Recolhe, TextoDestacado, BotaoPequeno } from "../../components/ui";
import { useToast } from "../../components/Toast";
import { ativarPush } from "../../lib/push";
import { useAuth } from "../../hooks/useAuth";

// Quais textos pertencem a cada automação (a de pagamento tem três momentos). Os avisos de evento têm texto fixo.
const TEXTOS_DA_REGRA = {
  pagamento: [["pagamento_antes", "3 dias antes"], ["pagamento_hoje", "No dia do vencimento"], ["pagamento_atraso", "Em atraso (1 e 7 dias depois)"]],
  treino: [["treino", "Mensagem"]],
  bemestar: [["bemestar", "Mensagem"]],
  resumo: [["resumo", "Mensagem"]],
  avaliacao: [["avaliacao", "Mensagem"]],
};

const GRUPOS = [
  { id: "voce", titulo: "Chegam para você", detalhe: "Push no seu celular quando algo acontece com os alunos." },
  { id: "evento", titulo: "Avisos na hora para o aluno", detalhe: "Saem quando você faz algo no app. Desligar corta o push; o aviso continua no sino do aluno." },
  { id: "auto", titulo: "O app manda sozinho para o aluno", detalhe: "Em horários certos, sem você precisar lembrar." },
];

const ROTULO_ANTECEDENCIA = { 30: "30 min antes", 60: "1 hora antes", 120: "2 horas antes" };

function Interruptor({ ligado, onChange, rotulo, desabilitado }) {
  return (
    <button role="switch" aria-checked={ligado} aria-label={rotulo} onClick={onChange} disabled={desabilitado} className={`relative w-12 h-7 rounded-full flex-shrink-0 transition-colors disabled:opacity-50 ${ligado ? "bg-marca" : "bg-linha"}`}>
      <span className={`absolute top-0.5 w-6 h-6 rounded-full bg-white transition-all ${ligado ? "left-[22px]" : "left-0.5"}`} />
    </button>
  );
}

function EditorTexto({ chave, rotulo, texto, padrao, onSalvar }) {
  const [titulo, setTitulo] = useState(texto.titulo);
  const [corpo, setCorpo] = useState(texto.corpo);
  const mudou = titulo !== texto.titulo || corpo !== texto.corpo;
  return (
    <div className="mt-3">
      <div className="text-legenda font-bold text-texto-2 mb-1">{rotulo}</div>
      <input className={inputCls} aria-label={`Título: ${rotulo}`} value={titulo} onChange={(e) => setTitulo(e.target.value)} maxLength={80} />
      <textarea className={`${inputCls} resize-none mt-2`} rows={3} aria-label={`Mensagem: ${rotulo}`} value={corpo} onChange={(e) => setCorpo(e.target.value)} maxLength={300} />
      <div className="flex items-center gap-4 mt-1">
        <BotaoPequeno disabled={!mudou} onClick={() => onSalvar(chave, { titulo, corpo })}>Salvar texto</BotaoPequeno>
        <BotaoPequeno onClick={() => { setTitulo(padrao.titulo); setCorpo(padrao.corpo); onSalvar(chave, null); }}>Voltar ao padrão</BotaoPequeno>
      </div>
    </div>
  );
}

// Avisos e automações: o personal escolhe quais push chegam para ele, quais o aluno recebe na hora e o que o app manda
// sozinho. Tudo já vem com o que mais faz sentido ligado; o toque no interruptor vale na hora.
export default function Automacoes() {
  const navigate = useNavigate();
  const { treinador } = useOutletContext();
  const { data, loading, error, refetch, reload } = useAutomacoes();
  const post = useApiPost();
  const toast = useToast();
  const [aberto, setAberto] = useState(null);
  const [ajustes, setAjustes] = useState({}); // id -> ligado/desligado aplicado na hora, antes do servidor responder
  const [antecedencia, setAntecedencia] = useState(null);
  const [sumiu, setSumiu] = useState(null);
  const [salvando, setSalvando] = useState(false);
  const { isDemo } = useAuth();
  const [avisosAparelho, setAvisosAparelho] = useState(!!treinador?.pushAtivo);
  const [ativando, setAtivando] = useState(false);

  // O aviso é do aparelho: ativar aqui tira dele a conta que usava antes (aluno ou outra).
  const ativarAvisos = async () => {
    setAtivando(true);
    try {
      if (!isDemo) await ativarPush();
      setAvisosAparelho(true);
      toast("Avisos ativados neste aparelho.", "ok");
    } catch (err) {
      toast(err.message || "Não foi possível ativar os avisos.");
    } finally {
      setAtivando(false);
    }
  };

  const ligado = (r) => (r.id in ajustes ? ajustes[r.id] : r.ativo);

  const alternar = async (r) => {
    const novo = !ligado(r);
    setAjustes((a) => ({ ...a, [r.id]: novo }));
    try {
      await post("/api/automacoes", { ativo: { [r.id]: novo } });
      toast(novo ? `${r.nome}: ligado.` : `${r.nome}: desligado.`, "ok");
      refetch();
    } catch (err) {
      setAjustes((a) => {
        const n = { ...a };
        delete n[r.id];
        return n;
      });
      toast(err.message || "Não foi possível salvar.");
    }
  };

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

  const escolherAntecedencia = async (min) => {
    const antes = antecedencia;
    setAntecedencia(min);
    try {
      await post("/api/automacoes", { antecedenciaMin: min });
      toast(`Lembrete do atendimento: ${ROTULO_ANTECEDENCIA[min]}.`, "ok");
    } catch (err) {
      setAntecedencia(antes);
      toast(err.message || "Não foi possível salvar.");
    }
  };

  const padrao = async () => {
    const ativo = Object.fromEntries(data.regras.map((r) => [r.id, r.padrao]));
    setSalvando(true);
    try {
      await post("/api/automacoes", { ativo, antecedenciaMin: 60 });
      setAjustes(ativo);
      setAntecedencia(60);
      toast("Tudo voltou ao padrão recomendado.", "ok");
      refetch();
    } catch (err) {
      toast(err.message || "Não foi possível salvar.");
    } finally {
      setSalvando(false);
    }
  };

  const alternarSumiu = async () => {
    const novo = !(sumiu ?? data?.sumiu?.ativo);
    setSumiu(novo);
    try {
      await post("/api/config-treinador", { lembretesAuto: novo });
      if (treinador) treinador.lembretesAuto = novo;
      toast(novo ? "Lembretes para quem sumiu ligados." : "Lembretes para quem sumiu desligados.", "ok");
    } catch (err) {
      setSumiu(!novo);
      toast(err.message || "Não foi possível salvar.");
    }
  };

  return (
    <div className="pb-4" data-testid="avisos-automaticos">
      <TextoDestacado compacto className="mt-0.5" texto={"Escolha quais push você e seus alunos recebem. Já vem ligado o que mais faz sentido: mexa só no que quiser."} />

      {loading ? (
        <ListaSkeleton />
      ) : error && !data ? (
        <ErrorState message={error} onRetry={reload} />
      ) : (
        <div className="mt-2">
          {GRUPOS.map((g) => (
            <Recolhe key={g.id} titulo={g.titulo} resumo={g.detalhe} aria-label={g.titulo} data-testid={`automacoes-${g.id}`}>
              <div className="space-y-2.5">
                {data.regras.filter((r) => r.grupo === g.id).map((r) => (
                  <Card key={r.id} className="!p-4 !bg-superficie-2">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <div className="font-bold text-corpo">{r.nome}</div>
                        <div className="text-apoio text-texto-2 mt-1 leading-relaxed">{r.descricao}</div>
                        {!r.padrao && <div className="text-selo font-bold text-texto-2 mt-1.5">Vem desligado por padrão</div>}
                      </div>
                      <Interruptor ligado={ligado(r)} rotulo={r.nome} desabilitado={salvando} onChange={() => alternar(r)} />
                    </div>
                    {r.id === "agenda_lembrete" && ligado(r) && (
                      <div className="mt-3 flex gap-2 flex-wrap" role="radiogroup" aria-label="Quanto tempo antes avisar">
                        {(data.antecedencias || [30, 60, 120]).map((m) => (
                          <Chip key={m} role="radio" aria-checked={(antecedencia ?? data.antecedenciaMin) === m} ativo={(antecedencia ?? data.antecedenciaMin) === m} onClick={() => escolherAntecedencia(m)}>
                            {ROTULO_ANTECEDENCIA[m]}
                          </Chip>
                        ))}
                      </div>
                    )}
                    {r.id === "pagamento" && <div className="text-legenda text-texto-2 mt-2 leading-relaxed">Para as cobranças serem criadas sozinhas todo mês, defina valor e vencimento na ficha de cada aluno e ligue "Cobrar automaticamente".</div>}
                    {r.id === "avaliacao" && <div className="text-legenda text-texto-2 mt-2 leading-relaxed">O intervalo e o modelo de cada aluno ficam na ficha dele.</div>}
                    {r.id === "dicas" && <BotaoPequeno onClick={() => navigate("/treinador/mensagens?aba=enviar&formato=dica")} className="mt-2" data-testid="abrir-dicas-alunos">Escolher dias e dicas</BotaoPequeno>}
                    {TEXTOS_DA_REGRA[r.id] && (
                      <>
                        <BotaoPequeno onClick={() => setAberto(aberto === r.id ? null : r.id)} className="mt-2">
                          {aberto === r.id ? "Fechar mensagem" : "Editar mensagem"}
                        </BotaoPequeno>
                        {aberto === r.id && (
                          <div>
                            {TEXTOS_DA_REGRA[r.id].map(([chave, rotulo]) => (
                              <EditorTexto key={chave + JSON.stringify(data.textos[chave])} chave={chave} rotulo={rotulo} texto={data.textos[chave]} padrao={data.padroes[chave]} onSalvar={(k, t) => salvar({ textos: { [k]: t } }, t ? "Texto salvo." : "Texto padrão restaurado.")} />
                            ))}
                            <div className="text-legenda text-texto-2 mt-1 leading-relaxed">Marcadores que o app preenche: {"{nome}"}, {"{valor}"}, {"{data}"}, {"{treino}"}, {"{treinos}"}, {"{meta}"}.</div>
                          </div>
                        )}
                      </>
                    )}
                  </Card>
                ))}
                {g.id === "voce" && (
                  <Card className="!p-4 !bg-superficie-2" data-testid="avisos-aparelho">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <div className="font-bold text-corpo">Receber neste aparelho</div>
                        <TextoDestacado compacto className="mt-1" texto={"Os push só chegam depois de ativados. Cada aparelho recebe os avisos de uma conta só: a última que ativou."} />
                      </div>
                      {avisosAparelho ? (
                        <span className="text-legenda font-bold text-marca-texto bg-marca-fraca px-2.5 py-1.5 rounded-controle flex-shrink-0">Ativados</span>
                      ) : (
                        <button onClick={ativarAvisos} disabled={ativando} className="bg-marca text-sobre-marca font-extrabold text-legenda px-3.5 min-h-[44px] rounded-controle flex-shrink-0 disabled:opacity-60">
                          {ativando ? "Ativando…" : "Ativar"}
                        </button>
                      )}
                    </div>
                  </Card>
                )}
                {g.id === "auto" && data.alunosComPush && data.alunosComPush.total > 0 && (
                  <Card className="!p-4 !bg-superficie-2" data-testid="alunos-com-push">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <div className="font-bold text-corpo">{data.alunosComPush.comAviso} de {data.alunosComPush.total} alunos com avisos ativados</div>
                        <TextoDestacado compacto className="mt-1" texto={data.alunosComPush.comAviso < data.alunosComPush.total ? "Quem não ativou só vê o aviso dentro do app: o push não chega. Peça para abrir o app e tocar em Ativar avisos no Perfil." : "Todos os alunos ativos recebem os avisos no celular."} />
                      </div>
                      {data.alunosComPush.comAviso < data.alunosComPush.total && (
                        <BotaoPequeno onClick={() => navigate("/treinador/convidar")} className="flex-shrink-0">Convidar</BotaoPequeno>
                      )}
                    </div>
                  </Card>
                )}
                {g.id === "auto" && (
                  <Card className="!p-4 !bg-superficie-2">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="font-bold text-corpo">Quem sumiu</div>
                        <TextoDestacado compacto className="mt-1" texto={"Todo dia às 9h, o aluno que ficou de 3 a 14 dias sem treinar recebe um lembrete. No máximo um a cada 4 dias."} />
                      </div>
                      <Interruptor ligado={sumiu ?? !!data.sumiu?.ativo} rotulo="Lembretes para quem sumiu" desabilitado={salvando} onChange={alternarSumiu} />
                    </div>
                  </Card>
                )}
              </div>
            </Recolhe>
          ))}
          <div className="mt-3">
            <OutlineButton onClick={padrao} disabled={salvando}>Voltar tudo ao padrão recomendado</OutlineButton>
            <OutlineButton onClick={() => navigate("/treinador/financeiro")}>Ir para o Financeiro</OutlineButton>
          </div>
        </div>
      )}
    </div>
  );
}
