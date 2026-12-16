import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useAlunos, useTreinoAtribuido, useHistoricoTreino, useTrocarDia, useSessaoTreino, useTreinoSessoes, useFinanceiro, useApiPost } from "../../hooks/useData";
import { useAuth } from "../../hooks/useAuth";
import CardioNoTreino from "../../components/treino/CardioNoTreino";
import { useToast } from "../../components/Toast";
import { apiGet, atenderAluno, soltarAtendimento } from "../../lib/api";
import { NoCampo, Titulo, AbasCampo } from "../../components/Campo";
import { Card, Avatar, Chip, PrimaryButton, OutlineButton, Spinner, ErrorState, SectionLabel, Sheet, Campo, inputCls } from "../../components/ui";
import { formatBRL } from "../../lib/format";
import CardioIndividual from "../../components/CardioIndividual";
import HistoricoTreino from "../../components/HistoricoTreino";
import Sessao from "../aluno/Sessao";
import { UltimaVez } from "../../components/treino/BlocoTreino";
import { agruparBlocos, metodoVisivel, nomeLimpo, unidadeDoExercicio } from "../../lib/metodos";
import { suave } from "../../lib/tema";
import { PERGUNTAS_ESCOLHA } from "../../lib/checkin";
import ResumoCheckin from "../../components/ResumoCheckin";
import TestesDeCarga from "../../components/treino/TestesDeCarga";
import SessaoTestesTela from "../../components/treino/SessaoTestes";
import ResumoAtendimento from "../../components/ResumoAtendimento";
import FaixaMesa from "../../components/atendimento/FaixaMesa";
import { marcarAluno, mesaAtual, statusAtual, temRascunhoDeTestes, tirarDaMesa } from "../../lib/mesa";
import { IconChevronLeft, IconWallet, IconDumbbell, IconHeartbeat, IconCheckin, IconPlay, IconTrend, IconCamera, IconCard, IconMegaphone, IconVideo, IconAthlete, IconBolt, IconCheck } from "../../icons";

const ABAS = [
  ["checkin", "Check-in"],
  ["treino", "Treino"],
  ["cardio", "Cardio"],
  ["mais", "Mais"],
];
const NIVEIS = ["Péssimo", "Ruim", "Normal", "Bom", "Ótimo"];

// Liga o atendimento (cabeçalho X-Aluno-Id) ANTES de os filhos pedirem os dados, e desliga ao sair.
function useAtendimento(alunoId) {
  const geracao = useMemo(() => atenderAluno(alunoId), [alunoId]);
  // Só solta se outra tela não assumiu depois (a tela nova monta antes de a antiga sair).
  useEffect(() => () => soltarAtendimento(geracao), [geracao]);
}

// A última lista de alunos fica guardada: trocar de aluno na mesa abre o outro na hora, sem girar de novo a tela.
let alunosEmCache = null;
function useAlunoDoAtendimento(alunoId) {
  const { data, loading, error, reload } = useAlunos();
  if (data) alunosEmCache = data;
  const lista = data || alunosEmCache || [];
  return { aluno: lista.find((a) => a.id === alunoId) || null, loading: loading && !lista.length, error, reload };
}

// Para onde a troca de aluno leva dentro de uma tela cheia (treino ou testes): o treino aberto ou os testes em andamento do outro
// aluno, se houver; senão a central dele. Na central, a troca leva sempre à central do outro aluno.
const centralDe = (id, aba = "treino") => `/treinador/atendimento/${id}?aba=${aba}`;
const destinoDaTelaCheia = (id) => (statusAtual()[id] === "treinando" ? `/atendimento/${id}/treino` : temRascunhoDeTestes(id) ? `/atendimento/${id}/testes` : centralDe(id));

// ---------------- Treino do aluno, lançado pelo personal (tela cheia) ----------------

// Cada aluno da mesa é uma tela própria (key): trocar de aluno remonta tudo e nada de um vaza para o outro.
export function SessaoAtendimento() {
  const { alunoId } = useParams();
  return <SessaoAtendimentoDoAluno key={alunoId} alunoId={alunoId} />;
}

function SessaoAtendimentoDoAluno({ alunoId }) {
  useAtendimento(alunoId);
  const { aluno } = useAlunoDoAtendimento(alunoId);
  // O bracelete do aluno atendido vem do contexto montado acima das rotas do personal (BraceleteDoAtendimento, em App.jsx).
  return <Sessao atendimento={{ alunoId, nome: aluno?.nome || "aluno", fotoUrl: aluno?.fotoUrl || null }} faixaMesa={<FaixaMesa alunoId={alunoId} destino={destinoDaTelaCheia} compacta className="mb-1.5" />} />;
}

// ---------------- Testes do aluno, só com o que o personal escolheu (tela cheia) ----------------

export function SessaoTestes() {
  const { alunoId } = useParams();
  return <SessaoTestesDoAluno key={alunoId} alunoId={alunoId} />;
}

function SessaoTestesDoAluno({ alunoId }) {
  useAtendimento(alunoId);
  const { aluno, loading } = useAlunoDoAtendimento(alunoId);
  if (!aluno) return <div className="min-h-[100dvh] flex items-center justify-center">{loading ? <Spinner size={24} color="rgb(var(--c-marca))" /> : <ErrorState message="Aluno não encontrado." />}</div>;
  return <SessaoTestesTela aluno={aluno} faixaMesa={<FaixaMesa alunoId={alunoId} destino={destinoDaTelaCheia} compacta />} />;
}

// ---------------- Central do atendimento presencial ----------------

export default function Atendimento() {
  const { alunoId } = useParams();
  return <AtendimentoDoAluno key={alunoId} alunoId={alunoId} />;
}

function AtendimentoDoAluno({ alunoId }) {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  useAtendimento(alunoId);
  const { aluno, loading, error, reload } = useAlunoDoAtendimento(alunoId);
  const aba = ABAS.some(([v]) => v === params.get("aba")) ? params.get("aba") : "checkin";
  const [versao, setVersao] = useState(0);
  const [resumindo, setResumindo] = useState(false);

  if (loading && !aluno) return <div className="min-h-[50vh] flex items-center justify-center"><Spinner size={24} color="rgb(var(--c-marca))" /></div>;
  if (error && !aluno) return <div className="px-[18px] pt-6"><ErrorState message={error} onRetry={reload} /></div>;
  if (!aluno) {
    return (
      <div className="px-[18px] pt-6">
        <ErrorState message="Aluno não encontrado." onRetry={() => navigate("/treinador/alunos")} />
      </div>
    );
  }

  const trocar = (v) => setParams({ aba: v }, { replace: true });

  return (
    <div className="px-[18px] pt-4 pb-4 page-enter">
      <NoCampo>
        <button onClick={() => navigate(`/treinador/alunos/${alunoId}`)} className="inline-flex items-center gap-1 min-h-[44px] text-[0.8125rem] font-bold text-onGreen opacity-80 -ml-1">
          <IconChevronLeft size={14} /> Ficha do aluno
        </button>
        <div className="rotulo-atleta opacity-75 mt-1">Atendimento presencial</div>
      </NoCampo>
      <Titulo>{aluno.nome}</Titulo>

      <NoCampo><FaixaMesa alunoId={alunoId} sobreCampo destino={(id) => centralDe(id, aba)} /></NoCampo>
      <NoCampo><div className="f-vidro order-2 mt-3"><span><IconCheck size={18} />Tudo vai para o histórico {aluno.genero === "feminino" ? "da" : aluno.genero === "masculino" ? "do" : "de"} {String(aluno.nome).split(" ")[0]}</span></div></NoCampo>
      <AbasCampo abas={ABAS} valor={aba} onChange={trocar} rotulo="Etapas do atendimento" />

      <div className="mt-1">
        {aba === "checkin" && <AbaCheckin aluno={aluno} onFeito={() => { setVersao((n) => n + 1); trocar("treino"); }} />}
        {aba === "treino" && <AbaTreino aluno={aluno} versao={versao} onTestes={() => setVersao((n) => n + 1)} />}
        {aba === "cardio" && <CardioIndividual aluno={aluno} />}
        {aba === "mais" && <AbaMais aluno={aluno} />}
      </div>

      <OutlineButton onClick={() => setResumindo(true)} data-testid="encerrar-resumo" className="mt-5">
        Encerrar e enviar resumo ao aluno
      </OutlineButton>
      {resumindo && <ResumoAtendimento aluno={aluno} onClose={(enviou) => {
        setResumindo(false);
        if (!enviou) return;
        // Atendimento encerrado: o aluno sai da mesa e abre o próximo; sem mais ninguém, volta para a ficha dele.
        tirarDaMesa(alunoId);
        const resto = mesaAtual();
        navigate(resto.length ? centralDe(resto[0]) : `/treinador/alunos/${alunoId}`, { replace: true });
      }} />}
    </div>
  );
}

// ---------------- Check-in de chegada ----------------

// Pergunta de escolha (dieta, álcool...): toque numa opção; tocar de novo desmarca. Tudo é opcional.
function Escolha({ pergunta, valor, onChange }) {
  return (
    <div className="mt-4">
      <div className="f-lab">{pergunta.rotulo}</div>
      <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={pergunta.rotulo}>
        {pergunta.opcoes.map(([v, r]) => (
          <button key={v} type="button" role="radio" aria-checked={valor === v} data-testid={"checkin-" + pergunta.campo + "-" + v} onClick={() => onChange(valor === v ? null : v)} className={"f-tecla " + (valor === v ? "on" : "")}>
            {r}
          </button>
        ))}
      </div>
    </div>
  );
}

function Escala({ rotulo, valor, onChange }) {
  return (
    <div>
      <div className="f-lab">{rotulo}</div>
      <div className="f-esc" role="radiogroup" aria-label={rotulo}>
        {NIVEIS.map((n, i) => (
          <button key={n} role="radio" aria-checked={valor === i + 1} aria-label={`${i + 1} · ${n}`} onClick={() => onChange(valor === i + 1 ? null : i + 1)}>{i + 1}</button>
        ))}
      </div>
    </div>
  );
}

const diasDesde = (iso) => Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 86400000));
const haQuanto = (iso) => {
  const d = diasDesde(iso);
  return d === 0 ? "hoje" : d === 1 ? "ontem" : `há ${d} dias`;
};

// Antes de começar: o que o personal precisa ter na cabeça ao receber o aluno (último treino, dor relatada, cobrança
// em aberto) e, se for o caso, dar baixa na mensalidade na hora.
function Briefing({ aluno }) {
  const toast = useToast();
  const post = useApiPost();
  const { data: stats } = useTreinoSessoes(aluno.id);
  const fin = useFinanceiro();
  const [baixa, setBaixa] = useState(null);
  const [baixando, setBaixando] = useState(false);
  const ultima = stats?.sessoes?.[0] || null;
  const dor = stats?.alertasDor?.[0] || null;
  const pendentes = (fin.data?.pendencias || []).filter((p) => p.alunoId === aluno.id || (!p.alunoId && p.alunoNome === aluno.nome));
  const hojeIso = new Date().toISOString().slice(0, 10);

  const darBaixa = async () => {
    setBaixando(true);
    try {
      await post("/api/pagamentos?acao=marcar", { id: baixa.id, status: "pago" });
      toast("Pagamento registrado.", "ok");
      setBaixa(null);
      fin.refetch();
    } catch (err) {
      toast(err.message || "Não foi possível dar baixa.");
    } finally {
      setBaixando(false);
    }
  };

  const Linha = ({ icone: Icone, cor, titulo, detalhe, acao }) => (
    <div className="f-linha">
      <span className="flex-shrink-0" style={{ color: cor }}><Icone size={24} /></span>
      <span className="g">
        <b className="!text-[0.9375rem]">{titulo}</b>
        {detalhe && <span className="s break-words">{detalhe}</span>}
      </span>
      {acao}
    </div>
  );

  return (
    <div className="mb-2" aria-label="Resumo antes de atender">
      <Linha
        icone={IconDumbbell}
        cor="#F2B705"
        titulo={ultima ? `Último treino: ${ultima.titulo}` : "Ainda não treinou"}
        detalhe={ultima ? `${haQuanto(ultima.iniciadaEm)} · ${ultima.seriesFeitas}/${ultima.seriesPrevistas} séries${ultima.status === "parcial" ? " · parou antes do fim" : ""}${ultima.esforco ? ` · esforço ${ultima.esforco}/10` : ""}` : "Primeira sessão: capriche no check-in"}
      />
      {dor && <Linha icone={IconBolt} cor="#FF6B6B" titulo={`Dor relatada: ${dor.local || dor.exercicio}`} detalhe={`${haQuanto(dor.quando)} no ${nomeLimpo(dor.exercicio)}${dor.comentario ? ` · ${dor.comentario}` : ""}`} />}
      {pendentes.length > 0 ? (
        pendentes.slice(0, 2).map((p) => (
          <Linha
            key={p.id}
            icone={IconWallet}
            cor={String(p.data).slice(0, 10) < hojeIso ? "#FF6B6B" : "#1D9E75"}
            titulo={`${p.referencia}${p.valor ? ` · ${formatBRL(p.valor)}` : ""}`}
            detalhe={String(p.data).slice(0, 10) < hojeIso ? `em atraso desde ${String(p.data).slice(8, 10)}/${String(p.data).slice(5, 7)}` : `vence ${String(p.data).slice(8, 10)}/${String(p.data).slice(5, 7)}`}
            acao={
              <button onClick={() => setBaixa(p)} className="min-h-[40px] px-3 rounded-[12px] bg-greenDim text-greenText text-[0.75rem] font-extrabold flex-shrink-0 toque">
                Recebi
              </button>
            }
          />
        ))
      ) : (
        <Linha icone={IconWallet} cor="#1D9E75" titulo="Mensalidade em dia" detalhe="Nenhuma cobrança em aberto" />
      )}
      {baixa && (
        <Sheet title="Dar baixa na cobrança?" onClose={() => setBaixa(null)}>
          <div className="text-[0.875rem] leading-relaxed">
            <b>{baixa.referencia}</b>
            {baixa.valor ? ` · ${formatBRL(baixa.valor)}` : ""} de {aluno.nome} vai ficar como paga. Dá para reabrir depois no Financeiro.
          </div>
          <PrimaryButton onClick={darBaixa} disabled={baixando}>
            {baixando ? <Spinner size={18} color="rgb(var(--c-on-marca))" /> : "Confirmar: recebi"}
          </PrimaryButton>
          <OutlineButton onClick={() => setBaixa(null)}>Cancelar</OutlineButton>
        </Sheet>
      )}
    </div>
  );
}

function AbaCheckin({ aluno, onFeito }) {
  const toast = useToast();
  const { iniciar } = useSessaoTreino();
  const { isDemo } = useAuth();
  // O que o personal já marcou de cada aluno fica guardado: ao voltar para ele (mesa de alunos), nada se perde.
  const chaveRascunho = `foco:checkin:${aluno.id}`;
  const rascunho = useMemo(() => {
    try {
      return JSON.parse(sessionStorage.getItem(chaveRascunho) || "{}") || {};
    } catch {
      return {};
    }
  }, [chaveRascunho]);
  const [energia, setEnergia] = useState(rascunho.energia ?? null);
  const [sono, setSono] = useState(rascunho.sono ?? null);
  const [humor, setHumor] = useState(rascunho.humor ?? null);
  const [habitos, setHabitos] = useState(rascunho.habitos || {}); // dieta, refeicao, alcool, agua
  const [dor, setDor] = useState(!!rascunho.dor);
  const [dorLocal, setDorLocal] = useState(rascunho.dorLocal || "");
  const [obs, setObs] = useState(rascunho.obs || "");
  const salvouRascunho = useRef(true);
  useEffect(() => {
    if (!salvouRascunho.current) return;
    try {
      sessionStorage.setItem(chaveRascunho, JSON.stringify({ energia, sono, humor, habitos, dor, dorLocal, obs }));
    } catch {
      /* sem armazenamento: o rascunho só vale com a tela aberta */
    }
  }, [chaveRascunho, energia, sono, humor, habitos, dor, dorLocal, obs]);
  const limparRascunho = () => {
    salvouRascunho.current = false;
    try {
      sessionStorage.removeItem(chaveRascunho);
    } catch {
      /* nada a limpar */
    }
  };
  const [salvando, setSalvando] = useState(false);
  const [aberta, setAberta] = useState(null);

  useEffect(() => {
    if (isDemo) return;
    apiGet("/api/treino-sessoes?aberta=1").then((r) => setAberta(r.sessao)).catch(() => {});
  }, [isDemo]);

  const registrar = async () => {
    setSalvando(true);
    try {
      const checkin = { energia, sono, humor, ...habitos, dor, dorLocal: dor ? dorLocal.trim() : undefined, obs: obs.trim() || undefined };
      const r = await iniciar(checkin);
      setAberta(r.sessao);
      marcarAluno(aluno.id, "ok");
      limparRascunho();
      toast(r.nova ? "Check-in registrado e treino aberto." : "Check-in registrado na sessão em andamento.", "ok");
      onFeito();
    } catch (err) {
      toast(err.message || "Não foi possível registrar o check-in.");
    } finally {
      setSalvando(false);
    }
  };

  return (
    <>
      <Briefing aluno={aluno} />
      {aberta && (
        <div className="f-agora !rounded-[14px] mb-3">
          <div className="f-pulso">Sessão em andamento</div>
          <div className="font-bold text-[0.9375rem] mt-0.5">{aberta.titulo || "Treino de hoje"}</div>
          {aberta.checkin && <ResumoCheckin checkin={aberta.checkin} className="mt-1.5" />}
        </div>
      )}
      <div className="flex flex-col gap-[18px] mt-3">
        <div>
          <div className="font-extrabold text-[1.0625rem]">Como {String(aluno.nome).split(" ")[0]} chegou hoje?</div>
          <div className="text-[0.8125rem] text-muted mt-1">Tudo é opcional: toque no que importa. Fica no histórico do treino e ajuda a decidir a carga do dia.</div>
        </div>
        <Escala rotulo="Energia" valor={energia} onChange={setEnergia} />
        <Escala rotulo="Sono da noite" valor={sono} onChange={setSono} />
        <Escala rotulo="Humor" valor={humor} onChange={setHumor} />
        <div className="pt-1 border-t border-line">
          <div className="font-extrabold text-[0.9375rem] mt-3">Alimentação e hábitos</div>
          {PERGUNTAS_ESCOLHA.map((p) => (
            <Escolha key={p.campo} pergunta={p} valor={habitos[p.campo] || null} onChange={(v) => setHabitos((h) => ({ ...h, [p.campo]: v }))} />
          ))}
        </div>
        <button onClick={() => setDor((d) => !d)} role="switch" aria-checked={dor} className="flex items-center gap-3.5 text-left toque">
          <span className="flex-1"><b className="block text-[0.9375rem]">Alguma dor ou lesão?</b><span className="block text-[0.78rem] text-muted">O treino considera o que você marcar.</span></span>
          <span className="relative w-[50px] h-[30px] rounded-[9px] flex-shrink-0" style={{ background: dor ? "rgb(var(--c-marca))" : "rgb(var(--c-ink) / 0.14)" }}>
            <span className="absolute top-1 w-[22px] h-[22px] rounded-[6px]" style={{ left: dor ? 24 : 4, background: dor ? "rgb(var(--c-on-marca))" : "rgb(var(--c-ink) / 0.55)" }} />
          </span>
        </button>
        {dor && <input className={`${inputCls} mt-2`} placeholder="Onde? Ex.: ombro direito" aria-label="Local da dor" maxLength={60} value={dorLocal} onChange={(e) => setDorLocal(e.target.value)} />}
        <Campo rotulo="Observação" dica="Opcional.">
          <textarea className={`${inputCls} resize-none`} rows={2} placeholder="Algo que vale registrar" aria-label="Observação do check-in" maxLength={300} value={obs} onChange={(e) => setObs(e.target.value)} />
        </Campo>
        <div>
          <PrimaryButton seta onClick={registrar} disabled={salvando} className="!mt-0">
            {salvando ? <Spinner size={18} color="rgb(var(--c-on-marca))" /> : "Registrar check-in"}
          </PrimaryButton>
          <OutlineButton onClick={() => { limparRascunho(); onFeito(); }}>Pular o check-in</OutlineButton>
        </div>
      </div>
    </>
  );
}

// ---------------- Treino: iniciar um treino ou registrar testes ----------------

// O personal escolhe o que vai fazer agora: conduzir o treino do dia (série a série) ou só registrar testes físicos
// (força, saltos, corrida, mobilidade...), para comparar o aluno com ele mesmo, sem acompanhar um treino inteiro.
function AbaTreino({ aluno, versao, onTestes }) {
  const [params, setParams] = useSearchParams();
  const modo = params.get("modo") === "testes" ? "testes" : "treino";
  const trocar = (m) => {
    const p = new URLSearchParams(params);
    p.set("aba", "treino");
    if (m === "testes") p.set("modo", "testes");
    else p.delete("modo");
    setParams(p, { replace: true });
  };
  const OPCOES = [
    ["treino", "Iniciar um treino", "Conduzir o treino do dia"],
    ["testes", "Registrar testes", "Força, saltos, cardio..."],
  ];
  return (
    <>
      <div className="grid grid-cols-2 gap-2 mb-4" role="radiogroup" aria-label="O que fazer agora" data-testid="escolha-treino-testes">
        {OPCOES.map(([id, titulo, sub]) => (
          <button key={id} type="button" role="radio" aria-checked={modo === id} onClick={() => trocar(id)} data-testid={`modo-${id}`} className="text-left rounded-[14px] px-3.5 py-3 min-h-[64px] border-2 toque" style={modo === id ? { borderColor: "rgb(var(--c-marca))", background: suave("rgb(var(--c-marca))", 14) } : { borderColor: "rgb(var(--c-line))", background: "rgb(var(--c-surface))" }}>
            <span className="block font-extrabold text-[0.9375rem] leading-tight">{titulo}</span>
            <span className="block text-[0.75rem] text-muted mt-0.5 leading-snug">{sub}</span>
          </button>
        ))}
      </div>
      {modo === "testes" ? <TestesDeCarga aluno={aluno} /> : <AbaTreinoDoDia aluno={aluno} versao={versao} />}
    </>
  );
}

// ---------------- Treino do dia ----------------

function AbaTreinoDoDia({ aluno, versao }) {
  const navigate = useNavigate();
  const toast = useToast();
  const { data: treino, loading, error, reload, refetch } = useTreinoAtribuido();
  const { data: historico } = useHistoricoTreino();
  const trocarDia = useTrocarDia();
  const [ocupado, setOcupado] = useState(false);

  if (loading && !treino) return <div className="py-10 flex justify-center"><Spinner size={22} color="rgb(var(--c-marca))" /></div>;
  if (error && !treino) return <ErrorState message={error} onRetry={reload} />;
  const exercicios = treino?.treinoHoje?.exercicios || [];
  if (!treino || !exercicios.length) {
    return (
      <Card className="text-center !p-6">
        <div className="font-bold">Este aluno ainda não tem treino</div>
        <div className="text-[0.8125rem] text-muted mt-1">Monte o programa dele e volte aqui.</div>
        <PrimaryButton onClick={() => navigate(`/treinador/alunos/${aluno.id}?acao=treino`)}>Atribuir treino</PrimaryButton>
      </Card>
    );
  }
  const dias = treino.programa?.dias || [];
  const diaAtual = treino.programa?.diaAtual ?? 0;
  const feitas = exercicios.reduce((t, e) => t + (e.series || []).filter((s) => s.feita).length, 0);
  const total = exercicios.reduce((t, e) => t + (e.series || []).length, 0);
  const blocos = agruparBlocos(exercicios);

  const mudarDia = async (i) => {
    if (i === diaAtual || ocupado) return;
    setOcupado(true);
    try {
      await trocarDia(i);
      await refetch();
    } catch (err) {
      toast(err.message || "Não foi possível trocar o treino.");
    } finally {
      setOcupado(false);
    }
  };

  return (
    <>
      {dias.length > 1 && (
        <>
          <div className="text-[0.75rem] font-extrabold tracking-wider uppercase text-muted mb-2">Qual treino o aluno vai fazer?</div>
          <div className="space-y-2 mb-4" data-testid="escolher-treino-aluno">
            {dias.map((d, i) => {
              const [letra, ...resto] = String(d.nome).split(" · ");
              const ativo = i === diaAtual;
              return (
                <button key={d.id || i} onClick={() => mudarDia(i)} disabled={ocupado} aria-pressed={ativo} className="w-full text-left disabled:opacity-60">
                  <Card className="!p-3 flex items-center gap-3" style={ativo ? { borderColor: suave("rgb(var(--c-marca))", 60) } : undefined}>
                    <div className="w-10 h-10 rounded-[14px] flex items-center justify-center font-display font-bold flex-shrink-0" style={{ background: suave("rgb(var(--c-marca))", ativo ? 24 : 10), color: "rgb(var(--c-marca-texto))" }}>{letra.length <= 3 ? letra : i + 1}</div>
                    <div className="min-w-0 flex-1">
                      <div className="font-bold text-[0.875rem] break-words">{resto.length ? resto.join(" · ") : d.nome}</div>
                      <div className="text-[0.75rem] text-muted">{d.exercicios?.length ?? d.qtd ?? 0} exercícios{d.feitoEm ? ` · feito em ${new Date(d.feitoEm).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })}` : " · ainda não feito"}</div>
                    </div>
                    {ativo && <span className="text-[0.625rem] font-extrabold tracking-wider uppercase rounded-[7px] px-2 py-1" style={{ color: "rgb(var(--c-marca-texto))", background: suave("rgb(var(--c-marca))", 16) }}>Escolhido</span>}
                  </Card>
                </button>
              );
            })}
          </div>
        </>
      )}
      <div className="rounded-[28px] border p-4" style={{ borderColor: suave("rgb(var(--c-marca))", 45), background: `${suave("rgb(var(--c-marca))", 16)}` }}>
        <div className="text-[0.6875rem] font-extrabold tracking-[0.14em] uppercase" style={{ color: "rgb(var(--c-marca-texto))" }}>Treino de hoje</div>
        <div className="font-display font-bold text-[1.375rem] leading-tight mt-1">{treino.treinoHoje.title}</div>
        <div className="text-[0.8125rem] text-muted mt-1">
          {exercicios.length} exercícios · {total} séries{feitas > 0 ? ` · ${feitas} feitas` : ""}
        </div>
        <PrimaryButton onClick={() => navigate(`/atendimento/${aluno.id}/treino`)} className="!min-h-[58px] !text-[1.0625rem]">
          <IconPlay size={16} color="rgb(var(--c-on-marca))" filled /> {feitas > 0 ? "Continuar o treino do aluno" : "Começar o treino do aluno"}
        </PrimaryButton>
        <CardioNoTreino antes />
        <div className="text-[0.75rem] text-muted mt-2.5 leading-relaxed">Você marca as séries, a carga e o feedback na palma da mão. Bi-set, super-set e circuito aparecem em blocos.</div>
      </div>

      <SectionLabel>Exercícios e última carga</SectionLabel>
      <div className="space-y-2">
        {blocos.map((b) => (
          <div key={b.id}>
            {b.bloco && (
              <div className="flex items-center gap-2 pt-1 pb-1.5 text-[0.6875rem] font-extrabold tracking-wider uppercase" style={{ color: "#FFB020" }}>
                <IconBolt size={12} /> {metodoVisivel(b.metodo)?.nome} · {b.itens.length} exercícios · {b.rodadas} rodadas
              </div>
            )}
            {b.itens.map((e) => {
              const un = unidadeDoExercicio(e.nome);
              return (
                <Card key={e.id} className="!p-3 mb-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-bold text-[0.9375rem] min-w-0 break-words">{nomeLimpo(e.nome)}</div>
                    <div className="font-num text-[0.8125rem] text-muted flex-shrink-0">
                      {e.series?.length || 0}x{e.series?.[0]?.reps || "—"}
                      {un.chave !== "reps" ? ` ${un.curto}` : ""}
                      {e.series?.[0]?.carga ? ` · ${e.series[0].carga}kg` : ""}
                    </div>
                  </div>
                  {historico?.ultimas?.[e.nome] && (
                    <div className="mt-2">
                      <UltimaVez ultima={historico.ultimas[e.nome]} rodada={0} sugestao={historico.sugestoes?.[e.nome]} compacto />
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        ))}
      </div>

      <SectionLabel>Histórico de treinos do aluno</SectionLabel>
      <HistoricoTreino key={versao} alunoId={aluno.id} versao={versao} treinador />
    </>
  );
}

// ---------------- Ferramentas do atendimento ----------------

function Atalho({ icone: Icone, rotulo, detalhe, onClick }) {
  return (
    <button onClick={onClick} className="w-full flex items-center gap-3 min-h-[64px] rounded-[14px] bg-surface px-4 text-left shadow-card toque">
      <span className="w-10 h-10 rounded-[14px] bg-greenDim text-greenText flex items-center justify-center flex-shrink-0">
        <Icone size={19} />
      </span>
      <span className="min-w-0">
        <span className="block font-bold text-[0.9375rem] leading-tight">{rotulo}</span>
        {detalhe && <span className="block text-[0.75rem] text-muted leading-snug">{detalhe}</span>}
      </span>
    </button>
  );
}

function AbaMais({ aluno }) {
  const navigate = useNavigate();
  const id = aluno.id;
  return (
    <div className="space-y-2.5">
      <Atalho icone={IconCheckin} rotulo="Avaliar agora" detalhe="Medidas, dobras e fotos, com o modelo combinado" onClick={() => navigate(`/treinador/alunos/${id}?acao=avaliar`)} />
      <Atalho icone={IconCamera} rotulo="Fotos de acompanhamento" detalhe="Registrar ou pedir ao aluno" onClick={() => navigate(`/treinador/alunos/${id}?aba=evolucao`)} />
      <Atalho icone={IconDumbbell} rotulo="Editar o programa" detalhe="Exercícios, métodos, blocos e cargas" onClick={() => navigate(`/treinador/alunos/${id}?acao=treino`)} />
      <Atalho icone={IconTrend} rotulo="Evolução e progressão" detalhe="Cargas por exercício, recordes e volume" onClick={() => navigate(`/treinador/alunos/${id}?aba=evolucao`)} />
      <Atalho icone={IconCard} rotulo="Cobrar" detalhe="Mensalidade já com o valor combinado" onClick={() => navigate(`/treinador/financeiro?nova=1&aluno=${id}`)} />
      <Atalho icone={IconMegaphone} rotulo="Avisar o aluno" detalhe="Aviso com push e destino ao tocar" onClick={() => navigate(`/treinador/notificacao?aluno=${id}`)} />
      <Atalho icone={IconVideo} rotulo="Recado em vídeo" detalhe="Grave um vídeo só para este aluno" onClick={() => navigate("/treinador/recados?novo=1")} />
      <Atalho icone={IconAthlete} rotulo="Ficha completa" detalhe="Resumo, cardio, cobrança e histórico" onClick={() => navigate(`/treinador/alunos/${id}`)} />
    </div>
  );
}
