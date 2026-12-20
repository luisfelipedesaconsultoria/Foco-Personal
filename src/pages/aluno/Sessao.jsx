import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useTreinoAtribuido, useMarcarSerie, useConcluirExercicio, useHistoricoTreino, useReiniciarTreino, useProximoDia, useTrocarDia, usePagamentos, useSessaoTreino, useApiPost, useExerciciosParaTroca, useSincronizarTreino, useFilaTreino } from "../../hooks/useData";
import { ehFalhaDeRede } from "../../lib/treinoOffline";
import { useAuth } from "../../hooks/useAuth";
import { useToast } from "../../components/Toast";
import { BarraProgresso, PrimaryButton, OutlineButton, Spinner, Confete, Sheet, ErrorState, inputCls } from "../../components/ui";
import VideoExercicio from "../../components/VideoExercicio";
import { descansoPadrao } from "../../components/Descanso";
import { Contador, SerieChips, MetodoChip, MetodoSheet, FeedbackSheet, GravarTecnica, TelaDescanso, EscalaEsforco, Numero } from "../../components/treino/TreinoUI";
import { unidadeDoExercicio, nomeLimpo, metodoVisivel, agruparBlocos, METODOS, capturaDoMetodo, extrasIniciais, extrasParaEnviar, volumeDosExtras } from "../../lib/metodos";
import { demoAluno } from "../../lib/demoData";
import { sugerirSubstitutos } from "../../lib/substitutos";
import BlocoTreino, { UltimaVez } from "../../components/treino/BlocoTreino";
import CardioNoTreino from "../../components/treino/CardioNoTreino";
import TelaExercicio from "../../components/treino/TelaExercicio";
import { useTreinoAluno } from "../../context/TreinoAluno";
import { ChipMeta } from "../../components/aula/MetaUI";
import { hojeISO } from "../../lib/format";
import CompartilharImagem from "../../components/CompartilharImagem";
import Contagem from "../../components/Contagem";
import { identidadeDoAluno } from "../../lib/cartaoImagem";
import { marcarAluno } from "../../lib/mesa";
import { suave } from "../../lib/tema";
import { IconClose, IconCheck, IconDumbbell, IconBolt, IconFlame, IconHeartbeat, IconTrophy, IconStop, IconChevronRight } from "../../icons";
import BlockedScreen from "./BlockedScreen";

const MARCA = "rgb(var(--c-marca))";
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const duracaoCurta = (s) => (s >= 3600 ? `${Math.floor(s / 3600)} h ${String(Math.round((s % 3600) / 60)).padStart(2, "0")}` : `${Math.max(1, Math.round(s / 60))} min`);
const ROTULO_UNIDADE = { reps: "Repetições", min: "Minutos", s: "Segundos", m: "Metros" };

const semAcentoSessao = (t) => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

function ListaTroca({ titulo, subtitulo, itens, trocando, onEscolher }) {
  return (
    <section>
      {titulo && (
        <div className="mb-2 px-0.5">
          <div className="text-[0.75rem] font-extrabold tracking-wider uppercase text-muted">{titulo}</div>
          {subtitulo && <div className="text-[0.75rem] text-muted mt-0.5">{subtitulo}</div>}
        </div>
      )}
      <div className="space-y-1.5">
        {itens.map(({ e, motivo }) => (
          <button key={e.id} onClick={() => onEscolher(e)} disabled={!!trocando} className="w-full flex items-center justify-between gap-3 min-h-[52px] rounded-[14px] bg-surface2 px-3.5 py-2 text-left disabled:opacity-60 toque">
            <span className="min-w-0">
              <span className="block font-bold text-[0.875rem] break-words">{nomeLimpo(e.nome)}</span>
              {motivo && <span className="block text-[0.75rem] text-muted break-words">{motivo}</span>}
            </span>
            {trocando === e.id && <Spinner size={16} />}
          </button>
        ))}
      </div>
    </section>
  );
}

// Atendimento presencial: o personal troca o exercício da vez por outro da biblioteca (aparelho ocupado, dor, ajuste).
// Vale só para o dia de hoje; o programa do aluno não muda. É um componente à parte porque só o personal lê a biblioteca.
function TrocarExercicio({ ex, hoje = [], comoAluno = false, onClose, onTrocado }) {
  const { data: lista, loading } = useExerciciosParaTroca(comoAluno);
  const post = useApiPost();
  const toast = useToast();
  const [busca, setBusca] = useState("");
  const [trocando, setTrocando] = useState(null);
  const termo = semAcentoSessao(busca.trim());
  const achados = termo ? (lista || []).filter((e) => semAcentoSessao(`${e.nome} ${e.grupoMuscular || ""}`).includes(termo)).slice(0, 30) : [];
  // Sem busca: só o que realmente substitui (mesmo movimento, mesma unidade), do mais parecido ao menos parecido.
  const sugestoes = useMemo(() => sugerirSubstitutos({ nome: ex.nome }, lista || [], { excluir: hoje }), [lista, ex.nome, hoje.join("|")]); // eslint-disable-line react-hooks/exhaustive-deps
  const escolher = async (e) => {
    setTrocando(e.id);
    try {
      await post("/api/treinos-atribuidos?acao=trocar-exercicio", comoAluno ? { exercicioId: ex.id, substitutoId: e.id } : { exercicioId: ex.id, nome: e.nome, videoUrl: e.videoUrl || undefined, dica: e.explicacao || undefined });
      toast(`Trocado por ${e.nome} (só hoje).`, "ok");
      onTrocado();
    } catch (err) {
      toast(err.message || "Não foi possível trocar agora.");
      setTrocando(null);
    }
  };
  return (
    <Sheet title="Trocar exercício de hoje" onClose={onClose}>
      <div className="text-[0.8125rem] text-muted -mt-2 mb-3 leading-relaxed">No lugar de <b>{nomeLimpo(ex.nome)}</b>. As séries ficam como estão e {comoAluno ? "o seu programa" : "o programa do aluno"} não muda.</div>
      <input className={inputCls} placeholder="Buscar outro exercício ou músculo" aria-label="Buscar exercício" value={busca} onChange={(e) => setBusca(e.target.value)} autoFocus />
      <div className="mt-3 max-h-[52vh] overflow-y-auto space-y-4">
        {loading && !lista ? <div className="py-6 flex justify-center"><Spinner size={20} color={MARCA} /></div> : null}
        {termo ? (
          <ListaTroca itens={achados.map((e) => ({ e, motivo: e.grupoMuscular || "" }))} trocando={trocando} onEscolher={escolher} />
        ) : (
          <>
            {sugestoes.diretos.length > 0 && <ListaTroca titulo="Substitutos diretos" subtitulo="Mesmo movimento, no mesmo formato de série" itens={sugestoes.diretos} trocando={trocando} onEscolher={escolher} />}
            {sugestoes.musculo.length > 0 && <ListaTroca titulo="Mesmo músculo, outro movimento" itens={sugestoes.musculo} trocando={trocando} onEscolher={escolher} />}
            {!loading && !sugestoes.diretos.length && !sugestoes.musculo.length && <div className="text-[0.8125rem] text-muted py-3">Não achei um substituto direto para este exercício. Busque pelo nome ou pelo músculo.</div>}
          </>
        )}
        {termo && !loading && !achados.length && <div className="text-[0.8125rem] text-muted py-3">Nenhum exercício encontrado.</div>}
      </div>
    </Sheet>
  );
}

// `atendimento` ({ alunoId, nome }): o personal está atendendo o aluno presencialmente e lança o treino no próprio celular.
export default function Sessao({ atendimento = null, faixaMesa = null }) {
  const navigate = useNavigate();
  const casa = atendimento ? `/treinador/atendimento/${atendimento.alunoId}` : "/aluno";
  // O menu onde se escolhe o treino do dia: a aba Treino do atendimento, ou a tela Treino do aluno.
  const menuTreino = atendimento ? `/treinador/atendimento/${atendimento.alunoId}?aba=treino` : "/aluno/treino";
  const toast = useToast();
  const [params] = useSearchParams();
  const { isDemo, profile } = useAuth();
  // O personal sempre troca no atendimento; o aluno só troca se o personal liberou (Combinados > Treino).
  const podeTrocar = !!atendimento || !!(isDemo ? demoAluno : profile?.aluno)?.regras?.treino?.trocaExercicio;
  const { data: treino, loading, error: erroTreino, refetch, reload } = useTreinoAtribuido();
  const { data: historico } = useHistoricoTreino();
  const { data: pagamentos } = usePagamentos();
  const marcarSerie = useMarcarSerie();
  const sincronizar = useSincronizarTreino();
  // Sem sinal no meio do treino: o que o aluno marca fica guardado no aparelho e segue sozinho quando a rede volta.
  const offline = useFilaTreino();
  const guardar = offline.ativa && !atendimento;
  const avisouSemSinal = useRef(false);
  const [sincronizando, setSincronizando] = useState(false);
  const sincronizou = useRef(false);
  const concluirExercicio = useConcluirExercicio();
  const reiniciarTreino = useReiniciarTreino();
  const proximoDia = useProximoDia();
  const trocarDia = useTrocarDia();
  const [escolhendo, setEscolhendo] = useState(false); // lista de treinos do programa, para trocar no meio da sessão
  const { iniciar, finalizar, descartar } = useSessaoTreino();
  const [descartando, setDescartando] = useState(null); // { id? }: pedindo confirmação para não registrar o treino
  const [descartandoOcupado, setDescartandoOcupado] = useState(false);
  const [trocando, setTrocando] = useState(false);
  const post = useApiPost();
  const [resumoEnviado, setResumoEnviado] = useState(false);
  const aoVivo = useTreinoAluno(); // o bracelete: do aluno, no app dele, ou do aluno atendido, no celular do personal
  useEffect(() => {
    if (aoVivo?.treino?.aguardando && !aoVivo.naAula) aoVivo.comecarTreino();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aoVivo?.treino?.aguardando]);
  const [cardioFim, setCardioFim] = useState(null); // o que o bracelete mediu neste treino: { sessao } ou { pendente: true }

  const [sessao, setSessao] = useState(null); // { id, iniciadaEm }
  const [agora, setAgora] = useState(Date.now());
  const inicioLocal = useRef(Date.now());
  const [locais, setLocais] = useState(() => offline.marcado().locais); // "exId:i" -> { reps, carga } feitas agora (vale até o servidor responder); reabrindo o app, volta o que ainda está na fila
  const [fechados, setFechados] = useState(() => offline.marcado().fechados); // exId -> { parcial }
  const [focoId, setFocoId] = useState(params.get("ex") || null);
  const [valores, setValores] = useState({});
  const [extras, setExtras] = useState({}); // o que o método da série pede além de reps e carga (drops, mini-séries...)
  const [descanso, setDescanso] = useState(null);
  const [feedback, setFeedback] = useState(null); // { ex, parcial }
  const [salvandoFb, setSalvandoFb] = useState(false);
  const [metodoAberto, setMetodoAberto] = useState(null);
  const [valoresBloco, setValoresBloco] = useState({}); // exId -> { reps, carga } da rodada em andamento
  const [roteiro, setRoteiro] = useState(false);
  const [saindo, setSaindo] = useState(false);
  const [encerrandoAgora, setEncerrandoAgora] = useState(false);
  const [esforco, setEsforco] = useState(null);
  const [comentario, setComentario] = useState("");
  const [salvandoFim, setSalvandoFim] = useState(false);
  const [resultado, setResultado] = useState(null);
  const [avancando, setAvancando] = useState(false);
  const fezAlgo = useRef(false);
  // Salvamento em segundo plano: a tela avança no toque e as séries vão para o servidor em fila, na ordem.
  const fila = useRef(Promise.resolve());
  const pendentes = useRef(new Set()); // "exId:i" ainda não confirmadas pelo servidor
  const ultimoToque = useRef(0);

  // Treino de hoje velho (o de ontem já foi feito, ou virou a semana do ciclo): renova antes de mostrar os exercícios.
  const aguardandoSync = sincronizando || (!atendimento && !sincronizou.current && !!treino?.programa?.sincronizar);
  useEffect(() => {
    if (atendimento || sincronizou.current || !treino?.programa?.sincronizar) return;
    sincronizou.current = true;
    setSincronizando(true);
    sincronizar()
      .then(() => refetch())
      .catch(() => {})
      .finally(() => setSincronizando(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [treino, atendimento]);

  const exercicios = useMemo(() => treino?.treinoHoje?.exercicios || [], [treino]);
  const serieFeita = (ex, i) => locais[`${ex.id}:${i}`] || (ex.series?.[i]?.feita ? { reps: ex.series[i].reps, carga: ex.series[i].carga, extras: ex.series[i].extras } : null);
  const nFeitas = (ex) => (ex.series || []).filter((_, i) => serieFeita(ex, i)).length;
  const encerrado = (ex) => !!(ex.concluido || fechados[ex.id] || ((ex.series || []).length > 0 && nFeitas(ex) === ex.series.length));
  const parcialDe = (ex) => !!(ex.parcial || fechados[ex.id]?.parcial);

  const totalSeries = exercicios.reduce((a, e) => a + (e.series?.length || 0), 0);
  const feitas = exercicios.reduce((a, e) => a + nFeitas(e), 0);
  const abertos = exercicios.filter((e) => !encerrado(e));
  const ex = exercicios.find((e) => e.id === focoId && !encerrado(e)) || abertos[0] || null;
  const idxEx = ex ? exercicios.indexOf(ex) : -1;
  const idxSerie = ex ? ex.series.findIndex((_, i) => !serieFeita(ex, i)) : -1;
  const serie = ex && idxSerie >= 0 ? ex.series[idxSerie] : null;
  const terminou = exercicios.length > 0 && abertos.length === 0;
  const un = ex ? unidadeDoExercicio(ex.nome) : unidadeDoExercicio("");
  const ultima = ex ? historico?.ultimas?.[ex.nome] : null;
  const sugestao = ex ? historico?.sugestoes?.[ex.nome] : null;
  // Carga que cada série começa mostrando: a prescrita (ou a da última vez) e, se o aluno já mudou a carga numa série
  // anterior deste exercício, essa carga vale para as próximas. Ele preenche uma vez e segue em frente, sem digitar a cada série.
  const cargaPrevista = (e, i) => {
    const ult = historico?.ultimas?.[e.nome]?.series;
    return e.series?.[i]?.carga ?? ult?.[i]?.carga ?? ult?.[(ult?.length || 1) - 1]?.carga ?? null;
  };
  const cargaInicial = (e, indice) => {
    let carga = cargaPrevista(e, indice);
    for (let i = 0; i < indice; i += 1) {
      const f = serieFeita(e, i);
      if (f && f.carga != null && f.carga !== cargaPrevista(e, i)) carga = f.carga;
    }
    return carga;
  };
  // A carga que o aluno está pondo agora vale para as séries que faltam (aparece nelas e entra sozinha quando chegar a vez).
  const cargaMudou = !!ex && !!serie && valores.carga != null && valores.carga !== cargaPrevista(ex, idxSerie);
  const cargaDasSeries = (i) => {
    if (!ex || un.sem_carga || idxSerie < 0) return null;
    if (i === idxSerie) return valores.carga ?? null;
    return i > idxSerie ? (cargaMudou ? valores.carga : cargaInicial(ex, i)) : null;
  };
  const progresso = totalSeries ? exercicios.reduce((a, e) => a + (encerrado(e) ? e.series.length : nFeitas(e)), 0) / totalSeries : 0;

  // Blocos (bi-set, super-set, tri-set, circuito...): exercícios seguidos com o mesmo método de bloco ficam numa
  // tela só, na ordem em que serão feitos. Uma rodada = uma série de cada exercício.
  const blocos = useMemo(() => agruparBlocos(exercicios), [exercicios]);
  const blocoAtual = ex ? blocos.find((b) => b.itens.some((i) => i.id === ex.id)) : null;
  const emBloco = !!(blocoAtual && blocoAtual.bloco);
  const abertosDoBloco = emBloco ? blocoAtual.itens.filter((i) => !encerrado(i)) : [];
  const rodadaBloco = emBloco && abertosDoBloco.length ? Math.min(...abertosDoBloco.map((i) => nFeitas(i))) : 0;
  const daRodada = emBloco ? abertosDoBloco.filter((i) => nFeitas(i) === rodadaBloco) : [];
  const ativoBloco = emBloco ? daRodada.find((i) => i.id === focoId) || daRodada[0] || null : null;
  // Registro próprio do método prescrito (drop set: carga e repetições do drop; rest-pause: repetições depois da pausa...). Em bloco não se aplica.
  const captura = ex && serie && !emBloco ? capturaDoMetodo(ex.metodo, { carga: valores.carga, reps: valores.reps, serieIdx: idxSerie, nSeries: ex.series.length }) : null;

  // Abre a sessão de treino (se já houver uma aberta, continua nela: o cronômetro não zera ao recarregar).
  useEffect(() => {
    if (!exercicios.length || sessao) return;
    let vivo = true;
    iniciar()
      .then((r) => {
        // Atendimento com vários alunos: o botão dele no topo passa a mostrar "treinando".
        if (atendimento && r?.sessao) marcarAluno(atendimento.alunoId, "treinando");
        if (vivo && r?.sessao) setSessao({ id: r.sessao.id, iniciadaEm: r.sessao.iniciadaEm });
      })
      .catch(() => {});
    return () => {
      vivo = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exercicios.length]);

  useEffect(() => {
    const t = setInterval(() => setAgora(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const decorrido = Math.max(0, Math.round((agora - (sessao?.iniciadaEm && !isDemo ? Date.parse(sessao.iniciadaEm) : inicioLocal.current)) / 1000));

  // Valor inicial de cada série: o que o treino prescreve, senão a carga da última vez.
  const chave = ex ? `${ex.id}:${idxSerie}` : "";
  useEffect(() => {
    if (!ex || !serie) {
      setExtras({});
      return setValores({});
    }
    const inicial = { reps: serie.reps ?? (un.chave === "reps" ? 10 : un.chave === "min" ? 10 : 30), carga: un.sem_carga ? null : cargaInicial(ex, idxSerie) };
    const cap = capturaDoMetodo(ex.metodo, { carga: inicial.carga, reps: inicial.reps, serieIdx: idxSerie, nSeries: ex.series.length });
    const iniciais = extrasIniciais(cap);
    setExtras(iniciais);
    // Cluster e 21s: as repetições da série são a soma dos blocos.
    const soma = cap?.somaReps ? cap.somaReps.reduce((t, id) => t + (Number(iniciais[id]) || 0), 0) : 0;
    setValores(soma > 0 ? { ...inicial, reps: soma } : inicial);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chave]);

  // Um campo do registro do método mudou. Nos métodos de soma (cluster, 21s), o total de repetições acompanha.
  const mudarExtra = (id, v) => {
    const novo = { ...extras, [id]: v };
    setExtras(novo);
    if (captura?.somaReps?.includes(id)) {
      const soma = captura.somaReps.reduce((t, k) => t + (Number(novo[k]) || 0), 0);
      if (soma > 0) setValores((x) => ({ ...x, reps: soma }));
    }
  };
  const abrirLinhaExtra = (i) => {
    const novo = { ...extras };
    for (const c of captura?.linhas?.[i]?.campos || []) if (c.padrao != null) novo[c.id] = c.padrao;
    setExtras(novo);
    if (captura?.somaReps) {
      const soma = captura.somaReps.reduce((t, k) => t + (Number(novo[k]) || 0), 0);
      if (soma > 0) setValores((x) => ({ ...x, reps: soma }));
    }
  };

  const ajustar = (campo, delta, passo, min) => () =>
    setValores((v) => {
      const atual = v[campo] ?? (campo === "carga" ? 0 : 1);
      const novo = Math.max(min, Math.round((atual + delta * passo) * 100) / 100);
      return { ...v, [campo]: campo === "carga" && novo === 0 ? null : novo };
    });

  // Valor inicial do exercício ativo do bloco: o que o treino prescreve, senão a carga da última vez.
  const chaveBloco = ativoBloco ? `${ativoBloco.id}:${rodadaBloco}` : "";
  useEffect(() => {
    if (!ativoBloco) return;
    const e = ativoBloco;
    const s = e.series[rodadaBloco];
    const u = unidadeDoExercicio(e.nome);
    setValoresBloco((v) => ({ ...v, [e.id]: { reps: s?.reps ?? (u.chave === "reps" ? 10 : u.chave === "min" ? 10 : 30), carga: u.sem_carga ? null : cargaInicial(e, rodadaBloco) } }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chaveBloco]);
  const ajustarBloco = (id, campo, delta, passo, min) => () =>
    setValoresBloco((v) => {
      const atual = v[id]?.[campo] ?? (campo === "carga" ? 0 : 1);
      const novo = Math.max(min, Math.round((atual + delta * passo) * 100) / 100);
      return { ...v, [id]: { ...v[id], [campo]: campo === "carga" && novo === 0 ? null : novo } };
    });

  const hoje = hojeISO();
  const bloqueado = !isDemo && !atendimento && (pagamentos || []).some((p) => p.status === "pendente" && String(p.data).slice(0, 10) < hoje);

  const vibrar = (padrao) => {
    try {
      // O navegador só deixa vibrar depois de um toque do usuário; antes disso, só reclama no console.
      if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
      navigator.vibrate?.(padrao);
    } catch {
      /* sem vibração */
    }
  };

  const proximoDoRoteiro = (depoisDe) => exercicios.find((e) => e.id !== depoisDe.id && !encerrado(e));

  // Marca a série na tela na hora e salva em segundo plano (com uma nova tentativa). Se o servidor recusar, a série
  // volta a ficar aberta e o aviso diz qual foi. Toques em menos de 0,3 s são ignorados (toque duplo sem querer).
  const salvarSerie = (alvo, indice, dados, depois) => {
    const chave = `${alvo.id}:${indice}`;
    pendentes.current.add(chave);
    setLocais((l) => ({ ...l, [chave]: { reps: dados.reps, carga: dados.carga, extras: dados.extras || undefined } }));
    fezAlgo.current = true;
    fila.current = fila.current.then(async () => {
      if (!pendentes.current.has(chave)) return; // já desfeita por falha anterior do mesmo exercício
      const corpo = { exercicioId: alvo.id, serieIndex: indice, reps: dados.reps, carga: dados.carga, ...(dados.extras ? { extras: dados.extras } : {}) };
      // Já há marcações esperando sinal: esta entra atrás delas, para o servidor receber na ordem.
      if (guardar && offline.quantos() > 0) {
        pendentes.current.delete(chave);
        guardarSerie(corpo);
        return;
      }
      let erro = null;
      for (let t = 0; t < 2; t += 1) {
        try {
          await marcarSerie(corpo);
          erro = null;
          break;
        } catch (err) {
          erro = err;
          if (err?.status && err.status < 500 && err.status !== 429) break; // erro do pedido: repetir não adianta
          await new Promise((r) => setTimeout(r, 700));
        }
      }
      if (!erro) {
        pendentes.current.delete(chave);
        depois?.();
        return;
      }
      // Sem sinal: a série fica marcada e guardada no aparelho (não se desfaz nada).
      if (guardar && ehFalhaDeRede(erro)) {
        pendentes.current.delete(chave);
        guardarSerie(corpo);
        return;
      }
      // Falhou: desfaz esta série e as seguintes ainda não salvas do mesmo exercício.
      const desfazer = [...pendentes.current].filter((k) => k.startsWith(`${alvo.id}:`));
      desfazer.forEach((k) => pendentes.current.delete(k));
      setLocais((l) => {
        const n = { ...l };
        desfazer.forEach((k) => delete n[k]);
        return n;
      });
      setFeedback((f) => (f && ((f.ex && f.ex.id === alvo.id) || (f.bloco && f.bloco.itens.some((i) => i.id === alvo.id))) ? null : f));
      setDescanso(null);
      setFocoId(alvo.id);
      toast(`${nomeLimpo(alvo.nome)}, série ${indice + 1}: não foi possível salvar. Confira a conexão e marque de novo.`);
    });
    return fila.current;
  };
  const toqueRepetido = () => {
    const t = Date.now();
    if (t - ultimoToque.current < 300) return true;
    ultimoToque.current = t;
    return false;
  };
  const aguardarFila = () => fila.current;

  // Quando a fila do aparelho esvazia, o treino é lido de novo do servidor (a foto guardada pode estar atrás).
  const filaAnterior = useRef(offline.total);
  useEffect(() => {
    if (filaAnterior.current > 0 && offline.total === 0) {
      avisouSemSinal.current = false;
      refetch();
    }
    filaAnterior.current = offline.total;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [offline.total]);

  // Guarda a marcação no aparelho (e tenta enviar em segundo plano). Avisa uma vez por queda de sinal.
  const guardarSerie = (corpo) => {
    offline.guardarSerie(corpo);
    offline.enviar();
    if (!avisouSemSinal.current) {
      avisouSemSinal.current = true;
      toast("Sem sinal: o treino segue e o que você marca fica guardado no aparelho.", "ok");
    }
  };
  // Antes de apagar ou reiniciar o dia, o que está na fila precisa chegar ao servidor (senão marcaria séries no treino novo).
  const esvaziarFila = async () => {
    if (!guardar || offline.quantos() === 0) return;
    await offline.enviar();
    if (offline.quantos() > 0) throw new Error("Sem conexão: o que você marcou ainda não chegou ao servidor. Tente de novo quando o sinal voltar.");
  };
  // Encerra o exercício; sem sinal, guarda o encerramento (depois das séries) para enviar quando a rede voltar.
  const concluir = async (id, extra) => {
    if (!guardar) return concluirExercicio(id, extra);
    if (offline.quantos() > 0) await offline.enviar();
    if (offline.quantos() > 0) {
      offline.guardarConclusao(id, extra);
      return null;
    }
    try {
      return await concluirExercicio(id, extra);
    } catch (err) {
      if (!ehFalhaDeRede(err)) throw err;
      offline.guardarConclusao(id, extra);
      return null;
    }
  };

  const serieFeitaAgora = () => {
    if (!ex || !serie || toqueRepetido()) return;
    salvarSerie(ex, idxSerie, { reps: valores.reps, carga: valores.carga, extras: extrasParaEnviar(captura, extras) }, refetch);
    vibrar(30);
    if (nFeitas(ex) + 1 >= ex.series.length) {
      setFeedback({ ex, parcial: false }); // última série: pede o feedback do exercício
    } else {
      setDescanso({ duracao: ex.descanso || descansoPadrao(), proxima: `${nomeLimpo(ex.nome)}, série ${idxSerie + 2}`, metodo: null });
    }
  };

  // Marca o exercício ativo do bloco e já leva para o próximo da rodada; ao fechar a rodada, descanso.
  const blocoFeito = () => {
    const a = ativoBloco;
    if (!a || toqueRepetido()) return;
    const r = nFeitas(a);
    const v = valoresBloco[a.id] || {};
    salvarSerie(a, r, { reps: v.reps, carga: v.carga }, refetch);
    vibrar(30);
    const apos = (i) => nFeitas(i) + (i.id === a.id ? 1 : 0);
    const restantes = blocoAtual.itens.filter((i) => !encerrado(i) && apos(i) < i.series.length);
    if (!restantes.length) {
      setFeedback({ bloco: blocoAtual, parcial: false }); // última série do bloco: um feedback para o bloco todo
      return;
    }
    const proximoDaRodada = restantes.find((i) => apos(i) === r);
    if (proximoDaRodada) {
      setFocoId(proximoDaRodada.id); // sem descanso entre os exercícios do bloco
    } else {
      setFocoId(null);
      setDescanso({ duracao: a.descanso || METODOS[blocoAtual.metodo]?.descanso || descansoPadrao(), proxima: `Rodada ${r + 2}: ${nomeLimpo(restantes[0].nome)}`, metodo: null });
    }
  };

  // Encerra o bloco inteiro (ou pela metade) com um feedback só, aplicado a cada exercício dele.
  const fecharBloco = async (bloco, parcial, dados) => {
    setSalvandoFb(true);
    try {
      await aguardarFila();
      for (const i of bloco.itens) {
        if (i.concluido || fechados[i.id]) continue;
        await concluir(i.id, { parcial: parcial && nFeitas(i) < i.series.length, feedback: dados || undefined });
      }
      fezAlgo.current = fezAlgo.current || bloco.itens.some((i) => nFeitas(i) > 0);
      setFechados((f) => ({ ...f, ...Object.fromEntries(bloco.itens.map((i) => [i.id, { parcial: parcial && nFeitas(i) < i.series.length }])) }));
      setFeedback(null);
      setFocoId(null);
      refetch();
      const prox = exercicios.find((e) => !bloco.itens.includes(e) && !encerrado(e));
      const ultimo = bloco.itens[bloco.itens.length - 1];
      if (!parcial && prox) setDescanso({ duracao: ultimo.descanso || METODOS[bloco.metodo]?.descanso || descansoPadrao(), proxima: `${nomeLimpo(prox.nome)}, série 1`, metodo: prox.metodo || null });
      else if (parcial) toast("Bloco encerrado. O que você fez ficou salvo.", "ok");
    } catch (err) {
      toast(err.message || "Não foi possível encerrar o bloco.");
    } finally {
      setSalvandoFb(false);
    }
  };

  // Encerra o exercício (inteiro ou pela metade) com o feedback, e segue para o próximo.
  const fecharExercicio = async (alvo, parcial, dados) => {
    setSalvandoFb(true);
    try {
      await aguardarFila();
      await concluir(alvo.id, { parcial, feedback: dados || undefined });
      fezAlgo.current = fezAlgo.current || nFeitas(alvo) > 0;
      setFechados((f) => ({ ...f, [alvo.id]: { parcial: parcial && nFeitas(alvo) < alvo.series.length } }));
      setFeedback(null);
      setFocoId(null);
      refetch();
      const prox = proximoDoRoteiro(alvo);
      if (!parcial && prox) setDescanso({ duracao: alvo.descanso || descansoPadrao(), proxima: `${nomeLimpo(prox.nome)}, série 1`, metodo: prox.metodo || null });
      else if (parcial) toast("Exercício encerrado. O que você fez ficou salvo.", "ok");
    } catch (err) {
      toast(err.message || "Não foi possível encerrar o exercício.");
    } finally {
      setSalvandoFb(false);
    }
  };

  const resumoLocal = () => {
    const todas = exercicios.flatMap((e) => (e.series || []).map((_, i) => serieFeita(e, i)).filter(Boolean).map((s) => ({ ...s, un: unidadeDoExercicio(e.nome) })));
    const volume = todas.reduce((t, s) => (s.un.chave === "reps" || s.un.chave === "m" ? t + (s.reps || 0) * (s.carga || 0) + volumeDosExtras(s.extras, s.carga) : t), 0);
    const exerciciosFeitos = exercicios.filter((e) => nFeitas(e) > 0).length;
    const parciais = exercicios.filter((e) => encerrado(e) && (parcialDe(e) || nFeitas(e) < e.series.length));
    return { series: todas.length, previstas: totalSeries, volume: Math.round(volume), exercicios: exerciciosFeitos, exerciciosPrevistos: exercicios.length, parciais, completo: exercicios.length > 0 && parciais.length === 0 && abertos.length === 0 && exerciciosFeitos === exercicios.length, duracaoSeg: decorrido };
  };

  const salvarTreino = async () => {
    setSalvandoFim(true);
    try {
      await aguardarFila();
      if (guardar && offline.quantos() > 0) {
        await offline.enviar();
        if (offline.quantos() > 0) {
          toast("Sem sinal para registrar o treino agora. O que você fez está guardado no aparelho: toque de novo quando a conexão voltar.");
          return;
        }
      }
      const r = await finalizar({ esforco, comentario: comentario.trim() || undefined, local: resumoLocal() });
      if (atendimento) marcarAluno(atendimento.alunoId, "ok");
      // Com o bracelete ligado, a medição passa a fazer parte deste treino (calorias, zonas e XP do cardio).
      if (aoVivo?.noAr && !aoVivo.naAula && r?.sessao?.id) { // dentro de uma aula, o bracelete é da aula: ela continua
        const c = await aoVivo.finalizarTreino({ treinoSessaoId: r.sessao.id, semResultado: true });
        setCardioFim(c && !c.vazio && !c.descartado ? { sessao: c.sessao } : c ? null : { pendente: true });
      }
      setResultado(r?.sessao ? r : { sessao: null });
      vibrar([120, 60, 120, 60, 240]);
    } catch (err) {
      toast(err.message || "Não foi possível salvar o treino. Tente de novo.");
    } finally {
      setSalvandoFim(false);
    }
  };

  // Atendimento presencial: o personal manda ao aluno o resumo do treino que acabou de lançar (push, e toque abre o treino).
  const enviarResumo = async (r, sessaoFinal) => {
    try {
      const series = sessaoFinal?.seriesFeitas ?? r.series;
      const previstas = sessaoFinal?.seriesPrevistas ?? r.previstas;
      await post("/api/send-notification", {
        alunoId: atendimento.alunoId,
        title: "Seu treino de hoje foi registrado",
        body: `${treino?.treinoHoje?.title || "Treino"}: ${series}/${previstas} séries em ${duracaoCurta(sessaoFinal?.duracaoSeg ?? decorrido)}. Bom trabalho!`,
        type: "aviso",
        destino: "/aluno/treino",
      });
      setResumoEnviado(true);
      toast("Resumo enviado ao aluno.", "ok");
    } catch (err) {
      toast(err.message || "Não foi possível enviar o resumo.");
    }
  };

  const [reiniciando, setReiniciando] = useState(false);
  const recomecar = async (acao, msg) => {
    setAvancando(true);
    setReiniciando(true);
    try {
      await esvaziarFila();
      await acao();
      offline.limpar();
      setLocais({});
      setFechados({});
      setFocoId(null);
      setResultado(null);
      setEncerrandoAgora(false);
      setEsforco(null);
      setComentario("");
      setSessao(null);
      fezAlgo.current = false;
      inicioLocal.current = Date.now();
      await refetch();
      if (msg) toast(msg, "ok");
    } catch (err) {
      toast(err.message || "Não foi possível abrir o treino.");
    } finally {
      setAvancando(false);
      setReiniciando(false);
    }
  };

  // Finalizar sem registrar (clicou sem querer): apaga a sessão, as séries e os feedbacks e o dia volta ao início.
  const descartarTreino = async (id) => {
    setDescartandoOcupado(true);
    try {
      await aguardarFila();
      await esvaziarFila();
      await descartar(id);
      offline.limpar();
      if (atendimento) marcarAluno(atendimento.alunoId, "novo");
      // O bracelete ligado nesse treino também sai: nada dele fica registrado.
      const braceleteDoTreino = aoVivo?.noAr && !aoVivo.naAula;
      if (braceleteDoTreino) await aoVivo.finalizarTreino({ descartar: true });
      pendentes.current.clear();
      setLocais({});
      setFechados({});
      setFocoId(null);
      setResultado(null);
      setEncerrandoAgora(false);
      setEsforco(null);
      setComentario("");
      setSessao(null);
      setDescanso(null);
      setFeedback(null);
      fezAlgo.current = false;
      inicioLocal.current = Date.now();
      setDescartando(null);
      await refetch();
      if (!braceleteDoTreino) toast("Treino descartado: nada foi registrado.", "ok");
      navigate(menuTreino, { replace: true });
    } catch (err) {
      toast(err.message || "Não foi possível descartar agora.");
    } finally {
      setDescartandoOcupado(false);
    }
  };

  const confirmacaoDescarte = descartando && (
    <Sheet title={descartando.id ? "Desfazer este registro?" : "Descartar sem registrar?"} onClose={() => !descartandoOcupado && setDescartando(null)}>
      <div className="text-[0.875rem] leading-relaxed">
        {descartando.id ? "O treino que acabou de ser salvo será apagado do histórico." : "Este treino não será registrado."} As séries, as cargas, o tempo e os feedbacks dele saem do histórico{atendimento ? " do aluno" : ""} e o dia volta ao começo. Isso não pode ser desfeito.
      </div>
      <PrimaryButton onClick={() => descartarTreino(descartando.id)} disabled={descartandoOcupado}>
        {descartandoOcupado ? <Spinner size={18} color="rgb(var(--c-on-marca))" /> : "Sim, descartar"}
      </PrimaryButton>
      <OutlineButton onClick={() => setDescartando(null)} disabled={descartandoOcupado}>Voltar</OutlineButton>
    </Sheet>
  );

  const dias = treino?.programa?.dias || [];
  const diaAtual = treino?.programa?.diaAtual ?? 0;
  const proximo = dias.length > 1 ? dias[(diaAtual + 1) % dias.length] : null;

  if (bloqueado) return <BlockedScreen />;
  if (loading || aguardandoSync) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spinner size={26} color={MARCA} />
      </div>
    );
  }
  // Falha ao carregar não é "sem treino": o aluno precisa saber que o treino existe e é só tentar de novo.
  if (!treino && erroTreino) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-7 text-center max-w-[420px] mx-auto">
        <ErrorState message="Não consegui carregar o seu treino agora. Seu treino continua salvo, é só a conexão." onRetry={reload} />
        <OutlineButton onClick={() => navigate(casa)} className="max-w-[260px]">Voltar ao início</OutlineButton>
      </div>
    );
  }
  if (!exercicios.length) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-7 text-center max-w-[420px] mx-auto">
        <div className="w-16 h-16 rounded-[12px] bg-greenDim text-greenText flex items-center justify-center">
          <IconDumbbell size={28} />
        </div>
        <div className="font-display font-bold text-[1.25rem] mt-4">Ainda não há treino para fazer</div>
        <div className="text-[0.875rem] text-muted mt-2 leading-relaxed">Seu treinador ainda não montou sua rotina. Assim que ele montar, é só voltar aqui.</div>
        <PrimaryButton onClick={() => navigate(casa)} className="max-w-[260px]">
          Voltar ao início
        </PrimaryButton>
      </div>
    );
  }

  // ---------- Fim do treino (completo ou encerrado agora) ----------
  if (terminou || encerrandoAgora) {
    const r = resumoLocal();
    // Já tinha terminado antes de abrir a tela: nada a salvar.
    if (terminou && !fezAlgo.current && !resultado) {
      return (
        <div className="min-h-screen flex flex-col items-center justify-center px-6 text-center max-w-[420px] mx-auto">
          <div className="w-24 h-24 rounded-[12px] bg-green text-onGreen flex items-center justify-center pop">
            <IconCheck size={46} color="rgb(var(--c-on-marca))" />
          </div>
          <div className="font-display font-bold text-[1.75rem] mt-6">Treino de hoje já feito</div>
          <div className="text-[0.9375rem] text-muted mt-2 leading-relaxed">Você já fechou todos os exercícios. Quer repetir ou seguir para o próximo?</div>
          <div className="w-full mt-8">
            {proximo && (
              <PrimaryButton onClick={() => recomecar(proximoDia)} disabled={avancando}>
                {avancando ? <Spinner size={18} color="rgb(var(--c-on-marca))" /> : `Próximo treino: ${String(proximo.nome).split(" · ")[0]}`}
              </PrimaryButton>
            )}
            <OutlineButton onClick={() => recomecar(reiniciarTreino, "Nova sessão pronta. Bom treino!")} disabled={reiniciando}>Treinar de novo</OutlineButton>
            {dias.length > 1 && <OutlineButton onClick={() => navigate(menuTreino, { replace: true })}>Escolher outro treino</OutlineButton>}
            <OutlineButton onClick={() => navigate(casa, { replace: true })}>Voltar ao início</OutlineButton>
          </div>
        </div>
      );
    }
    const sessaoFinal = resultado?.sessao;
    const concluida = (sessaoFinal ? sessaoFinal.status === "concluida" : r.completo);
    return (
      <div className="min-h-screen max-w-[420px] mx-auto px-[18px] pt-[calc(1.5rem+env(safe-area-inset-top))] pb-[calc(2rem+env(safe-area-inset-bottom))] flex flex-col page-enter">
        {confirmacaoDescarte}
        {resultado && concluida && <Confete />}
        <div className="text-center">
          <div className="w-20 h-20 mx-auto rounded-[12px] flex items-center justify-center pop" style={{ background: concluida ? MARCA : suave("#FFB020", 25), boxShadow: `0 12px 36px -14px ${concluida ? MARCA : "#FFB020"}` }}>
            {concluida ? <IconTrophy size={38} color="rgb(var(--c-on-marca))" /> : <IconStop size={30} color="#FFB020" />}
          </div>
          <h1 className="font-display font-bold text-[1.625rem] mt-4">{resultado ? (concluida ? "Treino concluído!" : "Treino salvo") : concluida ? "Treino terminado!" : "Encerrar o treino?"}</h1>
          <div className="text-[0.9375rem] text-muted mt-1.5 leading-relaxed">
            {resultado ? (concluida ? "Mais um dia entregue. É assim que o resultado aparece." : "O que você fez ficou guardado no seu histórico e no do seu treinador.") : concluida ? "Conte como foi o esforço e salve no seu histórico." : "O que você já fez fica salvo. Os exercícios que faltam ficam de fora."}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 mt-6">
          <Numero icone={IconDumbbell} valor={<Contagem para={sessaoFinal?.seriesFeitas ?? r.series} ativo={!!resultado} />} rotulo={`séries de ${sessaoFinal?.seriesPrevistas ?? r.previstas}`} />
          <Numero icone={IconFlame} valor={(sessaoFinal?.volumeKg ?? r.volume) ? <Contagem para={Math.round(sessaoFinal?.volumeKg ?? r.volume)} ativo={!!resultado} formato={(n) => Math.round(n).toLocaleString("pt-BR")} /> : "—"} rotulo="kg levantados" cor="#FF7A45" />
          <Numero icone={IconHeartbeat} valor={duracaoCurta(sessaoFinal?.duracaoSeg ?? decorrido)} rotulo="de treino" cor="#FF6B6B" />
          <Numero icone={IconBolt} valor={resultado ? <Contagem para={sessaoFinal?.xp ?? 0} formato={(n) => `+${n}`} /> : `${r.exercicios}/${r.exerciciosPrevistos}`} rotulo={resultado ? "XP ganhos" : "exercícios feitos"} cor="#FFB020" />
        </div>

        {resultado && cardioFim?.sessao && (
          <div data-testid="cardio-do-treino" className="rounded-[14px] border border-line bg-surface2/60 px-3.5 py-3 mt-3">
            <div className="flex items-center gap-2 font-extrabold text-[0.8125rem]"><IconHeartbeat size={15} color="#FF6B6B" /> Medido pelo bracelete neste treino</div>
            <div className="grid grid-cols-3 gap-2 mt-2 text-center">
              <div><div className="font-num text-[1.25rem]" style={{ color: "#FF7A45" }}>{cardioFim.sessao.calories ?? 0}</div><div className="text-[0.6875rem] text-muted">kcal</div></div>
              <div><div className="font-num text-[1.25rem]">{cardioFim.sessao.avgBpm ?? "—"}</div><div className="text-[0.6875rem] text-muted">bpm médio</div></div>
              <div><div className="font-num text-[1.25rem]">{cardioFim.sessao.maxBpm ?? "—"}</div><div className="text-[0.6875rem] text-muted">bpm máximo</div></div>
            </div>
            <div className="text-[0.75rem] text-muted mt-2">
              {cardioFim.sessao.pontos} pts de esforço
              {cardioFim.sessao.medidoXp ? " · +" + cardioFim.sessao.medidoXp + " XP por treino medido" : ""}
              {cardioFim.sessao.xp ? " · " + cardioFim.sessao.xp + " XP do cardio" : ""}
            </div>
            {cardioFim.sessao.meta && <div className="mt-2"><ChipMeta meta={cardioFim.sessao.meta} /></div>}
          </div>
        )}
        {resultado && cardioFim?.pendente && (
          <div role="alert" className="rounded-[14px] border border-coral/50 px-3.5 py-3 mt-3 text-[0.8125rem] leading-relaxed text-coral">O treino foi salvo, mas a medição do bracelete ainda não. Ela continua guardada: abra o menu Cardio e finalize por lá.</div>
        )}

        {r.parciais.length > 0 && (
          <div className="rounded-[14px] border border-line bg-surface2/60 px-3.5 py-3 mt-3 text-[0.8125rem] leading-relaxed">
            <span className="font-extrabold">Encerrados antes do fim: </span>
            {r.parciais.map((e) => `${nomeLimpo(e.nome)} (${nFeitas(e)}/${e.series.length})`).join(", ")}
          </div>
        )}

        {!resultado ? (
          <>
            <div className="f-secao mt-6 mb-2.5"><h2>Como foi o esforço do treino?</h2></div>
            <EscalaEsforco valor={esforco} onChange={setEsforco} />
            <textarea className={`${inputCls} resize-none mt-4 !py-3 !text-[0.875rem]`} rows={2} placeholder="Quer deixar um recado para o seu treinador? (opcional)" aria-label="Comentário sobre o treino" value={comentario} onChange={(e) => setComentario(e.target.value)} maxLength={500} />
            <div className="mt-auto pt-6">
              <PrimaryButton onClick={salvarTreino} disabled={salvandoFim} className="!min-h-[58px]">
                {salvandoFim ? <Spinner size={20} color="rgb(var(--c-on-marca))" /> : <><IconCheck size={19} color="rgb(var(--c-on-marca))" /> Salvar treino</>}
              </PrimaryButton>
              {encerrandoAgora && !terminou && <OutlineButton onClick={() => setEncerrandoAgora(false)}>Voltar ao treino</OutlineButton>}
              <button onClick={() => setDescartando({})} className="w-full min-h-[44px] mt-1 text-[0.8125rem] font-bold text-muted underline">Foi sem querer? Descartar sem registrar</button>
            </div>
          </>
        ) : (
          <div className="mt-auto pt-8">
            {concluida && (
              <div className="flex justify-center mb-2">
                <CompartilharImagem
                  tipo="treino"
                  nomeArquivo="treino-concluido"
                  titulo="Treino concluído"
                  rotulo="Compartilhar este treino"
                  dados={{
                    titulo: treino?.treinoHoje?.title || "Treino de hoje",
                    series: sessaoFinal?.seriesFeitas ?? r.series,
                    previstas: sessaoFinal?.seriesPrevistas ?? r.previstas,
                    volume: sessaoFinal?.volumeKg ?? r.volume,
                    duracao: duracaoCurta(sessaoFinal?.duracaoSeg ?? decorrido),
                    xp: sessaoFinal?.xp ?? null,
                    bracelete: cardioFim?.sessao ? { avgBpm: cardioFim.sessao.avgBpm ?? null, maxBpm: cardioFim.sessao.maxBpm ?? null, calorias: cardioFim.sessao.calories ?? 0, duracaoSeg: cardioFim.sessao.durationSec || 0, zonasSeg: cardioFim.sessao.zonasSeg } : undefined,
                    exercicios: exercicios.map((e) => ({
                      nome: nomeLimpo(e.nome),
                      volume: (e.series || []).reduce((t, _, i) => {
                        const f = serieFeita(e, i);
                        return t + (f ? (Number(f.reps) || 0) * (Number(f.carga) || 0) + volumeDosExtras(f.extras, f.carga) : 0);
                      }, 0),
                    })),
                    identidade: atendimento ? { treinador: profile?.treinador?.nome || null, marca: profile?.treinador?.marca || null, fotoUrl: profile?.treinador?.fotoUrl || null, logoUrl: profile?.treinador?.logoUrl || null, aluno: { nome: atendimento.nome, fotoUrl: atendimento.fotoUrl || null } } : identidadeDoAluno(profile?.aluno),
                  }}
                />
              </div>
            )}
            {atendimento && (
              <OutlineButton onClick={() => enviarResumo(r, sessaoFinal)} disabled={resumoEnviado}>
                {resumoEnviado ? "Resumo enviado ao aluno" : `Enviar resumo para ${String(atendimento.nome).split(" ")[0]}`}
              </OutlineButton>
            )}
            {proximo && (
              <PrimaryButton onClick={() => recomecar(proximoDia, "Próximo treino pronto. Bom treino!")} disabled={avancando}>
                {avancando ? <Spinner size={18} color="rgb(var(--c-on-marca))" /> : `Próximo treino: ${String(proximo.nome).split(" · ")[0]}`}
              </PrimaryButton>
            )}
            {proximo ? <OutlineButton onClick={() => navigate(casa, { replace: true })}>Voltar ao início</OutlineButton> : <PrimaryButton onClick={() => navigate(casa, { replace: true })}>Voltar ao início</PrimaryButton>}
            {sessaoFinal?.id && <button onClick={() => setDescartando({ id: sessaoFinal.id })} className="w-full min-h-[44px] mt-1 text-[0.8125rem] font-bold text-muted underline">Foi sem querer? Desfazer o registro</button>}
            <OutlineButton onClick={() => recomecar(reiniciarTreino, "Nova sessão pronta. Bom treino!")} disabled={reiniciando}>
              {reiniciando ? <Spinner size={16} /> : "Treinar de novo"}
            </OutlineButton>
          </div>
        )}
      </div>
    );
  }

  // ---------- Em andamento ----------
  const feitasDoEx = nFeitas(ex);
  const faixaTxt = ex.faixa ? (ex.faixa[0] === ex.faixa[1] ? `${ex.faixa[0]}` : `${ex.faixa[0]}–${ex.faixa[1]}`) : null;
  const prescrito = serie ? `${faixaTxt ?? serie.reps ?? "—"} ${un.curto}${serie.carga ? ` · ${serie.carga} kg` : ""}` : "";
  const metodo = metodoVisivel(ex.metodo);

  // Tela fixa, sem rolagem (TelaExercicio). Em bloco (bi-set, circuito...), o exercício da vez ocupa a tela e os outros viram abas.
  const ativoItem = emBloco && ativoBloco ? ativoBloco : ex;
  const unItem = emBloco && ativoBloco ? unidadeDoExercicio(ativoBloco.nome) : un;
  const serieItem = emBloco && ativoBloco ? rodadaBloco : idxSerie;
  const valoresItem = emBloco && ativoBloco ? valoresBloco[ativoBloco.id] || {} : valores;
  const ajustarItem = emBloco && ativoBloco ? (campo, d, passo, min) => ajustarBloco(ativoBloco.id, campo, d, passo, min) : ajustar;
  const feitasDoItem = nFeitas(ativoItem);
  const progressoDe = (e) => (encerrado(e) ? 1 : e.series?.length ? nFeitas(e) / e.series.length : 0);
  const abas = emBloco && ativoBloco
    ? blocoAtual.itens.map((e, k) => ({ id: e.id, letra: String.fromCharCode(65 + k), nome: nomeLimpo(e.nome), ativo: e.id === ativoBloco.id, feito: encerrado(e) || !!serieFeita(e, rodadaBloco), escolhivel: !encerrado(e) && !serieFeita(e, rodadaBloco) }))
    : null;

  return (
    <>
      <TelaExercicio
        ex={ativoItem}
        indice={exercicios.length - abertos.length + 1}
        total={exercicios.length}
        itens={exercicios}
        progressoDe={progressoDe}
        atualId={ex.id}
        tempo={mmss(decorrido)}
        atendimento={atendimento?.nome}
        guardadas={guardar ? offline.total : 0}
        faixaMesa={faixaMesa}
        kicker={emBloco && ativoBloco ? `${METODOS[blocoAtual.metodo]?.nome || "Bloco"} · rodada ${Math.min(rodadaBloco + 1, blocoAtual.rodadas)} de ${blocoAtual.rodadas}` : `Exercício ${idxEx + 1} de ${exercicios.length}`}
        rotuloRodada={emBloco ? "Exercícios do bloco, na ordem" : undefined}
        titulo={nomeLimpo(ativoItem.nome)}
        serieIdx={serieItem}
        series={ativoItem.series}
        serieFeita={(i) => serieFeita(ativoItem, i)}
        cargaDe={emBloco ? undefined : cargaDasSeries}
        un={unItem}
        valores={valoresItem}
        ajustar={ajustarItem}
        captura={captura ? { dados: captura, extras, onMudar: mudarExtra, onAbrir: abrirLinhaExtra } : null}
        ultima={historico?.ultimas?.[ativoItem.nome]}
        sugestao={historico?.sugestoes?.[ativoItem.nome]}
        podeFinalizar={emBloco && ativoBloco ? true : !!serie}
        rotuloBotao={emBloco && ativoBloco ? `Feito: ${nomeLimpo(ativoBloco.nome)}` : "Série feita"}
        onFinalizar={emBloco && ativoBloco ? blocoFeito : serieFeitaAgora}
        onFechar={() => setSaindo(true)}
        onRoteiro={() => setRoteiro(true)}
        abas={abas}
        onAba={setFocoId}
        onTrocar={podeTrocar && !emBloco && feitasDoEx === 0 ? () => setTrocando(true) : null}
        acaoEncerrar={emBloco ? "Encerrar bloco" : feitasDoEx > 0 ? "Encerrar" : "Pular"}
        onEncerrar={() => setFeedback(emBloco && ativoBloco ? { bloco: blocoAtual, parcial: true } : { ex, parcial: true })}
        onMetodo={setMetodoAberto}
        gravarTecnica={!atendimento}
        sessaoId={sessao?.id}
        cardio={aoVivo ? <CardioNoTreino /> : null}
        faixaCardio={aoVivo ? <CardioNoTreino compacto /> : null}
        bpm={aoVivo?.noAr ? aoVivo.treino?.bpm : null}
        kcal={aoVivo?.noAr ? aoVivo.treino?.calories : null}
      />
      {trocando && <TrocarExercicio ex={ex} hoje={exercicios.map((e) => e.nome)} comoAluno={!atendimento} onClose={() => setTrocando(false)} onTrocado={() => { setTrocando(false); refetch(); }} />}

      {confirmacaoDescarte}
      {metodoAberto && <MetodoSheet chave={metodoAberto} onClose={() => setMetodoAberto(null)} />}

      {feedback && (
        <FeedbackSheet
          nome={feedback.bloco ? feedback.bloco.itens.map((i) => nomeLimpo(i.nome)).join(" + ") : nomeLimpo(feedback.ex.nome)}
          feitas={feedback.bloco ? feedback.bloco.itens.reduce((t, i) => t + nFeitas(i), 0) : nFeitas(feedback.ex)}
          total={feedback.bloco ? feedback.bloco.itens.reduce((t, i) => t + i.series.length, 0) : feedback.ex.series.length}
          parcial={feedback.parcial}
          salvando={salvandoFb}
          onClose={() => setFeedback(null)}
          onSalvar={(d) => (feedback.bloco ? fecharBloco(feedback.bloco, feedback.parcial, d) : fecharExercicio(feedback.ex, feedback.parcial, d))}
          onPular={() => (feedback.bloco ? fecharBloco(feedback.bloco, false, null) : fecharExercicio(feedback.ex, false, null))}
        />
      )}

      {roteiro && (
        <Sheet title="Exercícios do treino" onClose={() => setRoteiro(false)}>
          <div className="space-y-3">
            {blocos.map((b, bi) => {
              const lista = (
                <ol className="space-y-2">
                  {b.itens.map((e) => {
                    const i = exercicios.indexOf(e);
                    const fechado = encerrado(e);
                    const atual = e.id === ex.id;
                    return (
                      <li key={e.id}>
                        <button
                          disabled={fechado}
                          onClick={() => {
                            setFocoId(e.id);
                            setRoteiro(false);
                          }}
                          className={`w-full flex items-center gap-3 rounded-[14px] border-2 px-3.5 py-3 text-left ${atual ? "border-green bg-greenDim" : "border-line"} ${fechado ? "opacity-70" : ""}`}
                        >
                          <span className={`w-7 h-7 rounded-[12px] flex items-center justify-center text-[0.75rem] font-extrabold flex-shrink-0 ${fechado ? "bg-green text-onGreen" : "bg-surface2 text-muted"}`}>{fechado ? <IconCheck size={13} color="rgb(var(--c-on-marca))" /> : i + 1}</span>
                          <span className="flex-1 min-w-0">
                            <span className="block font-bold text-[0.875rem] break-words">{nomeLimpo(e.nome)}</span>
                            <span className="block text-[0.75rem] text-muted">
                              {nFeitas(e)}/{e.series.length} séries{parcialDe(e) ? " · encerrado antes" : ""}
                              {!b.bloco && metodoVisivel(e.metodo) ? ` · ${metodoVisivel(e.metodo).nome}` : ""}
                            </span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ol>
              );
              if (!b.bloco) return <div key={b.id}>{lista}</div>;
              // Bloco: cabeçalho com o método, quantos exercícios e rodadas; tocar nele vai para o bloco.
              const aberto = b.itens.find((e) => !encerrado(e));
              const feitoTodo = !aberto;
              return (
                <section key={b.id} aria-label={`Bloco ${bi + 1}: ${METODOS[b.metodo]?.nome || "bloco"}`} className="rounded-[14px] border-2 p-2.5" style={{ borderColor: suave(MARCA, 55), background: suave(MARCA, 8) }}>
                  <button
                    disabled={feitoTodo}
                    onClick={() => {
                      if (!aberto) return;
                      setFocoId(aberto.id);
                      setRoteiro(false);
                    }}
                    className="w-full flex items-center justify-between gap-2 px-1.5 pb-2.5 pt-0.5 text-left"
                  >
                    <span className="inline-flex items-center gap-2 text-[0.6875rem] font-extrabold tracking-[0.12em] uppercase" style={{ color: "rgb(var(--c-marca-texto))" }}>
                      <IconBolt size={14} /> Bloco · {METODOS[b.metodo]?.nome || "em sequência"}
                    </span>
                    <span className="text-[0.75rem] font-bold text-muted">{b.itens.length} exercícios · {b.rodadas} {b.rodadas === 1 ? "rodada" : "rodadas"}</span>
                  </button>
                  {lista}
                </section>
              );
            })}
          </div>
          <div className="text-[0.75rem] text-muted mt-3 leading-relaxed">Aparelho ocupado? Toque em outro exercício e faça na ordem que ficar melhor.</div>
        </Sheet>
      )}

      {saindo && (
        <Sheet title="Sair do treino?" onClose={() => setSaindo(false)}>
          <div className="text-[0.875rem] text-muted leading-relaxed">
            {feitas} de {totalSeries} séries feitas · {mmss(decorrido)}. O que você já marcou está salvo.
          </div>
          <PrimaryButton onClick={() => navigate(menuTreino)}>Continuar depois</PrimaryButton>
          {dias.length > 1 && (
            <OutlineButton
              onClick={() => {
                setSaindo(false);
                setEscolhendo(true);
              }}
            >
              Escolher outro treino
            </OutlineButton>
          )}
          <OutlineButton
            onClick={() => {
              setSaindo(false);
              setEncerrandoAgora(true);
            }}
          >
            Encerrar o treino agora
          </OutlineButton>
          <OutlineButton
            onClick={() => {
              setSaindo(false);
              setDescartando({});
            }}
          >
            Sair sem registrar nada
          </OutlineButton>
          <button onClick={() => setSaindo(false)} className="w-full min-h-[44px] text-[0.8125rem] font-bold text-muted underline mt-1">
            Voltar ao exercício
          </button>
        </Sheet>
      )}

      {escolhendo && (
        <Sheet title="Escolher o treino" onClose={() => !avancando && setEscolhendo(false)}>
          <div className="text-[0.8125rem] text-muted leading-relaxed">
            {feitas > 0 ? `O que você já marcou (${feitas} séries) fica salvo no histórico. ` : ""}Qualquer treino vale em qualquer dia.
          </div>
          <div className="space-y-2 mt-3" data-testid="escolher-treino">
            {dias.map((d, i) => {
              const [letra, ...resto] = String(d.nome).split(" · ");
              return (
                <button
                  key={d.id || i}
                  disabled={avancando}
                  onClick={async () => {
                    if (i === diaAtual) return setEscolhendo(false);
                    await recomecar(() => trocarDia(i), `Treino ${letra} aberto.`);
                    setEscolhendo(false);
                  }}
                  className="w-full min-h-[52px] rounded-[14px] border border-line bg-surface2/60 px-3.5 py-2.5 text-left flex items-center gap-3 toque disabled:opacity-60"
                >
                  <span className="w-9 h-9 rounded-xl bg-surface flex items-center justify-center font-display font-bold flex-shrink-0">{letra.length <= 3 ? letra : i + 1}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-bold text-[0.875rem] break-words">{resto.length ? resto.join(" · ") : d.nome}</span>
                    <span className="block text-[0.75rem] text-muted">{d.qtd ?? d.exercicios?.length ?? 0} exercícios{i === diaAtual ? " · o de agora" : ""}</span>
                  </span>
                </button>
              );
            })}
          </div>
          <OutlineButton onClick={() => setEscolhendo(false)} disabled={avancando}>Voltar ao treino</OutlineButton>
        </Sheet>
      )}

      {descanso && <TelaDescanso duracao={descanso.duracao} proxima={descanso.proxima} metodo={descanso.metodo} bpm={aoVivo?.noAr ? aoVivo.treino?.bpm : null} onFim={() => setDescanso(null)} />}
    </>
  );
}
