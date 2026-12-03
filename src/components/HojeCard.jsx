import React, { useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { useResumo, useTreinoAtribuido, usePagamentos, useProximoDia } from "../hooks/useData";
import { Card, BarraProgresso } from "./ui";
import { calcularXP, nivelDoXP, diasDaSemana } from "../lib/gamificacao";
import { suave } from "../lib/tema";
import { formatDateBR, hojeISO } from "../lib/format";
import { compartilharSemana } from "../lib/cartaoCompartilhar";
import { useToast } from "./Toast";
import { IconFlame, IconCheck, IconDumbbell, IconPlay, IconSend } from "../icons";

// Tempo aproximado do treino: ~40 s por série mais o descanso (60 s quando o treinador não definiu).
function minutosEstimados(exercicios) {
  const seg = exercicios.reduce((t, e) => t + (e.series || []).length * (40 + (Number(e.descanso) || 60)), 0);
  return seg ? Math.max(5, Math.round(seg / 60 / 5) * 5) : null;
}

// Conquistas calculadas dos números do aluno (nada fica guardado: se o dado
// mudar, a conquista acompanha).
function conquistas(r) {
  if (!r) return [];
  const sessoes = r.totalSessoes ?? r.totalSessoes120d ?? 0;
  const lista = [];
  if (sessoes >= 1) lista.push("Primeiro treino");
  if (sessoes >= 10) lista.push("10 treinos");
  if (sessoes >= 30) lista.push("30 treinos");
  if (r.semanasSeguidas >= 2) lista.push("2 semanas seguidas");
  if (r.semanasSeguidas >= 4) lista.push("1 mês seguido");
  if ((r.semana?.diasTreinados || 0) >= 4) lista.push("Semana de ouro");
  return lista;
}

// Início do aluno, no estilo "continue de onde parou": um destaque grande com o
// que fazer agora, a semana em bolinhas, o nível e a cobrança — nessa ordem.
export default function HojeCard() {
  const navigate = useNavigate();
  const { aluno } = useOutletContext() || {};
  const { data: resumo } = useResumo();
  const { data: treino, refetch } = useTreinoAtribuido();
  const proximoDia = useProximoDia();
  const [avancando, setAvancando] = useState(false);
  const toast = useToast();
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
  const dias = diasDaSemana(s?.datasTreinadas || []);
  const nivel = nivelDoXP(calcularXP(resumo));
  const gamificacao = aluno?.gamificacao !== false; // o treinador pode desligar níveis e conquistas
  const minutos = minutosEstimados(exercicios);
  const compartilhar = async () => {
    try {
      const r = await compartilharSemana({ nome: aluno?.nome, marca: aluno?.marca, treinador: aluno?.treinadorNome, semanasSeguidas: resumo?.semanasSeguidas || 0, diasSemana: s?.diasTreinados || 0, meta, totalSessoes: resumo?.totalSessoes ?? resumo?.totalSessoes120d ?? 0 });
      if (r === "baixado") toast("Imagem salva. Poste nas suas redes.", "ok");
    } catch (err) {
      toast("Não foi possível criar a imagem agora.");
    }
  };
  const badges = conquistas(resumo);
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

      {/* Semana */}
      {s && (
        <Card>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-display font-bold text-[1rem]">
              <IconFlame size={18} color="#FF7A45" />
              {resumo.semanasSeguidas > 0 ? `${resumo.semanasSeguidas} ${resumo.semanasSeguidas === 1 ? "semana" : "semanas"} seguidas` : "Comece sua sequência"}
            </div>
            <div className="text-[0.8125rem] font-bold text-muted">
              {s.diasTreinados}/{meta} dias
            </div>
          </div>
          <div className="flex items-center justify-between mt-3.5" aria-label="Dias da semana">
            {dias.map((d, i) => (
              <div key={i} className="flex flex-col items-center gap-1.5">
                <div
                  className={`w-9 h-9 rounded-full flex items-center justify-center text-[0.75rem] font-extrabold border-2 ${
                    d.treinou ? "bg-green border-green text-onGreen" : d.hoje ? "border-green text-greenText" : "border-line text-muted"
                  }`}
                >
                  {d.treinou ? <IconCheck size={15} color="rgb(var(--c-on-marca))" /> : d.rotulo}
                </div>
              </div>
            ))}
          </div>
          <div className="text-[0.8125rem] text-muted mt-3 leading-relaxed">
            {faltamDias === 0 ? "Meta da semana batida. Cada treino extra conta." : `Faltam ${faltamDias} ${faltamDias === 1 ? "dia" : "dias"} para bater a meta desta semana.`}
          </div>
          {(s.diasTreinados > 0 || resumo.semanasSeguidas > 0) && (
            <button onClick={compartilhar} className="mt-3 inline-flex items-center gap-1.5 min-h-[44px] text-[0.8125rem] font-bold text-greenText">
              <IconSend size={14} /> Compartilhar minha semana
            </button>
          )}
        </Card>
      )}

      {/* Nível e conquistas */}
      {resumo && gamificacao && (
        <Card>
          <div className="flex items-center justify-between">
            <div className="font-display font-bold text-[1rem]">
              Nível {nivel.numero} <span className="text-muted font-semibold">· {nivel.nome}</span>
            </div>
            <div className="text-[0.8125rem] font-bold text-greenText">{nivel.xp} XP</div>
          </div>
          <div className="mt-2.5">
            <BarraProgresso pct={nivel.pct} rotulo="Progresso para o próximo nível" />
          </div>
          <div className="text-[0.75rem] text-muted mt-2">Faltam {nivel.faltam} XP para o próximo nível. Cada dia de treino vale 100 XP.</div>
          {badges.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-3" aria-label="Conquistas">
              {badges.map((b) => (
                <span key={b} className="inline-flex items-center gap-1 text-[0.75rem] font-bold px-2.5 py-1 rounded-full bg-greenDim text-greenText">
                  <IconCheck size={11} /> {b}
                </span>
              ))}
            </div>
          )}
        </Card>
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
