import React from "react";
import { Chip } from "../ui";
import Interruptor from "../Interruptor";

export const COMPLEMENTOS_VAZIO = { mobilidade: false, alongamento: null, cardio: null, cardioMin: 10 };
const MINUTOS = [5, 10, 15, 20, 30];
const POSICOES = [[null, "Não"], ["antes", "Antes"], ["depois", "Depois"]];

// Resumo em uma linha do que entra em cada treino ("Mobilidade antes · Alongamento depois · Cardio depois (15 min)").
export function resumoComplementos(c) {
  if (!c) return "Só o treino";
  const p = [];
  if (c.mobilidade) p.push("Mobilidade antes");
  if (c.alongamento) p.push(`Alongamento ${c.alongamento}`);
  if (c.cardio) p.push(`Cardio ${c.cardio} (${c.cardioMin} min)`);
  return p.length ? p.join(" · ") : "Só o treino";
}

// Lê, de um programa que já existe, o que foi acrescentado antes (para o personal editar sem recomeçar).
export function complementosDosDias(dias) {
  const linhas = (dias || []).flatMap((d) => d.exercicios || []).filter((l) => l.tipoComplemento);
  if (!linhas.length) return null;
  const achar = (t) => linhas.find((l) => l.tipoComplemento === t);
  const cardio = achar("cardio");
  const along = achar("alongamento");
  return {
    mobilidade: !!achar("mobilidade"),
    alongamento: along ? (along.fase === "pre" ? "antes" : "depois") : null,
    cardio: cardio ? (cardio.fase === "pre" ? "antes" : "depois") : null,
    cardioMin: Math.max(5, Math.round(cardio?.series?.[0]?.reps || 10)),
  };
}

const Linha = ({ titulo, motivo, children }) => (
  <div className="py-3 border-t border-line first:border-t-0">
    <div className="flex items-center gap-3">
      <div className="font-bold text-[0.9375rem] flex-1 min-w-0">{titulo}</div>
      {children?.direita}
    </div>
    {children?.abaixo}
    {motivo && <div className="text-[0.75rem] text-muted mt-1.5 leading-relaxed">{motivo}</div>}
  </div>
);

// Mobilidade antes, alongamento e cardio (antes ou depois) que entram em todos os treinos do programa.
// `sugestao` vem do servidor: valores e o porquê de cada item, a partir do aluno (objetivo, nível, idade,
// cuidados marcados e dor relatada nos treinos). O personal aceita, muda ou tira.
export default function Complementos({ valor, onChange, sugestao, onUsarSugestao, mexido }) {
  const v = valor || COMPLEMENTOS_VAZIO;
  const mudar = (patch) => onChange({ ...v, ...patch });
  const motivos = sugestao?.motivos || {};
  const igual = sugestao && sugestao.mobilidade === v.mobilidade && (sugestao.alongamento || null) === v.alongamento && (sugestao.cardio || null) === v.cardio && (!v.cardio || sugestao.cardioMin === v.cardioMin);
  return (
    <div>
      <div className="text-[0.8125rem] text-muted leading-relaxed">Entram em todos os treinos do programa, com vídeo. Você muda ou tira qualquer um.</div>

      {sugestao && (
        <div className="mt-3 rounded-[14px] px-3.5 py-3 bg-greenDim" role="status">
          <div className="text-[0.6875rem] font-extrabold tracking-wider uppercase text-greenText">Sugestão para este aluno</div>
          <div className="text-[0.8125rem] mt-1 leading-relaxed">{resumoComplementos({ ...sugestao, alongamento: sugestao.alongamento || null })}</div>
          {sugestao.dores?.length > 0 && <div className="text-[0.75rem] mt-1 leading-relaxed">Dor relatada pelo aluno nos treinos: {sugestao.dores.join(", ")}.</div>}
          {!igual && (
            <button type="button" onClick={onUsarSugestao} className="mt-2 min-h-[40px] px-4 rounded-[12px] bg-green text-onGreen text-[0.8125rem] font-extrabold">Usar a sugestão</button>
          )}
          {igual && mexido !== undefined && <div className="text-[0.75rem] mt-1.5 font-bold text-greenText">Você está usando a sugestão.</div>}
        </div>
      )}

      <div className="mt-2">
        <Linha titulo="Mobilidade antes do treino" motivo={v.mobilidade ? motivos.mobilidade : null}>
          {{ direita: <Interruptor ligado={v.mobilidade} onChange={() => mudar({ mobilidade: !v.mobilidade })} rotulo="Mobilidade antes do treino" /> }}
        </Linha>
        <Linha titulo="Alongamento" motivo={v.alongamento ? motivos.alongamento : null}>
          {{ abaixo: (
            <div className="fileira flex-wrap gap-2 mt-2" role="group" aria-label="Alongamento">
              {POSICOES.map(([k, r]) => (
                <Chip key={r} ativo={v.alongamento === k} onClick={() => mudar({ alongamento: k })}>{r}</Chip>
              ))}
            </div>
          ) }}
        </Linha>
        <Linha titulo="Cardio" motivo={v.cardio ? motivos.cardio : null}>
          {{ abaixo: (
            <>
              <div className="fileira flex-wrap gap-2 mt-2" role="group" aria-label="Cardio">
                {POSICOES.map(([k, r]) => (
                  <Chip key={r} ativo={v.cardio === k} onClick={() => mudar({ cardio: k })}>{r}</Chip>
                ))}
              </div>
              {v.cardio && (
                <div className="mt-2.5">
                  <div className="text-[0.6875rem] font-extrabold tracking-wider uppercase text-muted mb-1.5">Duração</div>
                  <div className="fileira flex-wrap gap-2" role="group" aria-label="Minutos de cardio">
                    {MINUTOS.map((m) => (
                      <Chip key={m} ativo={v.cardioMin === m} onClick={() => mudar({ cardioMin: m })} aria-label={`${m} minutos`}>{m} min</Chip>
                    ))}
                  </div>
                  {v.cardio === "antes" && v.cardioMin > 10 && <div className="text-[0.75rem] text-muted mt-1.5 leading-relaxed">Antes do treino o cardio entra com no máximo 10 minutos, só para aquecer.</div>}
                </div>
              )}
            </>
          ) }}
        </Linha>
      </div>
    </div>
  );
}
