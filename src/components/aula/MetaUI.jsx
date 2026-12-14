import TextoAjustado from "../TextoAjustado";
import React from "react";
import { BarraProgresso } from "../ui";
import { TIPOS_META, META_XP, rotuloMeta, avaliarMeta, etapaDaMeta, valorFormatado } from "../../lib/metas";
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

// A meta em destaque nos cartões do aluno ao vivo: o número medido grande ("603") com o alvo ao lado ("/ 400 kcal"),
// uma barra com marcas em 25, 50 e 75%, e a etapa em que o aluno está (Esquentando, Quase lá...). Ao bater, o bloco vira
// ouro, mostra o bônus de XP e, se passar do alvo, quanto ele superou. `tamanho`: "p" (cartão estreito), "m" ou "g" (telão).
const TAMANHOS_META = {
  p: { num: "1.625rem", alvo: "0.6875rem", rot: "0.625rem", etapa: "0.6875rem", barra: 8, gap: "mt-2" },
  m: { num: "clamp(1.875rem, 5vh, 3rem)", alvo: "0.8125rem", rot: "0.6875rem", etapa: "0.8125rem", barra: 11, gap: "mt-3" },
  g: { num: "clamp(2.5rem, 8vh, 4.5rem)", alvo: "1rem", rot: "0.8125rem", etapa: "1rem", barra: 16, gap: "mt-4" },
};
export function MetaDestaque({ meta, medido, tamanho = "p" }) {
  const av = avaliarMeta(meta, medido);
  if (!av) return null;
  const t = TAMANHOS_META[tamanho] || TAMANHOS_META.p;
  const un = TIPOS_META[meta.tipo].unidade;
  const etapa = etapaDaMeta(av.pct);
  const cor = etapa.cor;
  const passou = av.atingida && av.bruto > 100;
  return (
    <div
      data-testid="meta-destaque"
      data-etapa={av.atingida ? "batida" : String(Math.floor(av.pct / 25) * 25)}
      className={`${t.gap} rounded-2xl border px-2.5 pt-2 pb-2.5 relative overflow-hidden ${av.atingida ? "meta-batida" : ""}`}
      style={{ borderColor: suave(cor, av.atingida ? 80 : 40), background: `linear-gradient(135deg, ${suave(cor, av.atingida ? 26 : 12)}, rgb(var(--c-surface) / 0.6))`, boxShadow: av.atingida ? `0 0 22px -6px ${cor}` : undefined }}
    >
      <div className="flex items-center justify-between gap-1.5 font-extrabold uppercase tracking-wider" style={{ fontSize: t.rot, color: cor }}>
        <span className="inline-flex items-center gap-1 min-w-0 flex-1">
          {av.atingida ? <IconCheck size={12} /> : <IconTrophy size={12} />}
          <span className="flex-1 min-w-0"><TextoAjustado textos={[`Meta · ${tamanho === "p" ? un : TIPOS_META[meta.tipo].rotulo}`, `Meta · ${un}`, "Meta"]} max={t.rot} min={8.5} /></span>
        </span>
        <span className="tabular-nums flex-shrink-0">{av.atingida ? `+${META_XP} XP` : `${av.pct}%`}</span>
      </div>
      <div className="flex items-baseline gap-1.5 mt-0.5 min-w-0">
        <span className="font-num leading-none tabular-nums text-ink" style={{ fontSize: t.num }}>{valorFormatado(meta, av.valor)}</span>
        <span className="flex-1 min-w-0"><TextoAjustado textos={[`/ ${meta.alvo} ${un}`, `/ ${meta.alvo}`]} max={t.alvo} min={8.5} className="text-muted font-semibold" /></span>
      </div>
      <div className="relative mt-1.5 rounded-full overflow-hidden bg-surface2" style={{ height: t.barra }} role="progressbar" aria-valuenow={av.pct} aria-valuemin={0} aria-valuemax={100} aria-label={`Progresso da meta de ${rotuloMeta(meta)}`}>
        <div className="h-full rounded-full transition-all duration-700 relative overflow-hidden" style={{ width: `${av.pct}%`, background: av.atingida ? "linear-gradient(90deg, #FFB020, #FFD23F)" : `linear-gradient(90deg, ${suave(cor, 70)}, ${cor})` }}>
          {av.atingida && <div className="absolute inset-0 brilho-xp" />}
        </div>
        {[25, 50, 75].map((m) => (
          <span key={m} aria-hidden="true" className="absolute top-0 bottom-0 w-px" style={{ left: `${m}%`, background: "rgb(var(--c-bg) / 0.55)" }} />
        ))}
      </div>
      <TextoAjustado
        textos={av.atingida ? (passou ? [`Meta batida · ${av.bruto - 100}% acima`, "Meta batida!"] : ["Meta batida!", "Batida!"]) : tamanho === "p" ? [`Faltam ${valorFormatado(meta, Math.max(0, av.alvo - av.valor))} ${un}`, `Faltam ${valorFormatado(meta, Math.max(0, av.alvo - av.valor))}`] : [`${etapa.nome} · faltam ${valorFormatado(meta, Math.max(0, av.alvo - av.valor))} ${un}`, `Faltam ${valorFormatado(meta, Math.max(0, av.alvo - av.valor))} ${un}`, `Faltam ${valorFormatado(meta, Math.max(0, av.alvo - av.valor))}`]}
        max={t.etapa}
        min={8.5}
        className="mt-1 font-bold"
        style={{ color: cor }}
      />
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
