import React from "react";
import { useNavigate } from "react-router-dom";
import { useAgenda, useResumo, useHRSessions, useTreinoAtribuido } from "../hooks/useData";
import { hojeLocal, horaDe, somarDias } from "../lib/agendaUi";
import { Card, ProgressRing } from "./ui";
import Cheguei from "./Cheguei";
import { IconCheck, IconPlay } from "../icons";

const DIAS = ["S", "T", "Q", "Q", "S", "S", "D"];
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

// O herói do Início do aluno: uma peça na cor da marca com o que importa agora.
//  - presencial com atendimento marcado para hoje: o horário, onde, e o botão "Cheguei" (já avisa o personal);
//  - os demais (consultoria, ou presencial sem horário hoje): o treino do dia, com o caminho para começar.
// Sem nada a mostrar (sem horário e sem treino atribuído), não ocupa lugar.
export function HeroiAluno({ aluno }) {
  const navigate = useNavigate();
  const hoje = hojeLocal();
  const { data: agenda } = useAgenda(hoje, hoje, null, "aluno");
  const { data: treino } = useTreinoAtribuido();
  const presencial = aluno.tipo !== "consultoria";
  const agora = Date.now();
  const proximo = presencial ? (agenda?.eventos || []).filter((e) => e.tipo === "agendado" && Date.parse(e.quando) >= agora - 60 * 60000).sort((a, b) => Date.parse(a.quando) - Date.parse(b.quando))[0] : null;
  const exercicios = treino?.treinoHoje?.exercicios || [];

  if (proximo) {
    const minutos = Math.round((Date.parse(proximo.quando) - agora) / 60000);
    const faltam = minutos > 90 ? `daqui ${Math.round(minutos / 60)} h` : minutos > 5 ? `daqui ${minutos} min` : minutos >= -5 ? "agora" : "em andamento";
    return (
      <div className="rounded-[28px] bg-green text-onGreen p-5 relative overflow-hidden" data-testid="heroi-aluno" data-modo="atendimento">
        <div className="rotulo-atleta opacity-80">Hoje · {horaDe(proximo.quando)} · {faltam}</div>
        <div className="titulo-atleta text-[2.1rem] mt-1.5 break-words">{proximo.titulo || "Seu atendimento"}</div>
        {(proximo.detalhe || proximo.local) && <div className="text-[0.875rem] font-bold opacity-80 mt-1 break-words">{proximo.detalhe || proximo.local}</div>}
        <Cheguei variante="heroi" className="mt-4" />
        <button onClick={() => navigate("/aluno/agenda")} className="mt-2 w-full min-h-[44px] text-[0.8125rem] font-bold opacity-85 toque">Ver agenda ou avisar que não vou</button>
      </div>
    );
  }
  if (treino && exercicios.length) {
    return (
      <div className="rounded-[28px] bg-green text-onGreen p-5 relative overflow-hidden" data-testid="heroi-aluno" data-modo="treino">
        <div className="rotulo-atleta opacity-80">Treino de hoje</div>
        <div className="titulo-atleta text-[2.1rem] mt-1.5 break-words">{treino.treinoHoje.title}</div>
        <div className="text-[0.875rem] font-bold opacity-80 mt-1">{plural(exercicios.length, "exercício", "exercícios")}</div>
        <button onClick={() => navigate("/aluno/treino")} className="btn-3d mt-4 w-full min-h-[54px] rounded-[20px] flex items-center justify-center gap-2 font-extrabold text-[0.875rem] uppercase tracking-[0.04em]" style={{ background: "rgb(var(--c-on-marca))", color: "rgb(var(--c-marca-texto))" }}>
          <IconPlay size={15} color="rgb(var(--c-marca-texto))" filled /> Ver treino
        </button>
      </div>
    );
  }
  return null;
}

// Anéis da semana: treinos feitos contra a meta e minutos de cardio contra a meta. O personal pode desligar (Meu painel).
export function AneisSemana({ aluno }) {
  const { data: resumo } = useResumo();
  const { data: cardio } = useHRSessions();
  const meta = Math.min(7, Math.max(1, aluno.metaSemanal || 3));
  const feitos = Math.min(meta, resumo?.semana?.diasTreinados || 0);
  const minutos = Math.round(cardio?.semana?.minutosAtivos ?? resumo?.semana?.cardioMinutos ?? 0);
  const metaMin = cardio?.semana?.meta || 150;
  const aneis = [
    { id: "treinos", pct: (feitos / meta) * 100, cor: "rgb(var(--c-marca))", centro: <><span className="font-num text-[1.5rem] leading-none">{feitos}</span><span className="text-[0.6875rem] text-muted font-bold">de {meta}</span></>, rotulo: "Treinos" },
    { id: "cardio", pct: (minutos / metaMin) * 100, cor: "rgb(var(--c-azul-texto))", centro: <><span className="font-num text-[1.5rem] leading-none">{minutos}</span><span className="text-[0.6875rem] text-muted font-bold">de {metaMin}</span></>, rotulo: "Min. de cardio" },
  ];
  return (
    <Card data-testid="aneis-semana" className="!py-4">
      <div className="flex justify-around">
        {aneis.map((a) => (
          <div key={a.id} className="flex flex-col items-center" role="img" aria-label={`${a.rotulo}: ${a.id === "treinos" ? `${feitos} de ${meta}` : `${minutos} de ${metaMin}`}`}>
            <ProgressRing pct={a.pct} size={92} stroke={9} color={a.cor}>{a.centro}</ProgressRing>
            <div className="text-[0.75rem] font-bold text-muted mt-2">{a.rotulo}</div>
          </div>
        ))}
      </div>
    </Card>
  );
}

// A semana em sete dias (segunda a domingo): treinou, hoje e os que faltam.
export function SemanaTira({ aluno }) {
  const { data: resumo } = useResumo();
  const meta = Math.min(7, Math.max(1, aluno.metaSemanal || 3));
  const feitosN = Math.min(meta, resumo?.semana?.diasTreinados || 0);
  const treinadas = new Set(resumo?.semana?.datasTreinadas || []);
  const hoje = hojeLocal();
  const dow = (new Date(`${hoje}T12:00:00`).getDay() + 6) % 7; // segunda = 0
  const segunda = somarDias(hoje, -dow);
  const dias = Array.from({ length: 7 }, (_, i) => somarDias(segunda, i));
  const texto = feitosN >= meta ? "Meta da semana batida" : `${feitosN} de ${meta} treinos esta semana`;
  return (
    <Card data-testid="semana-tira">
      <div className="flex items-center justify-between gap-3 mb-3">
        <div className="rotulo-atleta text-muted">Sua semana</div>
        <div className={`text-[0.75rem] font-extrabold px-2.5 py-1 rounded-full ${feitosN >= meta ? "bg-greenDim text-greenText" : "bg-surface2 text-muted"}`}>{texto}</div>
      </div>
      <div className="flex justify-between" role="img" aria-label={texto}>
        {dias.map((d, i) => {
          const feito = treinadas.has(d);
          const ehHoje = d === hoje;
          return (
            <div key={d} className="flex flex-col items-center gap-1.5">
              <span className={`text-[0.6875rem] font-extrabold ${ehHoje ? "text-greenText" : "text-muted"}`}>{DIAS[i]}</span>
              <span className={`w-[34px] h-[34px] rounded-full border-2 flex items-center justify-center text-[0.8125rem] font-extrabold ${feito ? "bg-green border-green text-onGreen" : ehHoje ? "border-green text-greenText" : "border-line text-muted"}`}>
                {feito ? <IconCheck size={15} color="rgb(var(--c-on-marca))" /> : Number(d.slice(8, 10))}
              </span>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
