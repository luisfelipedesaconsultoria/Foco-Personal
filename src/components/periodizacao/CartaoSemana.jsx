import React, { useState } from "react";
import { Card, Sheet, OutlineButton } from "../ui";
import { suave } from "../../lib/tema";

const COR = { base: "#5FA8FF", progressao: "#2E9E6A", pico: "#E8742D", leve: "#7C8794" };

// O que o aluno vê da periodização: em que semana do ciclo está e o que fazer nela. Sem teoria; quem quiser saber mais
// abre "Como funciona".
export default function CartaoSemana({ periodizacao }) {
  const [info, setInfo] = useState(false);
  const r = periodizacao?.resumo;
  if (!periodizacao || !r) return null;
  const cor = COR[r.tipo] || COR.progressao;
  return (
    <>
      <button onClick={() => setInfo(true)} className="mt-5 w-full text-left" aria-label={`Semana ${r.semana} de ${r.total}: ${r.nome}. Toque para entender`}>
        <Card className="!p-4" style={{ borderColor: suave(cor, 45) }}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[0.6875rem] font-extrabold tracking-[0.14em] uppercase" style={{ color: cor }}>
              Semana {Math.min(r.semana, r.total)} de {r.total} · {r.rotuloTipo}
            </span>
            <span className="text-[0.75rem] font-bold text-muted">Como funciona</span>
          </div>
          <div className="font-display font-bold text-[1.0625rem] leading-snug mt-1">{r.nome}</div>
          {r.meta && <div className="text-[0.875rem] mt-1">{r.meta}</div>}
          {r.nota && <div className="text-[0.8125rem] text-muted mt-1.5 leading-relaxed">{r.nota}</div>}
          {r.fim && <div className="text-[0.8125rem] mt-2 font-bold" style={{ color: cor }}>Você terminou o ciclo! Seu personal vai montar o próximo.</div>}
          {r.atrasado && !r.fim && <div className="text-[0.8125rem] text-muted mt-2">Seu ciclo está esperando você. Volte quando puder: a semana só avança com treino feito.</div>}
        </Card>
      </button>
      {info && (
        <Sheet title="Como funciona o seu ciclo" onClose={() => setInfo(false)}>
          <div className="text-[0.875rem] leading-relaxed space-y-3">
            <p>
              <b>{periodizacao.nome}.</b> {periodizacao.explicacao}
            </p>
            <p>Cada semana muda o número de séries, as repetições e o esforço. As cargas que o app sugere vêm do que você marcou nos treinos.</p>
            <p>Você pode treinar em qualquer dia e na ordem que der. A semana do ciclo avança quando você cumpre os treinos, não pelo calendário: se faltar, ela espera por você.</p>
            <p>“Repetições na reserva” é quantas você ainda conseguiria fazer no fim da série. Deixar 2 na reserva é parar quando sentir que dava para mais duas.</p>
          </div>
          <OutlineButton onClick={() => setInfo(false)}>Entendi</OutlineButton>
        </Sheet>
      )}
    </>
  );
}
