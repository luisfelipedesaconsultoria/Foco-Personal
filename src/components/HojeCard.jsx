import React from "react";
import { useNavigate } from "react-router-dom";
import { useResumo, useTreinoAtribuido, usePagamentos } from "../hooks/useData";
import { Card, ProgressRing } from "./ui";
import { formatDateBR, hojeISO } from "../lib/format";
import { IconFlame, IconCheck } from "../icons";

// Conquistas calculadas dos números do aluno (nada fica guardado: se o dado
// mudar, a conquista acompanha).
function conquistas(r) {
  if (!r) return [];
  const lista = [];
  if (r.totalSessoes120d >= 1) lista.push("Primeiro treino");
  if (r.totalSessoes120d >= 10) lista.push("10 treinos");
  if (r.totalSessoes120d >= 30) lista.push("30 treinos");
  if (r.semanasSeguidas >= 2) lista.push("2 semanas seguidas");
  if (r.semanasSeguidas >= 4) lista.push("1 mês seguido");
  if ((r.semana?.diasTreinados || 0) >= 4) lista.push("Semana de ouro (4+ dias)");
  return lista;
}

// Início do aluno: o que fazer agora (treino), como está a semana, conquistas e cobrança.
export default function HojeCard() {
  const navigate = useNavigate();
  const { data: resumo } = useResumo();
  const { data: treino } = useTreinoAtribuido();
  const { data: pagamentos } = usePagamentos();

  const exercicios = treino?.treinoHoje?.exercicios || [];
  const concluidos = exercicios.filter((e) => e.concluido).length;
  const pct = exercicios.length ? Math.round((concluidos / exercicios.length) * 100) : 0;
  const proximo = exercicios.find((e) => e.atual && !e.concluido) || exercicios.find((e) => !e.concluido);
  const terminou = exercicios.length > 0 && concluidos === exercicios.length;

  const hoje = hojeISO();
  const pendente = (pagamentos || []).filter((p) => p.status === "pendente").sort((a, b) => String(a.data).localeCompare(String(b.data)))[0];
  const atrasada = pendente && String(pendente.data).slice(0, 10) < hoje;

  const badges = conquistas(resumo);
  const s = resumo?.semana;

  return (
    <div className="mt-4 space-y-2.5">
      <Card featured>
        <div className="flex items-center gap-4">
          <ProgressRing pct={pct} size={64} stroke={7}>
            <span className="font-num text-[1rem] text-green">{pct}%</span>
          </ProgressRing>
          <div className="flex-1 min-w-0">
            <div className="text-[0.75rem] font-extrabold uppercase text-muted">Hoje</div>
            {!exercicios.length ? (
              <div className="text-[0.8125rem] mt-0.5 leading-snug">Seu treino ainda não foi montado. Fale com seu treinador.</div>
            ) : terminou ? (
              <div className="text-[0.8125rem] font-bold mt-0.5">Treino de hoje concluído! 🎉</div>
            ) : (
              <>
                <div className="font-bold text-[0.875rem] mt-0.5 truncate">{treino.treinoHoje.title}</div>
                <div className="text-[0.75rem] text-muted mt-0.5 truncate">{proximo ? `Próximo: ${proximo.nome}` : `${concluidos} de ${exercicios.length} exercícios`}</div>
              </>
            )}
          </div>
        </div>
        {exercicios.length > 0 && (
          <button
            onClick={() => navigate(proximo && !terminou ? `/aluno/treino/exercicio/${proximo.id}` : "/aluno/treino")}
            className="mt-3.5 w-full min-h-[44px] rounded-2xl bg-green text-[#04140A] font-extrabold text-[0.8125rem]"
          >
            {terminou ? "Ver treino" : concluidos ? "Continuar treino" : "Começar treino"}
          </button>
        )}
      </Card>

      {s && (
        <Card className="!p-3.5">
          <div className="flex items-center gap-2 text-[0.8125rem] font-bold">
            <IconFlame size={16} color="#FF7A45" />
            {resumo.semanasSeguidas > 0 ? `${resumo.semanasSeguidas} ${resumo.semanasSeguidas === 1 ? "semana seguida" : "semanas seguidas"}` : "Comece sua sequência esta semana"}
          </div>
          <div className="text-[0.75rem] text-muted mt-1.5 leading-relaxed">
            Esta semana: {s.diasTreinados} {s.diasTreinados === 1 ? "dia" : "dias"} de treino · {s.series} séries
            {s.cardioSessoes ? ` · ${s.cardioSessoes} cardio` : ""}
          </div>
          {badges.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-2.5" aria-label="Conquistas">
              {badges.map((b) => (
                <span key={b} className="inline-flex items-center gap-1 text-[0.75rem] font-bold px-2.5 py-1 rounded-full" style={{ color: "#31E17A", background: "rgba(49,225,122,0.14)" }}>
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
          className="w-full text-left rounded-2xl border p-3.5 min-h-[44px]"
          style={{ borderColor: atrasada ? "#FF7A45" : "#E8A23D", background: atrasada ? "rgba(255,122,69,0.1)" : "rgba(232,162,61,0.08)" }}
        >
          <div className="text-[0.8125rem] font-bold" style={{ color: atrasada ? "#FF7A45" : "#E8A23D" }}>
            {atrasada ? "Mensalidade em atraso" : "Mensalidade a vencer"}
          </div>
          <div className="text-[0.75rem] text-muted mt-0.5">
            {pendente.referencia} · {atrasada ? "venceu" : "vence"} em {formatDateBR(pendente.data)}. Toque para pagar.
          </div>
        </button>
      )}
    </div>
  );
}
