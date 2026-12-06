import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAgenda, useAgendaAcoes, useAlunos, useApiPost } from "../hooks/useData";
import { useToast } from "../components/Toast";
import { Card, Avatar, Chip, Sheet, PrimaryButton, OutlineButton, EmptyState, ErrorState, Spinner, inputCls } from "../components/ui";
import { TIPOS, FILTROS_AGENDA, DIAS_CURTOS, gradeDoMes, hojeLocal, nomeDoMes, primeiroDoMes, somarMeses, diaCompleto, horaDe, deIso } from "../lib/agendaUi";
import { IconChevronLeft, IconChevronRight, IconPlus, IconCalendar, IconPlay, IconCheck } from "../icons";

const iniciais = (nome) => String(nome || "").trim().split(/\s+/).slice(0, 2).map((p) => p[0]).join("").toUpperCase() || "?";

// "Cheguei": o aluno avisa que está no local. A presença de hoje fica marcada e o personal recebe o aviso (se quiser).
function Cheguei() {
  const post = useApiPost();
  const toast = useToast();
  const [feito, setFeito] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const chegar = async () => {
    setOcupado(true);
    try {
      const r = await post("/api/presenca?acao=cheguei");
      setFeito(true);
      toast(r?.jaTinha ? "Você já está marcado hoje." : "Presença marcada. Seu personal foi avisado.", "ok");
    } catch (err) {
      toast(err.message || "Não foi possível marcar agora.");
    } finally {
      setOcupado(false);
    }
  };
  return (
    <button onClick={chegar} disabled={ocupado || feito} className="btn-3d mt-4 w-full min-h-[60px] rounded-[20px] bg-green text-onGreen flex items-center justify-center gap-2.5 font-display font-extrabold text-[1.0625rem] disabled:opacity-80">
      {ocupado ? <Spinner size={20} color="rgb(var(--c-on-marca))" /> : <><IconCheck size={20} color="rgb(var(--c-on-marca))" /> {feito ? "Presença de hoje marcada" : "Cheguei para o treino"}</>}
    </button>
  );
}

// Marcar um atendimento: com um aluno (ou livre), dia, hora, duração e, se quiser, toda semana.
function FormAtendimento({ dia, onClose, onSalvo }) {
  const acoes = useAgendaAcoes();
  const toast = useToast();
  const { data: alunos } = useAlunos();
  const [alunoId, setAlunoId] = useState("");
  const [titulo, setTitulo] = useState("Atendimento");
  const [data, setData] = useState(dia);
  const [hora, setHora] = useState("08:00");
  const [duracao, setDuracao] = useState(60);
  const [semanal, setSemanal] = useState(false);
  const [obs, setObs] = useState("");
  const [salvando, setSalvando] = useState(false);
  const ativos = (alunos || []).filter((a) => a.status !== "inativo");

  const salvar = async () => {
    if (!data || !hora) return toast("Escolha o dia e a hora.");
    setSalvando(true);
    try {
      const nome = ativos.find((a) => a.id === alunoId)?.nome;
      await acoes("criar", {
        titulo: titulo.trim() || (nome ? `Atendimento · ${nome.split(" ")[0]}` : "Atendimento"),
        inicio: new Date(`${data}T${hora}:00`).toISOString(),
        inicioLocal: `${data}T${hora}`,
        alunoId: alunoId || undefined,
        duracaoMin: duracao,
        repete: semanal ? "semanal" : "nenhuma",
        obs: obs.trim() || undefined,
      });
      toast(alunoId ? "Atendimento marcado. O aluno foi avisado." : "Atendimento marcado.", "ok");
      onSalvo();
    } catch (err) {
      toast(err.message || "Não foi possível marcar.");
      setSalvando(false);
    }
  };

  return (
    <Sheet title="Marcar atendimento" onClose={onClose}>
      <label className="block text-[0.75rem] font-bold text-muted mb-1.5">Aluno</label>
      <select className={inputCls} value={alunoId} onChange={(e) => setAlunoId(e.target.value)} aria-label="Aluno do atendimento">
        <option value="">Sem aluno específico</option>
        {ativos.map((a) => (
          <option key={a.id} value={a.id}>{a.nome}</option>
        ))}
      </select>
      <label className="block text-[0.75rem] font-bold text-muted mt-3 mb-1.5">Título</label>
      <input className={inputCls} value={titulo} maxLength={80} onChange={(e) => setTitulo(e.target.value)} aria-label="Título" />
      <div className="grid grid-cols-2 gap-2.5 mt-3">
        <div>
          <label className="block text-[0.75rem] font-bold text-muted mb-1.5">Dia</label>
          <input type="date" className={inputCls} value={data} onChange={(e) => setData(e.target.value)} aria-label="Dia" />
        </div>
        <div>
          <label className="block text-[0.75rem] font-bold text-muted mb-1.5">Hora</label>
          <input type="time" className={inputCls} value={hora} onChange={(e) => setHora(e.target.value)} aria-label="Hora" />
        </div>
      </div>
      <label className="block text-[0.75rem] font-bold text-muted mt-3 mb-1.5">Duração</label>
      <div className="flex gap-2">
        {[30, 45, 60, 90].map((m) => (
          <Chip key={m} ativo={duracao === m} onClick={() => setDuracao(m)}>{m} min</Chip>
        ))}
      </div>
      <button onClick={() => setSemanal((v) => !v)} role="switch" aria-checked={semanal} className="mt-4 w-full min-h-[52px] rounded-2xl bg-surface2 px-4 flex items-center justify-between text-left">
        <span>
          <span className="block font-bold text-[0.9375rem]">Repetir toda semana</span>
          <span className="block text-[0.75rem] text-muted">Mesmo dia e hora, sem precisar marcar de novo</span>
        </span>
        <span className={`w-12 h-7 rounded-full p-0.5 flex-shrink-0 transition-colors ${semanal ? "bg-green" : "bg-line"}`}>
          <span className={`block w-6 h-6 rounded-full bg-white transition-transform ${semanal ? "translate-x-5" : ""}`} />
        </span>
      </button>
      <textarea className={`${inputCls} resize-none mt-3`} rows={2} maxLength={300} placeholder="Observação (opcional)" aria-label="Observação" value={obs} onChange={(e) => setObs(e.target.value)} />
      <PrimaryButton onClick={salvar} disabled={salvando}>
        {salvando ? <Spinner size={18} color="rgb(var(--c-on-marca))" /> : "Marcar atendimento"}
      </PrimaryButton>
    </Sheet>
  );
}

// Ações de um atendimento marcado (só o personal): atender agora, marcar como feito ou apagar.
function AcoesAtendimento({ ev, onClose, onMudou }) {
  const navigate = useNavigate();
  const acoes = useAgendaAcoes();
  const toast = useToast();
  const [ocupado, setOcupado] = useState(false);
  const serie = ev.repete === "semanal";
  const rodar = async (acao, corpo, msg) => {
    setOcupado(true);
    try {
      await acoes(acao, corpo);
      toast(msg, "ok");
      onMudou();
    } catch (err) {
      toast(err.message || "Não foi possível concluir.");
      setOcupado(false);
    }
  };
  return (
    <Sheet title={ev.titulo} onClose={onClose}>
      <div className="text-[0.875rem] text-muted -mt-2 mb-3">
        {ev.nome ? `${ev.nome} · ` : ""}
        {horaDe(ev.quando)}
        {ev.duracaoMin ? ` · ${ev.duracaoMin} min` : ""}
        {serie ? " · toda semana" : ""}
      </div>
      {ev.alunoId && (
        <PrimaryButton onClick={() => { onClose(); navigate(`/treinador/atendimento/${ev.alunoId}`); }}>
          <IconPlay size={16} color="rgb(var(--c-on-marca))" filled /> Atender agora
        </PrimaryButton>
      )}
      {!serie && (
        <OutlineButton disabled={ocupado} onClick={() => rodar("atualizar", { id: ev.agendaId, status: "feito" }, "Marcado como feito.")}>
          <IconCheck size={16} /> Marcar como feito
        </OutlineButton>
      )}
      <OutlineButton disabled={ocupado} onClick={() => rodar("excluir", { id: ev.agendaId }, serie ? "Série apagada." : "Atendimento apagado.")}>
        {serie ? "Apagar a série inteira" : "Apagar atendimento"}
      </OutlineButton>
    </Sheet>
  );
}

function SeletorAluno({ valor, onChange }) {
  const { data: alunos } = useAlunos();
  const [aberto, setAberto] = useState(false);
  const atual = (alunos || []).find((a) => a.id === valor);
  return (
    <>
      <Chip ativo={!!valor} onClick={() => setAberto(true)} aria-haspopup="dialog">
        {atual ? atual.nome.split(" ")[0] : "Todos os alunos"}
      </Chip>
      {aberto && (
        <Sheet title="Ver a agenda de" onClose={() => setAberto(false)}>
          <div className="space-y-1.5">
            <button onClick={() => { onChange(null); setAberto(false); }} className={`w-full min-h-[52px] rounded-2xl px-4 text-left font-bold text-[0.9375rem] ${!valor ? "bg-greenDim text-greenText" : "bg-surface2"}`}>
              Todos os alunos
            </button>
            {(alunos || []).filter((a) => a.status !== "inativo").map((a) => (
              <button key={a.id} onClick={() => { onChange(a.id); setAberto(false); }} className={`w-full flex items-center gap-3 min-h-[52px] rounded-2xl px-3.5 text-left ${valor === a.id ? "bg-greenDim text-greenText" : "bg-surface2"}`}>
                <Avatar initials={iniciais(a.nome)} src={a.fotoUrl} size={34} />
                <span className="font-bold text-[0.9375rem] truncate">{a.nome}</span>
              </button>
            ))}
          </div>
        </Sheet>
      )}
    </>
  );
}

// Calendário de tudo: treinos, cardio, avaliações, cobranças, relatórios, correções, recados, aulas, presenças e
// atendimentos marcados. O personal vê todos os alunos (ou um só) e marca atendimentos; o aluno vê só os dele.
export default function Agenda({ papel = "treinador" }) {
  const navigate = useNavigate();
  const hoje = hojeLocal();
  const [mes, setMes] = useState(primeiroDoMes(hoje));
  const [dia, setDia] = useState(hoje);
  const [filtro, setFiltro] = useState("tudo");
  const [alunoFiltro, setAlunoFiltro] = useState(null);
  const [marcando, setMarcando] = useState(false);
  const [acaoEv, setAcaoEv] = useState(null);
  const ehTreinador = papel === "treinador";

  const grade = useMemo(() => gradeDoMes(mes), [mes]);
  const { data, loading, error, refetch, reload } = useAgenda(grade[0], grade[41], alunoFiltro, papel);

  const permitidos = FILTROS_AGENDA.find((f) => f.valor === filtro)?.tipos;
  const porDia = useMemo(() => {
    const m = {};
    for (const e of data?.eventos || []) {
      if (permitidos && !permitidos.includes(e.tipo)) continue;
      (m[e.dia] || (m[e.dia] = [])).push(e);
    }
    return m;
  }, [data, permitidos]);
  const doDia = porDia[dia] || [];

  const resumo = useMemo(() => {
    const c = {};
    for (const e of data?.eventos || []) if (e.dia.slice(0, 7) === mes.slice(0, 7)) c[e.tipo] = (c[e.tipo] || 0) + 1;
    return [["treino", "treinos"], ["agendado", "atendimentos"], ["avaliacao", "avaliações"], ["pagamento", "cobranças"]].filter(([t]) => c[t]).map(([t, r]) => `${c[t]} ${r}`).join(" · ");
  }, [data, mes]);

  const irMes = (n) => {
    const novo = somarMeses(mes, n);
    setMes(novo);
    setDia(novo.slice(0, 7) === hoje.slice(0, 7) ? hoje : novo);
  };
  const irHoje = () => {
    setMes(primeiroDoMes(hoje));
    setDia(hoje);
  };

  const abrir = (e) => {
    if (e.tipo === "agendado" && ehTreinador && e.agendaId) return setAcaoEv(e);
    if (e.destino) navigate(e.destino);
  };

  return (
    <div className="px-[18px] pt-6 pb-4 page-enter">
      <div className="flex items-center justify-between gap-3">
        <h1 className="font-display text-[1.625rem] font-bold leading-tight">Agenda</h1>
        {ehTreinador && (
          <PrimaryButton onClick={() => setMarcando(true)} className="!mt-0 !w-auto px-4 !min-h-[44px] !text-[0.8125rem]">
            <IconPlus size={16} color="rgb(var(--c-on-marca))" /> Marcar
          </PrimaryButton>
        )}
      </div>

      {!ehTreinador && <Cheguei />}

      <div className="flex items-center justify-between mt-4">
        <button onClick={() => irMes(-1)} aria-label="Mês anterior" className="w-11 h-11 rounded-full bg-surface2 flex items-center justify-center toque">
          <IconChevronLeft size={18} />
        </button>
        <button onClick={irHoje} className="min-h-[44px] px-3 font-display font-bold text-[1.0625rem] first-letter:uppercase toque" aria-label="Voltar para hoje">
          {nomeDoMes(mes)}
        </button>
        <button onClick={() => irMes(1)} aria-label="Próximo mês" className="w-11 h-11 rounded-full bg-surface2 flex items-center justify-center toque">
          <IconChevronRight size={18} />
        </button>
      </div>

      <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-[18px] px-[18px] mt-3 pb-1" role="group" aria-label="Filtrar a agenda">
        {ehTreinador && <SeletorAluno valor={alunoFiltro} onChange={setAlunoFiltro} />}
        {FILTROS_AGENDA.map((f) => (
          <Chip key={f.valor} ativo={filtro === f.valor} onClick={() => setFiltro(f.valor)}>{f.rotulo}</Chip>
        ))}
      </div>

      <Card className="!p-2.5 mt-3" aria-busy={loading}>
        <div className="grid grid-cols-7 text-center mb-1" aria-hidden="true">
          {DIAS_CURTOS.map((d, i) => (
            <div key={i} className="text-[0.6875rem] font-extrabold text-muted py-1">{d}</div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-y-1" role="grid" aria-label={`Calendário de ${nomeDoMes(mes)}`}>
          {grade.map((d) => {
            const dentro = d.slice(0, 7) === mes.slice(0, 7);
            const eventos = porDia[d] || [];
            const tipos = [...new Set(eventos.map((e) => e.tipo))];
            const selecionado = d === dia;
            const ehHoje = d === hoje;
            return (
              <button
                key={d}
                role="gridcell"
                onClick={() => {
                  setDia(d);
                  if (!dentro) setMes(primeiroDoMes(d));
                }}
                aria-label={`${diaCompleto(d)}${eventos.length ? `, ${eventos.length} ${eventos.length === 1 ? "evento" : "eventos"}` : ""}`}
                aria-pressed={selecionado}
                className={`relative min-h-[48px] mx-0.5 rounded-xl flex flex-col items-center justify-center toque ${selecionado ? "bg-green text-onGreen" : ehHoje ? "ring-2 ring-green/70" : ""} ${dentro ? "" : "opacity-35"}`}
              >
                <span className={`font-num text-[0.9375rem] leading-none ${selecionado ? "" : ehHoje ? "text-greenText" : ""}`}>{Number(d.slice(8, 10))}</span>
                <span className="flex gap-[3px] mt-1.5 h-[6px]">
                  {tipos.slice(0, 4).map((t) => (
                    <i key={t} className="block w-[6px] h-[6px] rounded-full" style={{ background: selecionado ? "rgb(var(--c-on-marca))" : TIPOS[t]?.cor }} />
                  ))}
                </span>
              </button>
            );
          })}
        </div>
      </Card>
      {resumo && <div className="text-[0.75rem] text-muted mt-2 px-1">{resumo} em {nomeDoMes(mes).split(" ")[0]}</div>}

      <div className="flex items-baseline justify-between mt-5 mb-2">
        <div className="font-display font-bold text-[1.0625rem] first-letter:uppercase">{dia === hoje ? "Hoje" : diaCompleto(dia)}</div>
        {dia === hoje && <div className="text-[0.75rem] text-muted first-letter:uppercase">{deIso(dia).toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })}</div>}
      </div>

      {error && !data ? (
        <ErrorState message={error} onRetry={reload} />
      ) : loading && !data ? (
        <div className="space-y-2" aria-busy="true">{[0, 1, 2].map((i) => <div key={i} className="h-[64px] rounded-[18px] bg-surface animate-pulse" />)}</div>
      ) : doDia.length ? (
        <ul className="space-y-2">
          {doDia.map((e) => {
            const t = TIPOS[e.tipo] || TIPOS.recado;
            const Icone = t.icone;
            return (
              <li key={e.id}>
                <button onClick={() => abrir(e)} className="w-full flex items-center gap-3 min-h-[64px] rounded-[18px] border border-line bg-surface px-3.5 py-2.5 text-left shadow-card toque">
                  <span className="w-10 h-10 rounded-2xl flex items-center justify-center flex-shrink-0" style={{ background: `${t.cor}26`, color: t.cor }}>
                    <Icone size={19} />
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="block font-bold text-[0.9375rem] truncate">{ehTreinador && e.nome ? `${e.nome} · ` : ""}{e.titulo}</span>
                    <span className="block text-[0.75rem] text-muted truncate">{[t.rotulo, e.detalhe].filter(Boolean).join(" · ")}</span>
                  </span>
                  {!t.semHora && <span className="font-num text-[0.8125rem] text-muted flex-shrink-0">{horaDe(e.quando)}</span>}
                  <IconChevronRight size={15} color="rgb(var(--c-muted))" />
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <EmptyState
          icon={IconCalendar}
          title="Nada neste dia"
          description={ehTreinador ? "Marque um atendimento ou escolha outro dia no calendário." : "Quando seu personal marcar um atendimento, ele aparece aqui."}
          acao={ehTreinador ? <button onClick={() => setMarcando(true)} className="mt-3 min-h-[44px] px-5 rounded-full bg-green text-onGreen text-[0.8125rem] font-extrabold">Marcar atendimento</button> : null}
        />
      )}

      {marcando && <FormAtendimento dia={dia} onClose={() => setMarcando(false)} onSalvo={() => { setMarcando(false); refetch(); }} />}
      {acaoEv && <AcoesAtendimento ev={acaoEv} onClose={() => setAcaoEv(null)} onMudou={() => { setAcaoEv(null); refetch(); }} />}
    </div>
  );
}
