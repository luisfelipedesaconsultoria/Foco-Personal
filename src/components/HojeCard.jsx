import React, { useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { useResumo, useTreinoAtribuido, usePagamentos, useProximoDia } from "../hooks/useData";
import { Card, BarraProgresso } from "./ui";
import { suave } from "../lib/tema";
import { formatDateBR, hojeISO } from "../lib/format";
import { IconDumbbell, IconPlay } from "../icons";

// Tempo aproximado do treino: ~40 s por série mais o descanso (60 s quando o treinador não definiu).
function minutosEstimados(exercicios) {
  const seg = exercicios.reduce((t, e) => t + (e.series || []).length * (40 + (Number(e.descanso) || 60)), 0);
  return seg ? Math.max(5, Math.round(seg / 60 / 5) * 5) : null;
}

// Início do aluno: o treino de hoje com um botão grande, uma linha da semana e, só se houver, a cobrança.
// Sequência, nível e conquistas moraram aqui e foram para Evolução (componente Conquistas).
export default function HojeCard() {
  const navigate = useNavigate();
  const { aluno } = useOutletContext() || {};
  const { data: resumo } = useResumo();
  const { data: treino, refetch } = useTreinoAtribuido();
  const proximoDia = useProximoDia();
  const [avancando, setAvancando] = useState(false);
  const { data: pagamentos } = usePagamentos();

  const exercicios = treino?.treinoHoje?.exercicios || [];
  const concluidos = exercicios.filter((e) => e.concluido).length;
  const pct = exercicios.length ? Math.round((concluidos / exercicios.length) * 100) : 0;
  const proximo = exercicios.find((e) => e.atual && !e.concluido) || exercicios.find((e) => !e.concluido);
  const terminou = exercicios.length > 0 && concluidos === exercicios.length;
  const diasPrograma = treino?.programa?.dias || [];
  const diaAtual = treino?.programa?.diaAtual ?? 0;
  const proximoTreino = diasPrograma.length > 1 ? diasPrograma[(diaAtual + 1) % diasPrograma.length] : null;
  const irParaProximo = async () => {
    setAvancando(true);
    try {
      await proximoDia();
      await refetch();
    } finally {
      setAvancando(false);
    }
  };

  const hoje = hojeISO();
  const pendente = (pagamentos || []).filter((p) => p.status === "pendente").sort((a, b) => String(a.data).localeCompare(String(b.data)))[0];
  const atrasada = pendente && String(pendente.data).slice(0, 10) < hoje;

  const meta = aluno?.metaSemanal || 3;
  const s = resumo?.semana;
  const minutos = minutosEstimados(exercicios);
  const faltamDias = Math.max(0, meta - (s?.diasTreinados || 0));

  return (
    <div className="mt-4 space-y-3">
      {/* Destaque principal */}
      <section
        className="relative overflow-hidden rounded-[26px] border border-line p-5 shadow-card"
        style={{ background: `linear-gradient(140deg, ${suave("rgb(var(--c-marca))", 34)}, rgb(var(--c-surface)) 72%)` }}
      >
        <IconDumbbell size={170} className="absolute -right-8 -top-6 opacity-[0.10] text-greenText" />
        <div className="relative flex items-center gap-2">
          <span className="text-[0.75rem] font-extrabold tracking-wider uppercase px-2.5 py-1 rounded-full bg-surface/80 text-ink">Hoje</span>
          {diasPrograma.length > 1 && exercicios.length > 0 && (
            <span className="text-[0.75rem] font-bold px-2.5 py-1 rounded-full bg-surface/80 text-greenText">
              Treino {diaAtual + 1} de {diasPrograma.length}
            </span>
          )}
        </div>

        {!exercicios.length ? (
          <div className="relative mt-4">
            <div className="font-display font-bold text-[1.375rem] leading-tight">Seu treino está a caminho</div>
            <div className="text-[0.875rem] text-muted mt-1.5 leading-relaxed">Seu treinador ainda não montou sua rotina. Assim que ele enviar, ela aparece aqui e você recebe um aviso.</div>
          </div>
        ) : (
          <div className="relative mt-4">
            <div className="font-display font-bold text-[1.5rem] leading-tight">{terminou ? "Treino concluído 🎉" : treino.treinoHoje.title}</div>
            <div className="text-[0.875rem] text-muted mt-1.5">
              {terminou ? "Você fechou todos os exercícios de hoje." : `${exercicios.length} ${exercicios.length === 1 ? "exercício" : "exercícios"}${minutos ? ` · ~${minutos} min` : ""}${proximo ? ` · ${concluidos ? `Próximo: ${proximo.nome}` : `Começa por ${proximo.nome}`}` : ""}`}
            </div>
            <div className="mt-4">
              <BarraProgresso pct={pct} altura={12} rotulo="Progresso do treino de hoje" />
            </div>
            {terminou && proximoTreino ? (
              <>
                <button
                  onClick={irParaProximo}
                  disabled={avancando}
                  className="btn-3d mt-5 w-full min-h-[56px] rounded-2xl bg-green text-onGreen font-extrabold text-[1rem] tracking-wide flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  <IconPlay size={18} color="rgb(var(--c-on-marca))" filled />
                  Próximo treino: {String(proximoTreino.nome).split(" · ")[0]}
                </button>
                <button onClick={() => navigate("/sessao")} className="mt-2 w-full min-h-[44px] text-[0.875rem] font-bold text-muted">
                  Treinar este de novo
                </button>
              </>
            ) : (
              <button
                onClick={() => navigate("/sessao")}
                className="btn-3d mt-5 w-full min-h-[56px] rounded-2xl bg-green text-onGreen font-extrabold text-[1rem] tracking-wide flex items-center justify-center gap-2"
              >
                <IconPlay size={18} color="rgb(var(--c-on-marca))" filled />
                {terminou ? "Treinar de novo" : concluidos ? "Continuar treino" : "Começar treino"}
              </button>
            )}
          </div>
        )}
      </section>

      {s && (
        <div className="text-[0.8125rem] text-muted px-1">
          Esta semana: <span className="font-bold text-ink">{s.diasTreinados} de {meta} treinos</span>
          {faltamDias === 0 ? ". Meta batida." : ""}
        </div>
      )}

      {pendente && (
        <button
          onClick={() => navigate("/aluno/pagamentos")}
          className="w-full text-left rounded-[20px] border-2 p-4 min-h-[44px]"
          style={{ borderColor: atrasada ? "#FF7A45" : "#E8A23D", background: suave(atrasada ? "#FF7A45" : "#E8A23D", 10) }}
        >
          <div className="text-[0.875rem] font-bold" style={{ color: atrasada ? "rgb(var(--c-coral))" : "#C98A1F" }}>
            {atrasada ? "Mensalidade em atraso" : "Mensalidade a vencer"}
          </div>
          <div className="text-[0.8125rem] text-muted mt-0.5">
            {pendente.referencia} · {atrasada ? "venceu" : "vence"} em {formatDateBR(pendente.data)}. Toque para pagar.
          </div>
        </button>
      )}
    </div>
  );
}
