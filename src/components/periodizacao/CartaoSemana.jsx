import React, { useState } from "react";
import { Card, Sheet, OutlineButton, TextoDestacado } from "../ui";
import { suave } from "../../lib/tema";
import { IconMegaphone, IconCheck } from "../../icons";

const COR = { base: "rgb(var(--cor-azul-texto))", progressao: "rgb(var(--cor-sucesso-texto))", pico: "rgb(var(--cor-laranja-texto))", leve: "rgb(var(--cor-texto-2))" };

// Orientação que o personal fixou para o aluno: fica à vista, não escondida no "Como funciona".
function Fixada({ texto }) {
  if (!texto) return null;
  return (
    <div className="mt-3 rounded-cartao bg-superficie-2 px-3.5 py-3" role="note" aria-label="Orientação do seu personal">
      <div className="flex items-center gap-1.5 text-selo font-extrabold tracking-wider uppercase text-marca-texto">
        <IconMegaphone size={14} /> Orientação do seu personal
      </div>
      <div className="text-corpo leading-relaxed mt-1 whitespace-pre-line">{texto}</div>
    </div>
  );
}

// O ciclo inteiro em linha: o que já passou, onde o aluno está e o que vem pela frente.
function Linha({ ciclo }) {
  return (
    <ol className="mt-2 space-y-1.5" aria-label="Semanas do seu ciclo">
      {ciclo.map((s) => {
        const cor = COR[s.tipo] || COR.progressao;
        const atual = s.estado === "atual";
        return (
          <li key={s.n} aria-current={atual ? "step" : undefined} className="flex items-start gap-3 rounded-cartao px-3 py-2.5" style={{ background: atual ? suave(cor, 16) : "transparent", border: `1.5px solid ${atual ? suave(cor, 60) : "transparent"}` }}>
            <span className="w-6 h-6 rounded-controle flex items-center justify-center flex-shrink-0 text-selo font-extrabold mt-0.5" style={{ background: s.estado === "feita" ? cor : atual ? cor : "rgb(var(--cor-superficie-2))", color: s.estado === "proxima" ? "rgb(var(--cor-texto-2))" : "#fff" }}>
              {s.estado === "feita" ? <IconCheck size={13} /> : s.n}
            </span>
            <span className="min-w-0 flex-1">
              <span className={`block text-corpo leading-snug ${atual ? "font-bold" : s.estado === "feita" ? "text-texto-2" : ""}`}>
                {s.nome}
                {atual && <span className="ml-2 text-selo font-extrabold uppercase tracking-wider" style={{ color: cor }}>Você está aqui</span>}
              </span>
              {s.meta && <span className="block text-legenda text-texto-2 mt-0.5">{s.meta}</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

// O que o aluno vê da periodização: o ciclo, onde ele está, por que o personal prescreveu assim e a orientação fixada.
// Sem teoria pesada; quem quiser ver o ciclo inteiro abre o cartão.
export default function CartaoSemana({ periodizacao, compacto = false, descricao = "" }) {
  const [info, setInfo] = useState(false);
  const bruto = periodizacao?.resumo;
  // Sem semana e total válidos não há o que mostrar (nada de "Semana NaN de 8"): o cartão some.
  const total = Math.floor(Number(bruto?.total));
  const semana = Math.floor(Number(bruto?.semana));
  if (!periodizacao || !bruto || !(total >= 1) || !Number.isFinite(semana)) return null;
  const r = { ...bruto, total, semana: Math.min(Math.max(1, semana), total) };
  const cor = COR[r.tipo] || COR.progressao;
  const porque = periodizacao.porque || periodizacao.explicacao;
  const ciclo = periodizacao.ciclo?.length ? periodizacao.ciclo : Array.from({ length: r.total }, (_, i) => ({ n: i + 1, estado: i + 1 < r.semana ? "feita" : i + 1 === r.semana ? "atual" : "futura" }));
  const rotuloSemana = `Semana ${r.semana} de ${r.total}: ${r.nome}. Toque para entender`;
  const aviso = (
    <>
      {r.fim && <div className="text-apoio mt-2 font-bold" style={{ color: cor }}>Você terminou o ciclo! Seu personal vai montar o próximo.</div>}
      {r.aguardando && !r.fim && r.aguardandoTexto && <div className="text-apoio font-bold mt-2" role="status" data-testid="semana-aguardando" style={{ color: "rgb(var(--cor-atencao-texto))" }}>{r.aguardandoTexto}</div>}
      {r.atrasado && !r.fim && !r.aguardando && <TextoDestacado compacto className="mt-2" texto={"Seu ciclo está esperando você. Volte quando puder: a semana só avança com treino feito."} />}
    </>
  );
  return (
    <>
      {compacto ? (
        <button onClick={() => setInfo(true)} className="block w-full text-left px-4 py-3 toque" aria-label={rotuloSemana}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-selo font-extrabold tracking-[0.14em] uppercase" style={{ color: cor }}>
              Semana {Math.min(r.semana, r.total)} de {r.total} · {r.rotuloTipo}
            </span>
            <span className="text-legenda font-bold text-texto-2">Ver o ciclo</span>
          </div>
          <div className="flex gap-1 mt-2" aria-hidden="true">
            {ciclo.map((c) => (
              <span key={c.n} className="h-1.5 flex-1 rounded-full" style={{ background: c.estado === "futura" ? "rgb(var(--cor-superficie-2))" : cor, opacity: c.estado === "feita" ? 0.55 : 1 }} />
            ))}
          </div>
          <div className="text-corpo leading-snug mt-2">
            <b className="font-display">{r.nome}</b>
            {r.meta ? <span className="text-texto-2"> · {r.meta}</span> : null}
          </div>
          {aviso}
          {periodizacao.orientacao && (
            <div className="mt-2 rounded-controle bg-superficie-2 px-3 py-2 text-apoio leading-snug" role="note" aria-label="Orientação do seu personal">
              <b className="block text-marca-texto text-selo uppercase tracking-wider">Orientação do seu personal</b>
              <span className="block">{periodizacao.orientacao}</span>
            </div>
          )}
        </button>
      ) : (
      <button onClick={() => setInfo(true)} className="mt-5 w-full text-left" aria-label={`Semana ${r.semana} de ${r.total}: ${r.nome}. Toque para entender`}>
        <Card className="!p-4" style={{ borderColor: suave(cor, 45) }}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-selo font-extrabold tracking-[0.14em] uppercase" style={{ color: cor }}>
              Semana {Math.min(r.semana, r.total)} de {r.total} · {r.rotuloTipo}
            </span>
            <span className="text-legenda font-bold text-texto-2">Ver o ciclo</span>
          </div>
          <div className="font-display font-bold text-secao leading-snug mt-1">{r.nome}</div>
          {r.meta && <div className="text-corpo mt-1">{r.meta}</div>}
          {r.nota && <TextoDestacado compacto className="mt-1.5" texto={r.nota} />}
          {r.fim && <div className="text-apoio mt-2 font-bold" style={{ color: cor }}>Você terminou o ciclo! Seu personal vai montar o próximo.</div>}
          {r.aguardando && !r.fim && r.aguardandoTexto && <div className="text-apoio font-bold mt-2" role="status" data-testid="semana-aguardando" style={{ color: "rgb(var(--cor-atencao-texto))" }}>{r.aguardandoTexto}</div>}
          {r.atrasado && !r.fim && !r.aguardando && <TextoDestacado compacto className="mt-2" texto={"Seu ciclo está esperando você. Volte quando puder: a semana só avança com treino feito."} />}
          <Fixada texto={periodizacao.orientacao} />
        </Card>
      </button>
      )}
      {info && (
        <Sheet title="Seu ciclo de treino" onClose={() => setInfo(false)}>
          <div className="text-corpo leading-relaxed space-y-4">
            {(periodizacao.fase || r.nota || descricao) && (
              <div>
                <div className="text-selo font-extrabold tracking-wider uppercase text-texto-2">Onde você está</div>
                {periodizacao.fase && (
                  <p className="mt-1">
                    <b>{periodizacao.fase.titulo}.</b> {periodizacao.fase.texto}
                  </p>
                )}
                {r.nota && <p className="mt-1 text-texto-2">{r.nota}</p>}
                {descricao && <p className="mt-1 text-texto-2">{descricao}</p>}
              </div>
            )}
            {porque && (
              <div>
                <div className="text-selo font-extrabold tracking-wider uppercase text-texto-2">Por que o treino é assim</div>
                <p className="mt-1 whitespace-pre-line">{porque}</p>
              </div>
            )}
            <Fixada texto={periodizacao.orientacao} />
            {periodizacao.ciclo?.length > 0 && (
              <div>
                <div className="text-selo font-extrabold tracking-wider uppercase text-texto-2">O ciclo todo</div>
                <Linha ciclo={periodizacao.ciclo} />
              </div>
            )}
            <div className="text-apoio text-texto-2 space-y-2">
              <p>Você pode treinar em qualquer dia e na ordem que der. A semana do ciclo avança quando você cumpre os treinos, não pelo calendário: se faltar, ela espera por você.</p>
              <p>“Repetições na reserva” é quantas você ainda conseguiria fazer no fim da série. Deixar 2 na reserva é parar quando sentir que dava para mais duas. As cargas que o app sugere vêm do que você marcou nos treinos.</p>
            </div>
          </div>
          <OutlineButton onClick={() => setInfo(false)}>Entendi</OutlineButton>
        </Sheet>
      )}
    </>
  );
}
