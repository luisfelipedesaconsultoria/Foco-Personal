import React from "react";
import { BarraProgresso } from "../ui";
import { TIPOS_META, META_XP, rotuloMeta, avaliarMeta } from "../../lib/metas";
import { suave } from "../../lib/tema";
import { IconCheck, IconBolt, IconTrophy } from "../../icons";

const OURO = "#FFD23F";

// Escolha da meta antes de começar. `valor` = { tipo, alvo } ou null (sem meta). Só aparece onde a gamificação está ligada.
export function SeletorMeta({ valor, onChange, disabled = false, titulo = "Meta (opcional)" }) {
  const tipo = valor?.tipo || null;
  const escolher = (t) => onChange(t ? { tipo: t, alvo: TIPOS_META[t].opcoes[1] } : null);
  const chip = (ativo) => `min-h-[40px] px-3.5 rounded-full border-2 text-[0.8125rem] font-bold transition-colors disabled:opacity-50 ${ativo ? "bg-green border-green text-onGreen" : "border-line text-muted bg-surface"}`;
  return (
    <div role="group" aria-label="Meta do cardio" className="text-left">
      <div className="text-[0.75rem] font-bold text-muted">{titulo}</div>
      <div className="flex flex-wrap gap-1.5 mt-1.5" aria-label="Tipo de meta">
        <button type="button" disabled={disabled} aria-pressed={!tipo} onClick={() => escolher(null)} className={chip(!tipo)}>Sem meta</button>
        {Object.entries(TIPOS_META).map(([k, t]) => (
          <button key={k} type="button" disabled={disabled} aria-pressed={tipo === k} onClick={() => escolher(k)} className={chip(tipo === k)}>{t.rotulo}</button>
        ))}
      </div>
      {tipo && (
        <div className="flex flex-wrap gap-1.5 mt-1.5" aria-label="Valor da meta">
          {TIPOS_META[tipo].opcoes.map((n) => (
            <button key={n} type="button" disabled={disabled} aria-pressed={valor.alvo === n} onClick={() => onChange({ tipo, alvo: n })} className={chip(valor.alvo === n)}>
              {n} {TIPOS_META[tipo].unidade}
            </button>
          ))}
        </div>
      )}
      {tipo && <div className="text-[0.6875rem] text-muted mt-1.5 leading-relaxed">Bater a meta rende +{META_XP} XP de bônus. {tipo === "intensa" ? "Zona intensa é o tempo nas zonas 4 e 5." : tipo === "pontos" ? "Esforço é minutos em cada zona vezes o número da zona." : "Calorias contadas pelo bracelete."}</div>}
    </div>
  );
}

// Barra de progresso da meta durante a aula ou o treino. `medido` = { calorias, zonasSeg }.
export function MetaProgresso({ meta, medido, compacto = false }) {
  const av = avaliarMeta(meta, medido);
  if (!av) return null;
  const cor = av.atingida ? OURO : "rgb(var(--c-marca))";
  return (
    <div className={compacto ? "mt-2" : "mt-3"} data-testid="meta-progresso">
      <div className={`flex items-center justify-between gap-2 font-bold ${compacto ? "text-[0.6875rem]" : "text-[0.8125rem]"}`}>
        <span className="inline-flex items-center gap-1" style={{ color: av.atingida ? OURO : undefined }}>
          {av.atingida ? <IconCheck size={compacto ? 11 : 13} /> : <IconTrophy size={compacto ? 11 : 13} />} Meta: {rotuloMeta(meta)}
        </span>
        <span className="tabular-nums" style={{ color: av.atingida ? OURO : undefined }}>{av.atingida ? `batida · +${META_XP} XP` : `${av.pct}%`}</span>
      </div>
      <div className="mt-1"><BarraProgresso pct={av.pct} altura={compacto ? 5 : 8} cor={cor} rotulo={`Progresso da meta de ${rotuloMeta(meta)}`} /></div>
    </div>
  );
}

// Resultado da meta de um aluno no pós (ranking da aula, resultado do treino): `meta` = { tipo, alvo, atingida, pct }.
export function ChipMeta({ meta }) {
  if (!meta) return null;
  const cor = meta.atingida ? OURO : "rgb(var(--c-muted))";
  return (
    <span data-testid="chip-meta" className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[0.6875rem] font-extrabold" style={{ color: meta.atingida ? OURO : undefined, background: meta.atingida ? suave(OURO, 16) : "rgb(var(--c-surface2))", ...(meta.atingida ? {} : { color: cor }) }}>
      {meta.atingida ? <IconCheck size={11} /> : <IconTrophy size={11} />}
      {meta.atingida ? `Meta batida · ${rotuloMeta(meta)}` : `${meta.pct ?? 0}% da meta · ${rotuloMeta(meta)}`}
      {meta.atingida && <span className="inline-flex items-center gap-0.5"><IconBolt size={10} />{META_XP}</span>}
    </span>
  );
}
