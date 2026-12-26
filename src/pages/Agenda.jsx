import React, { useEffect, useMemo, useState } from "react";
import { Titulo } from "../components/Campo";
import { useNavigate, useOutletContext, useSearchParams } from "react-router-dom";
import { useAgenda, useAgendaAcoes, useAlunos, useFaltasAcoes } from "../hooks/useData";
import { FormReposicao } from "../components/Reposicao";
import Cheguei from "../components/Cheguei";
import { useToast } from "../components/Toast";
import { Card, Avatar, Chip, Sheet, PrimaryButton, OutlineButton, EmptyState, ErrorState, Spinner, inputCls, Campo, BotaoPequeno } from "../components/ui";
import { TIPOS, CATEGORIAS, ORDEM_CATEGORIAS, PUBLICOS, IDEIAS_DE_EVENTO, aparenciaDe, textoVagas, FILTROS_AGENDA, gradeDoMes, hojeLocal, nomeDoMes, primeiroDoMes, somarMeses, diaCompleto, horaDe, deIso } from "../lib/agendaUi";
import { IconChevronLeft, IconChevronRight, IconPlus, IconCalendar, IconPlay, IconCheck, IconCheckin } from "../icons";
import { alunoAtivo } from "../lib/situacaoAluno";
import VagasDoEvento from "../components/VagasDoEvento";
import { DIAS_ABREV } from "../lib/format";
import { ACOES_TREINADOR } from "../lib/navegacao";
import { acaoDoTipo, compromissosDoTipo, modoDoCompromisso, tipoDe, ROTULOS } from "../lib/tipoAluno";

// Sessão de consultoria (ou atendimento antigo de aluno de consultoria): avisa e remarca, sem prazo nem crédito de reposição.
const ehSessao = (tipoAluno, categoria) => modoDoCompromisso(tipoAluno, categoria || "atendimento") === "sessao";

const iniciais = (nome) => String(nome || "").trim().split(/\s+/).slice(0, 2).map((p) => p[0]).join("").toUpperCase() || "?";

// Chave de ligar e desligar, no mesmo estilo dos ajustes.
function Chave({ ligado, onChange, titulo, detalhe, testid }) {
  return (
    <button onClick={() => onChange(!ligado)} role="switch" aria-checked={ligado} data-testid={testid} className="mt-3 w-full min-h-[52px] rounded-cartao bg-superficie-2 px-4 flex items-center justify-between text-left">
      <span>
        <span className="block font-bold text-corpo">{titulo}</span>
        <span className="block text-legenda text-texto-2">{detalhe}</span>
      </span>
      <span className={`w-12 h-7 rounded-controle p-0.5 flex-shrink-0 transition-colors ${ligado ? "bg-marca" : "bg-linha"}`}>
        <span className={`block w-6 h-6 rounded-controle bg-white transition-transform ${ligado ? "translate-x-5" : ""}`} />
      </span>
    </button>
  );
}

const rotuloCampo = "block text-legenda font-extrabold tracking-wide uppercase text-texto-2 mb-1.5";

// Passo 2: só o que aquele tipo pede (aluno, título, dia, hora, duração, local, repetição, observação, aviso).
function FormMarcar({ tipo, dia, alunoInicial = "", onTrocar, onSalvo }) {
  const c = CATEGORIAS[tipo];
  const acoes = useAgendaAcoes();
  const toast = useToast();
  const { data: alunos } = useAlunos();
  const [publico, setPublico] = useState(c.publicos[0]);
  const [alunoId, setAlunoId] = useState(alunoInicial);
  const [titulo, setTitulo] = useState("");
  const [data, setData] = useState(dia);
  const [hora, setHora] = useState(tipo === "evento" ? "09:00" : "08:00");
  const [duracao, setDuracao] = useState(c.duracoes.includes(60) ? 60 : c.duracoes[0]);
  const [local, setLocal] = useState("");
  const [semanal, setSemanal] = useState(false);
  const [obs, setObs] = useState("");
  const [vagas, setVagas] = useState("");
  const [avisar, setAvisar] = useState(true);
  const [salvando, setSalvando] = useState(false);
  // Cada compromisso é de um tipo de aluno: atendimento é do presencial, sessão é da consultoria, aula avulsa é de qualquer um.
  const porTipo = ["atendimento", "sessao", "aula"].includes(tipo);
  const ativos = (alunos || []).filter(alunoAtivo).filter((a) => !porTipo || compromissosDoTipo(tipoDe(a)).includes(tipo));
  const nome = ativos.find((a) => a.id === alunoId)?.nome;
  // Aluno que veio escolhido mas não combina com este tipo de compromisso não fica marcado às escondidas.
  useEffect(() => {
    if (alunos && alunoId && !nome) setAlunoId("");
  }, [alunos, alunoId, nome]);
  const primeiro = nome ? nome.split(" ")[0] : "";
  const tituloAuto = tipo === "evento" || tipo === "outro" ? "" : primeiro && publico === "aluno" ? `${c.rotulo} · ${primeiro}` : c.rotulo;
  const precisaTitulo = tipo === "evento" || tipo === "outro";
  const Icone = c.icone;
  const avisaAluno = publico === "aluno";
  const avisaTodos = publico === "todos";

  const salvar = async () => {
    if (publico === "aluno" && !alunoId) return toast(tipo === "avaliacao" ? "Escolha o aluno da avaliação." : "Escolha o aluno.");
    if (precisaTitulo && !titulo.trim()) return toast(tipo === "evento" ? "Dê um nome ao evento." : "Dê um nome ao compromisso.");
    if (!data || !hora) return toast("Escolha o dia e a hora.");
    setSalvando(true);
    try {
      await acoes("criar", {
        tipo,
        titulo: titulo.trim() || tituloAuto || c.rotulo,
        inicio: new Date(`${data}T${hora}:00`).toISOString(),
        inicioLocal: `${data}T${hora}`,
        alunoId: avisaAluno ? alunoId : undefined,
        paraTodos: avisaTodos,
        vagas: tipo === "evento" && avisaTodos && vagas ? Number(vagas) : undefined,
        local: local.trim() || undefined,
        duracaoMin: duracao,
        repete: c.semanal && semanal ? "semanal" : "nenhuma",
        obs: obs.trim() || undefined,
        avisar: publico === "ninguem" ? false : avisar,
      });
      toast(publico !== "ninguem" && avisar ? (avisaTodos ? "Marcado. Os alunos foram avisados." : "Marcado. O aluno foi avisado.") : "Marcado na agenda.", "ok");
      onSalvo();
    } catch (err) {
      toast(err.message || "Não foi possível marcar.");
      setSalvando(false);
    }
  };

  return (
    <div data-testid={`marcar-form-${tipo}`}>
      <div className="flex items-center gap-3 -mt-1 mb-3">
        <span className="w-10 h-10 rounded-cartao flex items-center justify-center flex-shrink-0" style={{ background: `${c.cor}26`, color: c.cor }}>
          <Icone size={19} />
        </span>
        <span className="flex-1 min-w-0">
          <span className="block font-bold text-corpo">{c.rotulo}</span>
          <span className="block text-legenda text-texto-2 truncate">{c.detalhe}</span>
        </span>
        <BotaoPequeno onClick={onTrocar} data-testid="marcar-trocar-tipo">Trocar</BotaoPequeno>
      </div>

      {c.publicos.length > 1 && (
        <>
          <label className={rotuloCampo}>Para quem</label>
          <div className="flex gap-2 flex-wrap" role="group" aria-label="Para quem">
            {c.publicos.map((p) => (
              <Chip key={p} ativo={publico === p} onClick={() => setPublico(p)}>{PUBLICOS[p]}</Chip>
            ))}
          </div>
        </>
      )}
      {publico === "aluno" && (
        <>
          <label className={`${rotuloCampo} mt-3`}>Aluno</label>
          <select className={inputCls} value={alunoId} onChange={(e) => setAlunoId(e.target.value)} aria-label="Aluno">
            <option value="">Escolha o aluno</option>
            {ativos.map((a) => (
              <option key={a.id} value={a.id}>{a.nome}{tipo === "aula" ? ` · ${ROTULOS[tipoDe(a)]}` : ""}</option>
            ))}
          </select>
          {porTipo && tipo !== "aula" && <div className="text-legenda text-texto-2 mt-1.5 leading-snug" data-testid="aviso-tipo-compromisso">{tipo === "sessao" ? "Só aparecem alunos de consultoria. Para aluno presencial, marque um atendimento." : "Só aparecem alunos presenciais. Para aluno de consultoria, marque uma sessão."}</div>}
        </>
      )}

      <label className={`${rotuloCampo} mt-3`}>{precisaTitulo ? (tipo === "evento" ? "Nome do evento" : "Título") : "Título"}</label>
      <input className={inputCls} value={titulo} maxLength={80} placeholder={tituloAuto || (tipo === "evento" ? "Ex.: Corrida em grupo" : "Ex.: Reunião com o nutricionista")} onChange={(e) => setTitulo(e.target.value)} aria-label="Título" />
      {tipo === "evento" && (
        <div className="flex gap-2 overflow-x-auto no-scrollbar faixa-rola -mx-1 px-1 mt-2" role="group" aria-label="Ideias de evento">
          {IDEIAS_DE_EVENTO.map((i) => (
            <Chip key={i} ativo={titulo === i} onClick={() => setTitulo(i)}>{i}</Chip>
          ))}
        </div>
      )}

      <div className="grid grid-cols-2 gap-2.5 mt-3">
        <div>
          <label className={rotuloCampo}>Dia</label>
          <input type="date" className={inputCls} value={data} onChange={(e) => setData(e.target.value)} aria-label="Dia" />
        </div>
        <div>
          <label className={rotuloCampo}>Hora</label>
          <input type="time" className={inputCls} value={hora} onChange={(e) => setHora(e.target.value)} aria-label="Hora" />
        </div>
      </div>
      <label className={`${rotuloCampo} mt-3`}>Duração</label>
      <div className="flex gap-2 flex-wrap">
        {c.duracoes.map((m) => (
          <Chip key={m} ativo={duracao === m} onClick={() => setDuracao(m)}>{m >= 120 ? `${m / 60} h` : `${m} min`}</Chip>
        ))}
      </div>

      {c.local && (
        <>
          <label className={`${rotuloCampo} mt-3`}>Local</label>
          <input className={inputCls} value={local} maxLength={80} placeholder={tipo === "evento" ? "Ex.: Parque Ibirapuera" : "Opcional"} onChange={(e) => setLocal(e.target.value)} aria-label="Local" />
        </>
      )}

      {tipo === "evento" && avisaTodos && (
        <Campo rotulo="Limite de vagas" dica="Opcional. Com limite, o aluno se inscreve pelo app e entra na lista de espera quando lotar.">
          <input className={inputCls} inputMode="numeric" value={vagas} maxLength={3} placeholder="Sem limite" aria-label="Limite de vagas" data-testid="marcar-vagas" onChange={(e) => setVagas(e.target.value.replace(/\D/g, ""))} />
        </Campo>
      )}

      {c.semanal && <Chave ligado={semanal} onChange={setSemanal} titulo="Repetir toda semana" detalhe="Mesmo dia e hora, sem precisar marcar de novo" testid="marcar-semanal" />}

      <Campo rotulo={tipo === "evento" ? "Descrição" : "Observação"} dica="Opcional.">
        <textarea className={`${inputCls} resize-none`} rows={2} maxLength={300} placeholder={tipo === "evento" ? "O que levar, ponto de encontro, como chegar" : "Algo que o aluno precisa saber"} aria-label="Observação" value={obs} onChange={(e) => setObs(e.target.value)} />
      </Campo>

      {publico !== "ninguem" && (
        <Chave ligado={avisar} onChange={setAvisar} titulo={avisaTodos ? "Avisar todos os alunos" : "Avisar o aluno"} detalhe={avisaTodos ? "Cada aluno recebe o aviso e vê na agenda e no início" : "Ele recebe o aviso e vê na agenda"} testid="marcar-avisar" />
      )}

      <PrimaryButton onClick={salvar} disabled={salvando} data-testid="marcar-salvar">
        {salvando ? <Spinner size={18} color="rgb(var(--cor-on-marca))" /> : `Marcar ${c.rotulo.toLowerCase()}`}
      </PrimaryButton>
    </div>
  );
}

// Marcar algo na agenda: primeiro escolhe o quê (atendimento, aula avulsa, avaliação física, evento...), depois só o que aquele tipo pede.
// "Compromisso" cria do zero, sem tipo definido.
// `inicial`: veio de "Marcar horário" ou "Marcar sessão" com o aluno (e às vezes o tipo) já escolhidos.
function MarcarSheet({ dia, inicial = null, onClose, onSalvo }) {
  const [tipo, setTipo] = useState(() => (CATEGORIAS[inicial?.tipo] ? inicial.tipo : null));
  return (
    <Sheet title={tipo ? "Marcar na agenda" : "O que você quer marcar?"} onClose={onClose}>
      {!tipo ? (
        <div className="grid grid-cols-2 gap-2.5" data-testid="marcar-tipos">
          {ORDEM_CATEGORIAS.map((k) => {
            const c = CATEGORIAS[k];
            const Icone = c.icone;
            return (
              <button key={k} onClick={() => setTipo(k)} data-testid={`marcar-${k}`} className="rounded-cartao border border-linha bg-superficie p-3 text-left min-h-[104px] toque flex flex-col gap-1.5">
                <span className="w-9 h-9 rounded-controle flex items-center justify-center" style={{ background: `${c.cor}26`, color: c.cor }}>
                  <Icone size={18} />
                </span>
                <span className="block font-bold text-corpo leading-tight">{c.rotulo}</span>
                <span className="block text-legenda text-texto-2 leading-snug">{c.detalhe}</span>
              </button>
            );
          })}
        </div>
      ) : (
        <FormMarcar tipo={tipo} dia={dia} alunoInicial={inicial?.alunoId || ""} onTrocar={() => setTipo(null)} onSalvo={onSalvo} />
      )}
    </Sheet>
  );
}

// Um evento: o que, quando, onde e para quem. O personal também pode apagar.
function DetalheEvento({ ev, ehTreinador, onClose, onMudou }) {
  const acoes = useAgendaAcoes();
  const toast = useToast();
  const [ocupado, setOcupado] = useState(false);
  const apagar = async () => {
    setOcupado(true);
    try {
      await acoes("excluir", { id: ev.agendaId });
      toast("Evento apagado.", "ok");
      onMudou();
    } catch (err) {
      toast(err.message || "Não foi possível apagar.");
      setOcupado(false);
    }
  };
  return (
    <Sheet title={ev.titulo} onClose={onClose}>
      <div data-testid="detalhe-evento">
        <div className="text-corpo text-texto-2 -mt-2 mb-3 first-letter:uppercase">{diaCompleto(ev.dia)} · {horaDe(ev.quando)}{ev.duracaoMin ? ` · ${ev.duracaoMin >= 120 ? `${ev.duracaoMin / 60} h` : `${ev.duracaoMin} min`}` : ""}</div>
        {ev.local && <div className="rounded-cartao bg-superficie-2 px-4 py-3 text-corpo"><b>Local:</b> {ev.local}</div>}
        {ev.obs && <div className="rounded-cartao bg-superficie-2 px-4 py-3 text-corpo leading-relaxed mt-2">{ev.obs}</div>}
        <VagasDoEvento ev={ev} ehTreinador={ehTreinador} onMudou={onMudou} />
        {ehTreinador && <div className="text-legenda text-texto-2 mt-3">{ev.paraTodos ? "Para todos os seus alunos." : ev.nome ? `Só para ${ev.nome}.` : "Só na sua agenda."}</div>}
        {ehTreinador && (
          <OutlineButton disabled={ocupado} onClick={apagar}>Apagar evento</OutlineButton>
        )}
      </div>
    </Sheet>
  );
}

// O aluno avisa que não vai a um atendimento (só se o personal usa a regra de falta para ele) ou vê o que já combinou.
function FaltaDoAluno({ ev, regra, tipoAluno, onClose, onMudou }) {
  const acoes = useFaltasAcoes();
  const toast = useToast();
  const [motivo, setMotivo] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [sugestoes, setSugestoes] = useState([]); // até 2 horários (ISO) que o aluno propõe para remarcar
  const [outroDia, setOutroDia] = useState("");
  const [outraHora, setOutraHora] = useState("");
  const futuro = Date.parse(ev.quando) > Date.now();
  // Opções prontas: o mesmo horário nos próximos dias (só os que ainda não passaram).
  const opcoes = [1, 2, 3, 4, 5].map((n) => {
    const d = new Date(ev.quando);
    d.setDate(d.getDate() + n);
    return d.toISOString();
  }).filter((iso) => Date.parse(iso) > Date.now()).slice(0, 4);
  const alternar = (iso) => setSugestoes((l) => (l.includes(iso) ? l.filter((x) => x !== iso) : l.length >= 2 ? [...l.slice(1), iso] : [...l, iso]));
  const adicionarOutro = () => {
    const t = outroDia && outraHora ? new Date(`${outroDia}T${outraHora}:00`) : null;
    if (!t || Number.isNaN(t.getTime()) || t.getTime() <= Date.now()) return toast("Escolha um dia e uma hora que ainda não passaram.");
    alternar(t.toISOString());
    setOutroDia("");
    setOutraHora("");
  };
  const horasAntes = (Date.parse(ev.quando) - Date.now()) / 3600000;
  const aTempo = regra && horasAntes >= regra.avisoHoras;
  const prazo = (() => {
    const d = new Date(`${ev.dia}T12:00:00`);
    d.setDate(d.getDate() + (regra?.reporDias || 0));
    return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
  })();
  const f = ev.falta;
  // Sessão de consultoria: o aluno só avisa e remarca com o personal, sem prazo nem crédito de reposição.
  const sessao = ehSessao(tipoAluno, ev.categoria);
  const faltar = async () => {
    setOcupado(true);
    try {
      const r = await acoes("faltar", { agendaId: ev.agendaId, ocorrencia: ev.quando, motivo: motivo.trim() || undefined, ...(sugestoes.length ? { sugestoes } : {}) });
      toast(sugestoes.length ? "Pedido enviado. Seu personal escolhe um dos horários." : sessao ? "Aviso enviado. Combine a nova data com seu personal." : r?.reposicaoAte ? "Aviso enviado. Combine a reposição com seu personal." : "Aviso enviado ao seu personal.", "ok");
      onMudou();
    } catch (err) {
      toast(err.message || "Não foi possível avisar agora.");
      setOcupado(false);
    }
  };
  return (
    <Sheet title={ev.titulo} onClose={onClose}>
      <div className="text-corpo text-texto-2 -mt-2 mb-3">{diaCompleto(ev.dia)} · {horaDe(ev.quando)}{ev.duracaoMin ? ` · ${ev.duracaoMin} min` : ""}</div>
      {f ? (
        <div className="rounded-cartao bg-superficie-2 px-4 py-3 text-corpo leading-relaxed">
          <b>Você avisou que não vai.</b>{" "}
          {sessao ? "Combine a nova data da sessão com seu personal." : f.estado === "aberta" ? `A aula virou reposição: combine o novo horário com seu personal até ${f.reposicaoAte ? `${f.reposicaoAte.slice(8, 10)}/${f.reposicaoAte.slice(5, 7)}` : "o prazo"}.` : f.estado === "reposta" ? "A reposição já está marcada." : f.estado === "vencida" ? "O prazo da reposição terminou. Fale com seu personal." : "Esta aula é considerada dada."}
        </div>
      ) : (sessao || regra?.ativo) && futuro ? (
        <>
          <div className="rounded-cartao bg-superficie-2 px-4 py-3 text-apoio leading-relaxed text-texto-2">
            {sessao ? "Sem problema: você avisa e combina uma nova data com seu personal. Sessão de consultoria não tem prazo de reposição." : aTempo ? `Avisando agora, a aula vira reposição e você tem até ${prazo} para repor.` : regra.semAviso === "repoe" ? `Você está avisando em cima da hora (o combinado é ${regra.avisoHoras <= 0 ? "antes do horário" : `${regra.avisoHoras} h antes`}), mas seu personal ainda deixa repor até ${prazo}.` : `Você está avisando em cima da hora (o combinado é ${regra.avisoHoras <= 0 ? "antes do horário" : `${regra.avisoHoras} h antes`}). Por isso a aula é considerada dada.`}
          </div>
          <Campo rotulo="Motivo" dica="Opcional.">
            <textarea className={`${inputCls} resize-none`} rows={2} maxLength={200} placeholder="Por que não vai acontecer" aria-label="Motivo" value={motivo} onChange={(e) => setMotivo(e.target.value)} />
          </Campo>
          <Campo rotulo="Sugerir novos horários" dica="Opcional. Escolha até 2 e seu personal aceita um deles.">
            <div className="flex flex-wrap gap-2" role="group" aria-label="Horários sugeridos" data-testid="sugestoes-remarcacao">
              {[...new Set([...opcoes, ...sugestoes])].map((iso) => (
                <Chip key={iso} ativo={sugestoes.includes(iso)} onClick={() => alternar(iso)}>{new Date(iso).toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "2-digit" }).replace(".", "")} · {horaDe(iso)}</Chip>
              ))}
            </div>
            <div className="grid grid-cols-[1fr_1fr_auto] gap-2 mt-2.5">
              <input type="date" className={inputCls} aria-label="Outro dia" value={outroDia} onChange={(e) => setOutroDia(e.target.value)} />
              <input type="time" className={inputCls} aria-label="Outra hora" value={outraHora} onChange={(e) => setOutraHora(e.target.value)} />
              <button type="button" onClick={adicionarOutro} className="min-h-[52px] px-4 rounded-cartao bg-superficie-2 font-bold text-apoio toque">Incluir</button>
            </div>
          </Campo>
          <PrimaryButton onClick={faltar} disabled={ocupado}>{ocupado ? <Spinner size={18} color="rgb(var(--cor-on-marca))" /> : sugestoes.length ? "Pedir para remarcar" : "Não vou poder ir"}</PrimaryButton>
        </>
      ) : (
        <div className="text-apoio text-texto-2">Para remarcar ou cancelar, fale com seu personal.</div>
      )}
    </Sheet>
  );
}

// O personal registra a falta de um atendimento, dá ou tira a reposição e marca o novo horário.
function FaltaDoPersonal({ ev, sessao = false, onClose, onMudou }) {
  const acoes = useFaltasAcoes();
  const toast = useToast();
  const [ocupado, setOcupado] = useState(false);
  const [repondo, setRepondo] = useState(false);
  const f = ev.falta;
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
  const base = { agendaId: ev.agendaId, ocorrencia: ev.quando };
  return (
    <>
      <div className="mt-4 text-legenda font-extrabold tracking-wider uppercase text-texto-2">{sessao ? "Falta e remarcação" : "Falta e reposição"}</div>
      {!f ? (
        <>
          <OutlineButton disabled={ocupado} onClick={() => rodar("registrar", { ...base, tipo: "sem_aviso" }, "Falta registrada.")}>Aluno faltou</OutlineButton>
          <OutlineButton disabled={ocupado} onClick={() => rodar("registrar", { ...base, tipo: "avisada" }, sessao ? "Registrado: o aluno avisou. Marque uma nova sessão." : "Registrado: o aluno avisou. A aula virou reposição.")}>Aluno avisou que não vem</OutlineButton>
        </>
      ) : (
        <>
          <div className="text-apoio text-texto-2 mt-2 leading-relaxed">
            {f.marca === "desmarcou" ? "O aluno desmarcou a tempo." : "Falta sem aviso a tempo."}{" "}
            {sessao ? "Marque uma nova sessão na agenda." : f.estado === "aberta" ? `Pode repor até ${f.reposicaoAte.slice(8, 10)}/${f.reposicaoAte.slice(5, 7)}.` : f.estado === "reposta" ? "Reposição já marcada." : f.estado === "vencida" ? "O prazo da reposição terminou." : "A aula é considerada dada."}
          </div>
          {!sessao && f.estado === "aberta" && <PrimaryButton onClick={() => setRepondo(true)} disabled={ocupado}>Marcar reposição</PrimaryButton>}
          {!sessao && (f.estado === "sem_reposicao" || f.estado === "vencida") && (
            <OutlineButton disabled={ocupado} onClick={() => rodar("ajustar", { id: f.id, reposicao: true }, "Reposição liberada.")}>Liberar reposição</OutlineButton>
          )}
          {!sessao && f.estado === "aberta" && (
            <OutlineButton disabled={ocupado} onClick={() => rodar("ajustar", { id: f.id, reposicao: false }, "A aula passa a ser considerada dada.")}>Cobrar a aula (sem reposição)</OutlineButton>
          )}
          {f.estado !== "reposta" && <OutlineButton disabled={ocupado} onClick={() => rodar("desfazer", { id: f.id }, "Registro apagado.")}>Desfazer o registro</OutlineButton>}
        </>
      )}
      {repondo && <FormReposicao falta={{ id: f.id, alunoNome: ev.nome, ocorrencia: ev.quando, reposicaoAte: f.reposicaoAte }} onClose={() => setRepondo(false)} onFeito={() => { setRepondo(false); onMudou(); }} />}
    </>
  );
}

// Ações de um atendimento marcado (só o personal): atender agora, marcar como feito ou apagar.
function AcoesAtendimento({ ev, onClose, onMudou }) {
  const navigate = useNavigate();
  const acoes = useAgendaAcoes();
  const toast = useToast();
  const { data: alunosLista } = useAlunos();
  const [ocupado, setOcupado] = useState(false);
  const serie = ev.repete === "semanal";
  const categoria = ev.categoria || "atendimento";
  const dono = (alunosLista || []).find((a) => a.id === ev.alunoId);
  const sessao = ehSessao(dono?.tipo, categoria);
  const usaFalta = sessao || !!dono?.regras?.efetivas?.falta?.ativo;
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
      <div className="text-corpo text-texto-2 -mt-2 mb-3">
        {CATEGORIAS[categoria]?.rotulo ? `${CATEGORIAS[categoria].rotulo} · ` : ""}
        {ev.nome ? `${ev.nome} · ` : ""}
        {horaDe(ev.quando)}
        {ev.duracaoMin ? ` · ${ev.duracaoMin} min` : ""}
        {serie ? " · toda semana" : ""}
      </div>
      {categoria === "avaliacao" && ev.alunoId && (
        <PrimaryButton onClick={() => { onClose(); navigate(`/treinador/alunos/${ev.alunoId}?aba=avaliacoes`); }}>
          <IconCheckin size={16} color="rgb(var(--cor-on-marca))" /> Fazer a avaliação agora
        </PrimaryButton>
      )}
      {categoria === "aula_grupo" && (
        <PrimaryButton onClick={() => { onClose(); navigate("/treinador/cardio"); }}>
          <IconPlay size={16} color="rgb(var(--cor-on-marca))" filled /> Abrir a aula ao vivo
        </PrimaryButton>
      )}
      {ev.alunoId && categoria !== "avaliacao" && categoria !== "aula_grupo" && !sessao && (
        <>
          <PrimaryButton onClick={() => { onClose(); navigate(`/treinador/atendimento/${ev.alunoId}`); }}>
            <IconPlay size={16} color="rgb(var(--cor-on-marca))" filled /> Atender agora
          </PrimaryButton>
          <div className="text-apoio text-texto-2 text-center -mt-1">{ACOES_TREINADOR.principal.detalhe}</div>
        </>
      )}
      {!serie && (
        <OutlineButton disabled={ocupado} onClick={() => rodar("atualizar", { id: ev.agendaId, status: "feito" }, "Marcado como feito.")}>
          <IconCheck size={16} /> Marcar como feito
        </OutlineButton>
      )}
      {ev.alunoId && (usaFalta || ev.falta) && <FaltaDoPersonal ev={ev} sessao={sessao} onClose={onClose} onMudou={onMudou} />}
      <OutlineButton disabled={ocupado} onClick={() => rodar("excluir", { id: ev.agendaId }, serie ? "Série apagada." : categoria === "atendimento" && !sessao ? "Atendimento apagado." : sessao ? "Sessão apagada." : "Apagado da agenda.")}>
        {serie ? "Apagar a série inteira" : categoria === "atendimento" && !sessao ? "Apagar atendimento" : sessao ? "Apagar sessão" : "Apagar da agenda"}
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
            <button onClick={() => { onChange(null); setAberto(false); }} className={`w-full min-h-[52px] rounded-cartao px-4 text-left font-bold text-corpo ${!valor ? "bg-marca-fraca text-marca-texto" : "bg-superficie-2"}`}>
              Todos os alunos
            </button>
            {(alunos || []).filter(alunoAtivo).map((a) => (
              <button key={a.id} onClick={() => { onChange(a.id); setAberto(false); }} className={`w-full flex items-center gap-3 min-h-[52px] rounded-cartao px-3.5 text-left ${valor === a.id ? "bg-marca-fraca text-marca-texto" : "bg-superficie-2"}`}>
                <Avatar initials={iniciais(a.nome)} src={a.fotoUrl} size={34} />
                <span className="font-bold text-corpo break-words">{a.nome}</span>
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
  // "Marcar horário" da Ação chega por endereço: ?marcar=1 (ou o tipo) e, se já escolhido, &aluno=.
  const [params, setParams] = useSearchParams();
  const marcarPedido = params.get("marcar");
  const fecharMarcar = () => {
    setMarcando(false);
    if (marcarPedido) setParams({}, { replace: true });
  };
  const [acaoEv, setAcaoEv] = useState(null);
  const ehTreinador = papel === "treinador";
  const { aluno: alunoLogado } = useOutletContext() || {};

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
    return [["treino", "treinos"], ["corrida", "corridas"], ["agendado", "atendimentos"], ["evento", "eventos"], ["avaliacao", "avaliações"]].filter(([t]) => c[t]).map(([t, r]) => `${c[t]} ${c[t] === 1 ? (r.endsWith("ões") ? `${r.slice(0, -3)}ão` : r.slice(0, -1)) : r}`).join(" · ");
  }, [data, mes]);

  // Legenda dos pontinhos: só os tipos que aparecem neste mês.
  const tiposDoMes = useMemo(() => {
    const vistos = new Set();
    for (const e of data?.eventos || []) if (e.dia.slice(0, 7) === mes.slice(0, 7)) vistos.add(e.tipo);
    return Object.keys(TIPOS).filter((t) => vistos.has(t));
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
    if (e.tipo === "evento") return setAcaoEv(e);
    if (e.tipo === "agendado" && e.agendaId && (ehTreinador || alunoLogado?.regras?.falta?.ativo || e.falta || ehSessao(alunoLogado?.tipo, e.categoria))) return setAcaoEv(e);
    if (e.destino) navigate(e.destino);
  };

  return (
    <div className="px-[18px] pt-6 pb-4 page-enter">
      <div className="flex items-center justify-end gap-3">
        <Titulo>Agenda</Titulo>
        {ehTreinador && (
          <>
            {/* A aula ao vivo mora na Agenda (D1): quando está no ar, também aparece no Hoje e acende o + */}
            <BotaoPequeno type="button" onClick={() => navigate("/treinador/cardio")} data-testid="agenda-aula-ao-vivo">Aula ao vivo</BotaoPequeno>
            <PrimaryButton onClick={() => setMarcando(true)} className="!mt-0 !w-auto px-4 !min-h-[44px] !text-apoio">
              <IconPlus size={16} color="rgb(var(--cor-on-marca))" /> Marcar
            </PrimaryButton>
          </>
        )}
      </div>

      {!ehTreinador && (acaoDoTipo("presenca", alunoLogado?.tipo) || alunoLogado?.aulaHoje) && <Cheguei />}

      <div className="flex items-center justify-between mt-4">
        <button onClick={() => irMes(-1)} aria-label="Mês anterior" className="w-11 h-11 rounded-controle bg-superficie-2 flex items-center justify-center toque">
          <IconChevronLeft size={18} />
        </button>
        <button onClick={irHoje} className="min-h-[44px] px-3 font-display font-bold text-secao first-letter:uppercase toque" aria-label="Voltar para hoje">
          {nomeDoMes(mes)}
        </button>
        <button onClick={() => irMes(1)} aria-label="Próximo mês" className="w-11 h-11 rounded-controle bg-superficie-2 flex items-center justify-center toque">
          <IconChevronRight size={18} />
        </button>
      </div>

      <div className="flex gap-2 overflow-x-auto no-scrollbar faixa-rola -mx-[18px] px-[18px] mt-3 pb-1" role="group" aria-label="Filtrar a agenda">
        {ehTreinador && <SeletorAluno valor={alunoFiltro} onChange={setAlunoFiltro} />}
        {FILTROS_AGENDA.map((f) => (
          <Chip key={f.valor} ativo={filtro === f.valor} onClick={() => setFiltro(f.valor)}>{f.rotulo}</Chip>
        ))}
      </div>

      <Card className="!p-2.5 mt-3" aria-busy={loading}>
        <div className="grid grid-cols-7 text-center mb-1" aria-hidden="true">
          {DIAS_ABREV.map((d, i) => (
            <div key={i} className="text-selo font-extrabold text-texto-2 py-1">{d}</div>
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
                className={`relative min-h-[48px] mx-0.5 rounded-controle flex flex-col items-center justify-center toque ${selecionado ? "bg-marca text-sobre-marca" : ehHoje ? "ring-2 ring-marca/70" : ""} ${dentro ? "" : "opacity-35"}`}
              >
                <span className={`font-num text-corpo leading-none ${selecionado ? "" : ehHoje ? "text-marca-texto" : ""}`}>{Number(d.slice(8, 10))}</span>
                <span className="flex gap-[3px] mt-1.5 h-[6px]">
                  {tipos.slice(0, 4).map((t) => (
                    <i key={t} className="block w-[6px] h-[6px] rounded-segmento" style={{ background: selecionado ? "rgb(var(--cor-on-marca))" : TIPOS[t]?.cor }} />
                  ))}
                </span>
              </button>
            );
          })}
        </div>
        {tiposDoMes.length > 0 && (
          <div className="flex flex-wrap gap-x-3.5 gap-y-1 mt-3 px-1" data-testid="legenda-calendario" aria-label="Legenda dos pontinhos do calendário">
            {tiposDoMes.map((t) => (
              <span key={t} className="inline-flex items-center gap-1.5 text-legenda text-texto-2 font-semibold">
                <i className="block w-[6px] h-[6px] rounded-segmento" style={{ background: TIPOS[t].cor }} />{TIPOS[t].rotulo}
              </span>
            ))}
          </div>
        )}
      </Card>
      {resumo && <div className="text-legenda text-texto-2 mt-2 px-1">{resumo} em {nomeDoMes(mes).split(" ")[0]}</div>}

      <div className="flex items-baseline justify-between mt-5 mb-2">
        <div className="font-display font-bold text-secao first-letter:uppercase">{dia === hoje ? "Hoje" : diaCompleto(dia)}</div>
        {dia === hoje && <div className="text-legenda text-texto-2 first-letter:uppercase">{deIso(dia).toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })}</div>}
      </div>

      {error && !data ? (
        <ErrorState message={error} onRetry={reload} />
      ) : loading && !data ? (
        <div className="space-y-2" aria-busy="true">{[0, 1, 2].map((i) => <div key={i} className="h-[64px] rounded-cartao bg-superficie animate-pulse" />)}</div>
      ) : doDia.length ? (
        <ul>
          {doDia.map((e) => {
            const t = aparenciaDe(e);
            const Icone = t.icone;
            return (
              <li key={e.id}>
                <button onClick={() => abrir(e)} className={`w-full flex items-center gap-3 min-h-[64px] border-b border-linha py-2.5 text-left toque ${e.falta && e.falta.estado !== "aberta" ? "opacity-70" : ""}`}>
                  <span className="w-10 h-10 rounded-controle flex items-center justify-center flex-shrink-0" style={{ background: `${t.cor}26`, color: t.cor }}>
                    <Icone size={19} />
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="block font-bold text-corpo break-words">{ehTreinador && e.nome ? `${e.nome} · ` : ""}{e.titulo}</span>
                    <span className="block text-legenda text-texto-2 truncate">{[t.rotulo, e.detalhe, textoVagas(e)].filter(Boolean).join(" · ")}</span>
                  </span>
                  {!t.semHora && <span className="font-num text-apoio text-texto-2 flex-shrink-0">{horaDe(e.quando)}</span>}
                  <IconChevronRight size={15} color="rgb(var(--cor-texto-2))" />
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <EmptyState
          icon={IconCalendar}
          title="Nada neste dia"
          description={ehTreinador ? "Marque um atendimento, uma aula, uma avaliação ou um evento, ou escolha outro dia no calendário." : "Quando seu personal marcar um atendimento, ele aparece aqui."}
          acao={ehTreinador ? <button onClick={() => setMarcando(true)} className="mt-3 min-h-[44px] px-5 rounded-controle bg-marca text-sobre-marca text-apoio font-extrabold">Marcar na agenda</button> : null}
        />
      )}

      {(marcando || (marcarPedido && ehTreinador)) && <MarcarSheet dia={dia} inicial={marcarPedido ? { tipo: marcarPedido, alunoId: params.get("aluno") } : null} onClose={fecharMarcar} onSalvo={() => { fecharMarcar(); refetch(); }} />}
      {acaoEv?.tipo === "evento" && <DetalheEvento ev={(data?.eventos || []).find((x) => x.id === acaoEv.id) || acaoEv} ehTreinador={ehTreinador} onClose={() => setAcaoEv(null)} onMudou={(fecha = true) => { if (fecha) setAcaoEv(null); refetch(true); }} />}
      {acaoEv && acaoEv.tipo !== "evento" && ehTreinador && <AcoesAtendimento ev={acaoEv} onClose={() => setAcaoEv(null)} onMudou={() => { setAcaoEv(null); refetch(); }} />}
      {acaoEv && acaoEv.tipo !== "evento" && !ehTreinador && <FaltaDoAluno ev={acaoEv} regra={alunoLogado?.regras?.falta} tipoAluno={alunoLogado?.tipo} onClose={() => setAcaoEv(null)} onMudou={() => { setAcaoEv(null); refetch(); }} />}
    </div>
  );
}
