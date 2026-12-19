import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAgenda, useResumo, useHRSessions, useTreinoAtribuido } from "../hooks/useData";
import { hojeLocal, horaDe } from "../lib/agendaUi";
import { PrimaryButton } from "./ui";
import Cheguei from "./Cheguei";
import { Contornos } from "./Campo";
import { ArcoSegmentado, Blocos } from "./Medidores";
import RotinaSemana from "./RotinaSemana";
import CheckinRapido from "./CheckinRapido";
import { diasDaSemana } from "../lib/checkinDiario";
import { IconDumbbell, IconPin, IconTimer, IconHeartbeat, IconArrowRight } from "../icons";

const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

// O atendimento de hoje (presencial) ou, sem ele, o treino do dia: o que importa agora, usado pela frase do campo e pelo herói.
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

// O Início só mostra a semana e o herói quando agenda, treino e resumo já chegaram: antes disso, um esqueleto com a mesma altura.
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
      <div className="h-[88px] rounded-[18px] bg-surface animate-pulse" />
      <div className="h-[190px] rounded-[28px] bg-surface animate-pulse" />
      <div className="h-[150px] rounded-[18px] bg-surface animate-pulse" />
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
    frase = faltam > 0 ? <>Hoje é dia de <b>{nomeTreino}</b>. Faltam <b>{plural(faltam, "treino", "treinos")}</b> para fechar a semana.</> : <>Hoje é dia de <b>{nomeTreino}</b>. <b>Meta da semana batida.</b></>;
  } else {
    frase = faltam > 0 ? <>Faltam <b>{plural(faltam, "treino", "treinos")}</b> para fechar a semana.</> : <><b>Meta da semana batida.</b> Aproveite o descanso.</>;
  }
  // A meta já está na frase e em "Sua semana": o topo só ganha chips quando há atendimento (onde e quanto tempo).
  const chip = "inline-flex items-center gap-1.5 h-9 px-3 rounded-[12px] text-[0.75rem] font-bold";
  const fundo = { background: "rgb(var(--c-on-marca) / 0.14)" };
  const onde = proximo && (proximo.local || proximo.detalhe);
  return (
    <div className="mt-3" data-testid="frase-do-dia">
      <p className="frase">{frase}</p>
      {(onde || (proximo && proximo.duracaoMin)) && (
        <div className="flex flex-wrap gap-2 mt-4">
          {onde && <span className={chip} style={fundo}><IconPin size={15} /> {onde}</span>}
          {proximo.duracaoMin ? <span className={chip} style={fundo}><IconTimer size={15} /> {proximo.duracaoMin} min</span> : null}
        </div>
      )}
    </div>
  );
}

// O herói do Início do aluno: o que importa agora.
//  - presencial com atendimento marcado para hoje: o horário, onde, e o botão "Cheguei" (já avisa o personal);
//  - os demais (consultoria, ou presencial sem horário hoje): o treino do dia, com o caminho para começar.
// Sem nada a mostrar (sem horário e sem treino atribuído), não ocupa lugar.
export function HeroiAluno({ aluno }) {
  const navigate = useNavigate();
  const { proximo, treino, exercicios, agora } = useAgora(aluno);

  const casca = "relative overflow-hidden rounded-[28px] p-5 border border-green/30";
  const fundo = { background: "color-mix(in srgb, rgb(var(--c-marca)) 12%, rgb(var(--c-surface)))" };
  const pano = (Icone) => (
    <>
      <Contornos seed={7} w={360} h={260} style={{ opacity: 0.14, stroke: "rgb(var(--c-marca))" }} />
      <span aria-hidden="true" className="absolute -right-8 -bottom-10 text-green opacity-[0.16] -rotate-12 pointer-events-none"><Icone size={220} strokeWidth={1.2} /></span>
    </>
  );

  if (proximo) {
    const minutos = Math.round((Date.parse(proximo.quando) - agora) / 60000);
    const faltam = minutos > 90 ? `faltam ${Math.floor(minutos / 60)}h${String(minutos % 60).padStart(2, "0")}` : minutos > 5 ? `faltam ${minutos} min` : minutos >= -5 ? "agora" : "em andamento";
    return (
      <div className={casca} style={fundo} data-testid="heroi-aluno" data-modo="atendimento">
        {pano(IconPin)}
        <div className="relative">
          <div className="rotulo-atleta text-greenText">Hoje · {horaDe(proximo.quando)} · {faltam}</div>
          <div className="titulo-atleta text-[2.5rem] mt-2 break-words">{proximo.titulo || "Seu atendimento"}</div>
          {(proximo.detalhe || proximo.local) && <div className="text-[0.875rem] text-ink/75 mt-1.5 break-words">{proximo.detalhe || proximo.local}</div>}
          <Cheguei variante="heroi" className="mt-5" />
          <button onClick={() => navigate("/aluno/agenda")} className="mt-3 w-full min-h-[44px] text-[0.8125rem] font-extrabold text-greenText toque">Não vou poder ir · avisar ou sugerir outro horário</button>
        </div>
      </div>
    );
  }
  if (treino) {
    return (
      <div className={casca} style={fundo} data-testid="heroi-aluno" data-modo="treino">
        {pano(IconDumbbell)}
        <div className="relative">
          <div className="rotulo-atleta text-greenText">Hoje · treino</div>
          <div className="titulo-atleta text-[2.5rem] mt-2 break-words">{treino.treinoHoje.title}</div>
          <div className="text-[0.875rem] text-ink/75 mt-1.5">{plural(exercicios.length, "exercício", "exercícios")}</div>
          <PrimaryButton seta onClick={() => navigate("/aluno/treino")} className="!mt-5">Ver treino</PrimaryButton>
        </div>
      </div>
    );
  }
  return null;
}

// "Sua semana": treinos feitos contra a meta (arco com um segmento por treino), minutos de cardio (um bloco a cada 10 minutos)
// e a rotina da semana (o check-in diário: energia, sono e humor, feito aqui mesmo ou pelo personal na chegada). O personal pode desligar (Meu painel).
export function AneisSemana({ aluno }) {
  const navigate = useNavigate();
  const { data: cardio } = useHRSessions();
  const { resumo, meta, feitos } = useMetaSemana(aluno);
  const minutos = Math.round(cardio?.semana?.minutosAtivos ?? resumo?.semana?.cardioMinutos ?? 0);
  const metaMin = cardio?.semana?.meta || 150;
  const blocos = Math.min(20, Math.max(1, Math.round(metaMin / 10)));
  const hoje = hojeLocal();
  const [salvo, setSalvo] = useState(null); // check-in diário devolvido pelo servidor depois do check-in rápido
  const [fazendo, setFazendo] = useState(false);
  const checkins = salvo || resumo?.semana?.checkins;
  return (
    <section data-testid="aneis-semana" aria-label="Sua semana">
      <div className="flex items-baseline justify-between mb-3">
        <h2 className="text-[1.0625rem] font-extrabold">Sua semana</h2>
        <button onClick={() => navigate("/aluno/avaliacao")} className="text-[0.8125rem] font-extrabold text-greenText min-h-[44px] -my-3 toque">Detalhes</button>
      </div>
      <div className="flex items-center gap-5">
        <ArcoSegmentado total={meta} feitos={feitos} size={108} rotulo={`Treinos: ${feitos} de ${meta}`}>
          <span className="numeral text-[2.25rem]">{feitos}</span>
          <span className="text-[0.6875rem] text-muted mt-0.5">de {meta}</span>
          <span className="rotulo-atleta text-muted text-[0.6875rem] mt-1">treinos</span>
        </ArcoSegmentado>
        <button onClick={() => navigate("/aluno/cardio")} data-testid="semana-cardio" aria-label={`Cardio: ${minutos} de ${metaMin} minutos. Toque para treinar cardio`} className="flex-1 min-w-0 text-left toque min-h-[44px]">
          <div className="flex items-center gap-1.5 text-[0.75rem] font-bold text-muted"><IconHeartbeat size={15} /> Cardio <span className="text-greenText font-extrabold ml-auto">{aluno?.regras?.cardio?.extra === false ? "Aula ao vivo" : "Treinar"} ›</span></div>
          <div className="mt-1"><span className="numeral text-[1.75rem]">{minutos}</span> <span className="text-[0.75rem] text-muted font-bold">de {metaMin} min</span></div>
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
      {fazendo && <CheckinRapido inicial={(checkins?.dias || []).find((d) => d.data === hoje)} onClose={() => setFazendo(false)} onSalvo={setSalvo} />}
    </section>
  );
}

// A semana em sete dias (segunda a domingo): uma célula por dia, com a marca de quem treinou e o dia de hoje destacado.
export function SemanaTira({ aluno }) {
  const { resumo, meta, feitos } = useMetaSemana(aluno);
  const treinadas = new Set(resumo?.semana?.datasTreinadas || []);
  const hoje = hojeLocal();
  const dias = diasDaSemana(hoje);
  const texto = feitos >= meta ? "Meta da semana batida" : `${feitos} de ${meta} treinos esta semana`;
  return (
    <div data-testid="semana-tira" role="img" aria-label={texto} className="flex gap-1.5">
      {dias.map(({ data: d, rotulo }) => {
        const feito = treinadas.has(d);
        const ehHoje = d === hoje;
        const futuro = d > hoje;
        return (
          <div key={d} data-dia={d} className={`flex-1 h-[70px] rounded-[12px] flex flex-col items-center justify-center gap-1 ${ehHoje ? "bg-green text-onGreen" : "bg-surface"} ${futuro ? "opacity-60" : ""}`}>
            <span className={`text-[0.6875rem] font-extrabold tracking-[0.06em] ${ehHoje ? "opacity-80" : "text-muted"}`}>{rotulo}</span>
            <span className="numeral text-[1.125rem]">{Number(d.slice(8, 10))}</span>
            <span className={`foco-ponto ${feito ? (ehHoje ? "" : "text-green") : "opacity-25"}`} aria-hidden="true" />
          </div>
        );
      })}
    </div>
  );
}

// Aviso do personal com barra lateral e uma ação à direita (sem caixa).
export function AvisoDoPersonal({ titulo, texto, acao, onClick, ...rest }) {
  return (
    <button onClick={onClick} className="w-full text-left flex items-center gap-3 border-l-[3px] border-green pl-4 pr-1 py-1 toque" {...rest}>
      <span className="flex-1 min-w-0">
        <span className="block rotulo-atleta text-muted">Do seu personal</span>
        <span className="block font-bold text-[0.9375rem] mt-1 leading-snug">{titulo}</span>
        {texto && <span className="block text-[0.75rem] text-muted truncate mt-0.5">{texto}</span>}
      </span>
      <span className="inline-flex items-center gap-1 text-[0.8125rem] font-extrabold text-greenText flex-shrink-0">{acao} <IconArrowRight size={16} /></span>
    </button>
  );
}
