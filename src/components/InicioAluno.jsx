import React, { useState } from "react";
import { BotaoPequeno } from "./ui";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAgenda, useResumo, useHRSessions, useTreinoAtribuido } from "../hooks/useData";
import { hojeLocal, horaDe, aparenciaDe, diaCompleto } from "../lib/agendaUi";
import { ArcoSegmentado, Blocos } from "./Medidores";
import RotinaSemana from "./RotinaSemana";
import CheckinRapido from "./CheckinRapido";
import { diasDaSemana } from "../lib/checkinDiario";
import { IconDumbbell, IconPin, IconTimer, IconHeartbeat, IconArrowRight, IconCheck, IconChevronRight } from "../icons";
import { plural, verboFaltar } from "../lib/format";


// O atendimento de hoje (presencial) ou, sem ele, o treino do dia: o que importa agora, usado pela frase do campo.
function useAgora(aluno) {
  const hoje = hojeLocal();
  const { data: agenda } = useAgenda(hoje, hoje, null, "aluno");
  const { data: treino } = useTreinoAtribuido();
  const presencial = aluno.tipo !== "consultoria";
  const agora = Date.now();
  const proximo = presencial ? (agenda?.eventos || []).filter((e) => e.tipo === "agendado" && Date.parse(e.quando) >= agora - 60 * 60000).sort((a, b) => Date.parse(a.quando) - Date.parse(b.quando))[0] : null;
  const exercicios = treino?.treinoHoje?.exercicios || [];
  return { proximo, treino: treino && exercicios.length ? treino : null, exercicios, agora };
}

// Quantos treinos já foram feitos na semana e qual é a meta.
function useMetaSemana(aluno) {
  const { data: resumo } = useResumo();
  const meta = Math.min(7, Math.max(1, aluno.metaSemanal || 3));
  const feitos = Math.min(meta, resumo?.semana?.diasTreinados || 0);
  return { resumo, meta, feitos };
}

// O Início só mostra a semana quando agenda, treino e resumo já chegaram: antes disso, um esqueleto com a mesma altura.
// Assim o que está acima da dobra não pula nem aparece em pedaços. As três leituras são as mesmas das telas abaixo (uma só requisição).
export function useInicioPronto() {
  const hoje = hojeLocal();
  const agenda = useAgenda(hoje, hoje, null, "aluno");
  const treino = useTreinoAtribuido();
  const resumo = useResumo();
  return !(agenda.loading || treino.loading || resumo.loading);
}

export function EsqueletoInicio() {
  return (
    <div className="space-y-6" role="status" aria-label="Carregando o seu dia" data-testid="esqueleto-inicio">
      <div className="h-[64px] rounded-cartao bg-superficie animate-pulse" />
      <div className="h-[150px] rounded-cartao bg-superficie animate-pulse" />
    </div>
  );
}

// Frase do dia (vai para o campo do topo): uma frase humana com o dado importante em destaque.
export function FraseDoDia({ aluno }) {
  const { proximo, treino } = useAgora(aluno);
  const { meta, feitos } = useMetaSemana(aluno);
  const faltam = Math.max(0, meta - feitos);
  const personal = String(aluno.treinadorNome || "").trim().split(/\s+/)[0];
  const nomeTreino = treino ? String(treino.treinoHoje.title || "").replace(/^[A-Za-z]\s*[·\-–]\s*/, "").toLowerCase() : "";
  let frase;
  if (proximo) {
    frase = <>Seu atendimento{personal ? ` com ${personal}` : ""} é <b>hoje às {horaDe(proximo.quando)}</b>.</>;
  } else if (treino) {
    frase = faltam > 0 ? <>Hoje é dia de <b>{nomeTreino}</b>. {verboFaltar(faltam)} <b>{plural(faltam, "treino", "treinos")}</b> para fechar a semana.</> : <>Hoje é dia de <b>{nomeTreino}</b>. <b>Meta da semana batida.</b></>;
  } else {
    frase = faltam > 0 ? <>{verboFaltar(faltam)} <b>{plural(faltam, "treino", "treinos")}</b> para fechar a semana.</> : <><b>Meta da semana batida.</b> Aproveite o descanso.</>;
  }
  // A meta já está na frase e em "Sua semana": o topo só ganha chips quando há atendimento (onde e quanto tempo).
  const onde = proximo && (proximo.local || proximo.detalhe);
  return (
    <div className="mt-2" data-testid="frase-do-dia">
      <p className="frase frase-compacta">{frase}</p>
      {(onde || (proximo && proximo.duracaoMin)) && (
        <div className="f-vidro mt-3">
          {onde && <span><IconPin size={15} />{onde}</span>}
          {proximo.duracaoMin ? <span><IconTimer size={15} />{proximo.duracaoMin} min</span> : null}
        </div>
      )}
    </div>
  );
}

// "Sua semana": treinos feitos contra a meta (arco com um segmento por treino), minutos de cardio (um bloco a cada 10 minutos)
// e a rotina da semana (o check-in diário: energia, sono e humor, feito aqui mesmo ou pelo personal na chegada). O personal pode desligar (Meu painel).
export function AneisSemana({ aluno, emEvolucao = false }) {
  const navigate = useNavigate();
  const { data: cardio } = useHRSessions();
  const { resumo, meta, feitos } = useMetaSemana(aluno);
  const minutos = Math.round(cardio?.semana?.minutosAtivos ?? resumo?.semana?.cardioMinutos ?? 0);
  const metaMin = cardio?.semana?.meta || 150;
  const blocos = Math.min(20, Math.max(1, Math.round(metaMin / 10)));
  const hoje = hojeLocal();
  const [salvo, setSalvo] = useState(null); // check-in diário devolvido pelo servidor depois do check-in rápido
  // O + do aluno ("Como você está hoje") chega aqui com ?checkin=1 e abre a folha direto.
  const [params, setParams] = useSearchParams();
  const [fazendo, setFazendo] = useState(params.get("checkin") === "1");
  const fecharCheckin = () => {
    setFazendo(false);
    if (params.get("checkin")) setParams({}, { replace: true });
  };
  const checkins = salvo || resumo?.semana?.checkins;
  return (
    <section data-testid="aneis-semana" aria-label="Sua semana">
      <div className="flex items-baseline justify-between mb-3">
        <h2 className="text-secao font-extrabold">Sua semana</h2>
        {!emEvolucao && <BotaoPequeno onClick={() => navigate("/aluno/avaliacao")} className="toque">Detalhes</BotaoPequeno>}
      </div>
      <div className="flex items-center gap-5">
        <ArcoSegmentado total={meta} feitos={feitos} size={108} rotulo={`Treinos: ${feitos} de ${meta}`}>
          <span className="numeral text-display">{feitos}</span>
          <span className="text-selo text-texto-2 mt-0.5">de {meta}</span>
          <span className="rotulo-atleta text-texto-2 text-selo mt-1">treinos</span>
        </ArcoSegmentado>
        <button onClick={() => navigate("/aluno/cardio")} data-testid="semana-cardio" aria-label={`Cardio: ${minutos} de ${metaMin} minutos. Toque para treinar cardio`} className="flex-1 min-w-0 text-left toque min-h-[44px]">
          <div className="flex items-center gap-1.5 text-legenda font-bold text-texto-2"><IconHeartbeat size={15} /> Cardio <span className="text-marca-texto font-extrabold ml-auto">{aluno?.regras?.cardio?.extra === false ? "Aula ao vivo" : "Treinar"} ›</span></div>
          <div className="mt-1"><span className="numeral text-numero-grande">{minutos}</span> <span className="text-legenda text-texto-2 font-bold">de {metaMin} min</span></div>
          <Blocos total={blocos} feitos={Math.min(blocos, Math.floor(minutos / 10))} className="mt-2" rotulo={`Cardio: ${minutos} de ${metaMin} minutos`} />
        </button>
      </div>
      <RotinaSemana
        dias={diasDaSemana(hoje)}
        registros={checkins?.dias}
        medias={checkins?.semana}
        leituras={(checkins?.leituras || []).slice(0, 2)}
        vazio="Sem check-in esta semana. Toque em Check-in de hoje: energia, sono e humor em 15 segundos, e seu personal acompanha."
        onFazer={() => setFazendo(true)}
        feitoHoje={!!checkins?.hoje}
      />
      {fazendo && <CheckinRapido inicial={(checkins?.dias || []).find((d) => d.data === hoje)} onClose={fecharCheckin} onSalvo={setSalvo} />}
    </section>
  );
}

// "Sua semana" no Início em uma linha (treinos e cardio), que abre a Evolução, onde moram os anéis, a rotina e o check-in.
export function ResumoSemana({ aluno }) {
  const navigate = useNavigate();
  const { data: cardio } = useHRSessions();
  const { resumo, meta, feitos } = useMetaSemana(aluno);
  const minutos = Math.round(cardio?.semana?.minutosAtivos ?? resumo?.semana?.cardioMinutos ?? 0);
  const metaMin = cardio?.semana?.meta || 150;
  return (
    <button onClick={() => navigate("/aluno/avaliacao")} data-testid="resumo-semana" className="w-full flex items-center gap-3 min-h-[52px] text-left toque">
      <span className="flex-1 min-w-0 text-apoio"><b className="font-extrabold">Sua semana</b> <span className="text-texto-2">· {feitos} de {meta} treinos · {minutos} de {metaMin} min de cardio</span></span>
      <IconChevronRight size={15} color="rgb(var(--cor-texto-2))" />
    </button>
  );
}

// A semana em sete dias (segunda a domingo): uma célula por dia, com a marca de quem treinou e o dia de hoje destacado.
// Fica fixa no topo enquanto a tela rola. Hoje já vem aberto: o card mostra o que está programado (atendimento, treino, corrida,
// cardio) e é o caminho para o treino do dia. Um toque em outro dia troca o card; outro toque no mesmo dia fecha.
export function SemanaTira({ aluno }) {
  const navigate = useNavigate();
  const { resumo, meta, feitos } = useMetaSemana(aluno);
  const { data: treino } = useTreinoAtribuido();
  const treinadas = new Set(resumo?.semana?.datasTreinadas || []);
  const hoje = hojeLocal();
  const dias = diasDaSemana(hoje);
  const { data: agenda } = useAgenda(dias[0].data, dias[6].data, null, "aluno");
  const [aberto, setAberto] = useState(hoje);
  // Um evento só aparece uma vez no dia (a mesma marcação pode vir em mais de uma leitura da agenda).
  const eventos = (agenda?.eventos || []).filter((e, i, todos) => e.dia === aberto && todos.findIndex((x) => x.id === e.id) === i);
  const comTreinoDeHoje = aberto === hoje && treino?.treinoHoje?.exercicios?.length;
  const texto = feitos >= meta ? "Meta da semana batida" : `${feitos} de ${meta} treinos esta semana`;
  const linha = "w-full flex items-center gap-3 min-h-[52px] py-2 text-left toque";
  return (
    <>
      <div data-testid="semana-tira" className="sticky top-0 z-20 -mx-[18px] px-[18px] py-2 -my-2 bg-fundo">
      <div role="group" aria-label={`Sua semana. ${texto}`} className="flex gap-1.5">
        {dias.map(({ data: d, rotulo }) => {
          const feito = treinadas.has(d);
          const ehHoje = d === hoje;
          const futuro = d > hoje;
          const tem = (agenda?.eventos || []).some((e) => e.dia === d && e.tipo !== "pagamento");
          const nome = diaCompleto(d);
          return (
            <button key={d} type="button" data-dia={d} aria-pressed={aberto === d} aria-label={`${nome}${feito ? ", treino feito" : ""}${tem ? ", tem programação" : ""}`} onClick={() => setAberto(aberto === d ? null : d)} className={`toque flex-1 h-[64px] rounded-controle flex flex-col items-center justify-center gap-0.5 ${ehHoje ? "bg-marca text-sobre-marca" : "bg-superficie"} ${futuro && aberto !== d ? "opacity-70" : ""} ${aberto === d ? "ring-2 ring-marca ring-offset-1 ring-offset-fundo" : ""}`}>
              <span className={`text-selo font-extrabold tracking-[0.06em] ${ehHoje ? "opacity-80" : "text-texto-2"}`}>{rotulo}</span>
              <span className="numeral text-secao">{Number(d.slice(8, 10))}</span>
              <span className={`foco-ponto ${feito ? (ehHoje ? "" : "text-marca") : tem ? "opacity-60" : "opacity-20"}`} aria-hidden="true" />
            </button>
          );
        })}
      </div>
      </div>
      {aberto && (
        <section className="-mt-2 rounded-cartao bg-superficie px-3.5 py-1.5 page-enter" aria-label={`Programação de ${diaCompleto(aberto)}`} data-testid="semana-dia">
          <div className="pt-2 text-legenda font-extrabold uppercase tracking-wider text-texto-2">{aberto === hoje ? "Hoje" : diaCompleto(aberto)}</div>
          <ul className="divide-y divide-linha">
            {comTreinoDeHoje ? (
              <li>
                <button type="button" onClick={() => navigate("/aluno/treino")} className={linha}>
                  <IconDumbbell size={19} color="rgb(var(--cor-marca-texto))" />
                  <span className="flex-1 min-w-0"><b className="block text-corpo break-words">{treino.treinoHoje.title}</b><span className="block text-legenda text-texto-2">Treino de hoje · {plural(treino.treinoHoje.exercicios.length, "exercício", "exercícios")}</span></span>
                  <IconChevronRight size={15} color="rgb(var(--cor-texto-2))" />
                </button>
              </li>
            ) : null}
            {eventos.map((e) => {
              const t = aparenciaDe(e);
              const Icone = t.icone;
              return (
                <li key={e.id}>
                  <button type="button" onClick={() => e.destino && navigate(e.destino)} className={linha}>
                    <span style={{ color: t.cor }} className="flex-shrink-0"><Icone size={19} /></span>
                    <span className="flex-1 min-w-0"><b className="block text-corpo break-words">{e.titulo}</b><span className="block text-legenda text-texto-2 truncate">{[t.rotulo, !t.semHora && e.quando ? horaDe(e.quando) : null, e.detalhe].filter(Boolean).join(" · ")}</span></span>
                    {e.feita || e.tipo === "treino" || e.tipo === "cardio" ? <IconCheck size={16} color="rgb(var(--cor-marca-texto))" /> : <IconChevronRight size={15} color="rgb(var(--cor-texto-2))" />}
                  </button>
                </li>
              );
            })}
            {!comTreinoDeHoje && !eventos.length ? (
              <li className="py-3 text-apoio text-texto-2 leading-relaxed">{treinadas.has(aberto) ? "Treino feito neste dia." : aberto < hoje ? "Nada registrado neste dia." : "Nada programado para este dia. Descanso também faz parte do plano."}</li>
            ) : null}
          </ul>
        </section>
      )}
    </>
  );
}

// Aviso do personal com barra lateral e uma ação à direita (sem caixa).
export function AvisoDoPersonal({ titulo, texto, acao, onClick, ...rest }) {
  return (
    <button onClick={onClick} className="w-full text-left flex items-center gap-3 border-l-[3px] border-marca pl-4 pr-1 py-1 toque" {...rest}>
      <span className="flex-1 min-w-0">
        <span className="block rotulo-atleta text-texto-2">Do seu personal</span>
        <span className="block font-bold text-corpo mt-1 leading-snug">{titulo}</span>
        {texto && <span className="block text-legenda text-texto-2 truncate mt-0.5">{texto}</span>}
      </span>
      <span className="inline-flex items-center gap-1 text-apoio font-extrabold text-marca-texto flex-shrink-0">{acao} <IconArrowRight size={16} /></span>
    </button>
  );
}
