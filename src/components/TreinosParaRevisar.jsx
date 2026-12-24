import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useRevisoes } from "../hooks/useData";
import { useToast } from "./Toast";
import { ritmoTexto } from "../lib/zonasCorrida";
import { IconCheck, IconChevronRight, IconDumbbell, IconHeartbeat } from "../icons";

const SINAL = { dor: ["Dor", "rgb(var(--cor-vermelho-texto))"], esforco: ["Esforço alto", "rgb(var(--cor-atencao-texto))"], parcial: ["Parou antes", "rgb(var(--cor-atencao-texto))"] };
const VISIVEIS = 2;

// "há 5 h", "ontem", "há 3 dias".
function haQuanto(iso) {
  const h = Math.round((Date.now() - Date.parse(iso)) / 3600000);
  if (!Number.isFinite(h) || h < 1) return "agora";
  if (h < 24) return `há ${h} h`;
  const d = Math.round(h / 24);
  return d === 1 ? "ontem" : `há ${d} dias`;
}

function resumoDe(i) {
  const r = i.resumo || {};
  if (i.tipo === "corrida") return [`${String(r.km).replace(".", ",")} km`, r.minutos ? `${r.minutos} min` : null, r.ritmoSegKm ? `${ritmoTexto(r.ritmoSegKm)}/km` : null, r.esforco ? `esforço ${r.esforco}` : null].filter(Boolean).join(" · ");
  return [r.series != null ? `${r.series}/${r.previstas} séries` : null, r.minutos ? `${r.minutos} min` : null, r.esforco ? `esforço ${r.esforco}` : null].filter(Boolean).join(" · ");
}

// "Para revisar": o aluno treinou (musculação ou corrida) e o personal vê aqui, com um toque: abrir a sessão ou só marcar que viu.
// Passada a janela da regra (padrão 7 dias), a sessão sai da fila sozinha. O que o aluno relatou como dor sobe para o topo.
export default function TreinosParaRevisar() {
  const navigate = useNavigate();
  const toast = useToast();
  const { data, revisar } = useRevisoes();
  const [todos, setTodos] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  if (!data || !data.ativa || !data.itens.length) return null;
  const lista = todos ? data.itens : data.itens.slice(0, VISIVEIS);

  const agir = async (corpo, depois) => {
    if (ocupado) return;
    setOcupado(true);
    try {
      await revisar(corpo);
      if (depois) depois();
    } catch (err) {
      toast(err.message || "Não foi possível marcar agora.");
    } finally {
      setOcupado(false);
    }
  };
  const abrir = (i) => agir({ itens: [{ tipo: i.tipo, id: i.id }], como: "aberto" }, () => navigate(`/treinador/alunos/${i.alunoId}?aba=${i.tipo === "corrida" ? "cardio" : "treino"}${i.tipo === "corrida" ? "" : `&sessao=${i.id}`}`));

  return (
    <section aria-label="Treinos para revisar" data-testid="para-revisar">
      <div className="f-secao">
        <h2>Para revisar · {data.total}</h2>
        {data.itens.length > 1 && (
          <button type="button" onClick={() => agir({ todos: true }, () => toast("Tudo marcado como revisado.", "ok"))} disabled={ocupado} data-testid="revisei-todos" className="min-h-[44px] -my-3 toque">Revisei todos</button>
        )}
      </div>
      <ul className="rounded-cartao bg-superficie overflow-hidden mt-2 divide-y divide-linha">
        {lista.map((i) => (
          <li key={`${i.tipo}-${i.id}`} className="flex items-stretch" data-testid={`revisar-${i.id}`}>
            <button type="button" onClick={() => abrir(i)} disabled={ocupado} className="flex-1 min-w-0 flex items-center gap-3 pl-3.5 py-2.5 min-h-[56px] text-left toque" aria-label={`Abrir ${i.tipo === "corrida" ? "a corrida" : "o treino"} de ${i.nome}`}>
              <span className="w-9 h-9 rounded-controle bg-marca-fraca text-marca-texto flex items-center justify-center flex-shrink-0" aria-hidden="true">
                {i.tipo === "corrida" ? <IconHeartbeat size={18} duo /> : <IconDumbbell size={18} duo />}
              </span>
              <span className="flex-1 min-w-0">
                <span className="block text-corpo leading-snug break-words"><b>{i.nome}</b> · {i.titulo} <span className="text-texto-2">· {haQuanto(i.quando)}</span></span>
                <span className="block text-legenda text-texto-2 leading-snug">{resumoDe(i)}</span>
                {i.sinais.length > 0 && (
                  <span className="flex flex-wrap gap-x-2.5 mt-0.5">
                    {i.sinais.map((s) => <span key={s} className="text-legenda font-extrabold" style={{ color: SINAL[s][1] }}>{SINAL[s][0]}</span>)}
                  </span>
                )}
              </span>
              <IconChevronRight size={14} color="rgb(var(--cor-texto-2))" />
            </button>
            <button type="button" onClick={() => agir({ itens: [{ tipo: i.tipo, id: i.id }] })} disabled={ocupado} aria-label={`Marcar como revisado: ${i.nome}`} data-testid={`revisei-${i.id}`} className="w-[56px] flex-shrink-0 flex items-center justify-center text-marca-texto toque border-l border-linha">
              <IconCheck size={20} />
            </button>
          </li>
        ))}
      </ul>
      {data.itens.length > VISIVEIS && (
        <button type="button" onClick={() => setTodos((v) => !v)} aria-expanded={todos} className="w-full min-h-[44px] text-apoio font-extrabold toque">{todos ? "Mostrar menos" : `Ver mais ${data.itens.length - VISIVEIS}`}</button>
      )}
    </section>
  );
}
