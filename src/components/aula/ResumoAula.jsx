import React from "react";
import { Avatar } from "../ui";
import { ZonasBarra } from "../HistoricoCardio";
import { HR_ZONES } from "../../lib/calorieCalc";
import { mmss } from "../../lib/aoVivo";
import { suave } from "../../lib/tema";
import { resumirTurma, destaquesDaAula, metricasDaSessao } from "../../lib/resumoAula";
import { StatTile, iniciaisDe } from "./AulaUI";
import { IconPeople, IconFlame, IconBolt, IconHeartbeat, IconTrophy, IconCheck } from "../../icons";

const OURO = "#FFD23F";
const minutos = (seg) => `${Math.round(((seg || 0) / 60) * 10) / 10}`.replace(".", ",");

// Resumo completo de uma aula (fim da aula e histórico): números da turma, energia, tempo em cada zona e prêmios. Além do
// ranking, mostra como a turma foi no conjunto: esforço total, batimento médio, pico, tempo em zona intensa e quem bateu a meta.
export function ResumoDaAula({ aula, ranking, energia, gamificacao = true }) {
  if (!ranking?.length) return null;
  const r = resumirTurma(ranking, aula, energia);
  const destaques = gamificacao ? destaquesDaAula(ranking) : [];
  const zonaDom = r.zonaDominante ? HR_ZONES[r.zonaDominante - 1] : null;
  const e = r.energia;
  return (
    <div data-testid="resumo-aula" className="mt-5 space-y-4">
      <div>
        <div className="text-[0.6875rem] font-extrabold tracking-wider uppercase text-muted mb-2">A turma no conjunto</div>
        <div className="grid grid-cols-2 gap-2.5">
          <StatTile icone={IconHeartbeat} valor={mmss(aula.duracaoSeg)} rotulo="duração" />
          <StatTile icone={IconPeople} valor={r.alunos} rotulo={r.alunos === 1 ? "aluno registrado" : "alunos registrados"} />
          <StatTile icone={IconFlame} valor={r.calorias} rotulo="kcal da turma" cor="#FF7A45" />
          <StatTile icone={IconBolt} valor={r.xp} rotulo="XP gerado" />
          <StatTile icone={IconFlame} valor={r.pontos} rotulo="pontos de esforço" cor="#FFB020" />
          <StatTile icone={IconHeartbeat} valor={r.mediaBpm ?? "—"} rotulo="bpm médio da turma" cor="#FF5C7A" />
          <StatTile icone={IconHeartbeat} valor={r.picoBpm ?? "—"} rotulo="maior pico de bpm" cor="#FF5C7A" />
          <StatTile icone={IconFlame} valor={`${minutos(r.intensaSeg)} min`} rotulo={`em zona intensa${r.intensaPct ? ` (${r.intensaPct}%)` : ""}`} cor="#FF3B3B" />
        </div>
      </div>

      <div className="rounded-2xl border border-line bg-surface2/60 p-3.5" data-testid="resumo-zonas-turma">
        <div className="flex items-center justify-between gap-2">
          <div className="text-[0.6875rem] font-extrabold tracking-wider uppercase text-muted">Tempo da turma em cada zona</div>
          {zonaDom && <span className="text-[0.6875rem] font-bold" style={{ color: zonaDom.color }}>Z{zonaDom.zone} · {zonaDom.label}</span>}
        </div>
        <div className="mt-2"><ZonasBarra zonasSeg={r.zonasSeg} altura={12} /></div>
        <ul className="mt-2.5 grid grid-cols-1 gap-y-1">
          {HR_ZONES.map((z, i) => (
            <li key={z.zone} className="flex items-center justify-between text-[0.75rem]">
              <span className="flex items-center gap-2 min-w-0"><span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: z.color }} /><span className="break-words">Z{z.zone} · {z.label}</span></span>
              <span className="font-bold tabular-nums">{mmss(r.zonasSeg[i])}</span>
            </li>
          ))}
        </ul>
      </div>

      {gamificacao && (
        <div className="grid grid-cols-1 gap-2.5">
          <div data-testid="resumo-energia" className="rounded-2xl border p-3.5" style={{ borderColor: "rgb(255 122 69 / 0.4)", background: "linear-gradient(135deg, rgb(255 122 69 / 0.16), rgb(var(--c-surface)) 70%)" }}>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 font-display font-bold text-[0.875rem]" style={{ color: "#FF9A6C" }}><IconFlame size={16} /> Energia da turma</div>
              <span className="text-[0.6875rem] font-extrabold rounded-full px-2.5 py-0.5" style={{ background: e.completa ? suave(OURO, 24) : "rgb(255 122 69 / 0.18)", color: e.completa ? OURO : "#FFB089" }}>{e.atual ? e.atual.nome : "Esquentando"}</span>
            </div>
            <div className="flex items-end gap-2 mt-1">
              <span className="font-num text-[1.75rem] leading-none">{r.pontos}</span>
              <span className="text-[0.75rem] text-muted font-semibold mb-0.5">de {e.total} pontos de esforço</span>
            </div>
            <div className="mt-2 h-2.5 rounded-full overflow-hidden bg-surface2">
              <div className="h-full rounded-full" style={{ width: `${e.pctTotal}%`, background: e.completa ? "linear-gradient(90deg, #FFB020, #FFD23F)" : "linear-gradient(90deg, #FF7A45, #FFD23F)" }} />
            </div>
          </div>
          {r.temMeta && (
            <div data-testid="resumo-metas-turma" className="rounded-2xl border p-3.5" style={{ borderColor: suave(OURO, 40), background: suave(OURO, 10) }}>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 font-display font-bold text-[0.875rem]" style={{ color: OURO }}>{r.bateram === r.alunos ? <IconCheck size={16} /> : <IconTrophy size={16} />} Metas batidas</div>
                <span className="font-num text-[1.25rem]">{r.bateram}/{r.alunos}</span>
              </div>
              <div className="mt-2 h-2.5 rounded-full overflow-hidden bg-surface2"><div className="h-full rounded-full" style={{ width: `${r.bateramPct}%`, background: "linear-gradient(90deg, #FFB020, #FFD23F)" }} /></div>
              <div className="text-[0.75rem] text-muted mt-1.5">{r.bateramPct}% da turma bateu a meta da aula.</div>
            </div>
          )}
        </div>
      )}

      {destaques.length > 0 && (
        <div data-testid="destaques-da-aula">
          <div className="text-[0.6875rem] font-extrabold tracking-wider uppercase text-muted mb-2">Destaques</div>
          <ul className="space-y-2">
            {destaques.map((d) => (
              <li key={d.id} className="flex items-center gap-3 rounded-2xl border border-line bg-surface2/60 px-3 py-2.5">
                <Avatar initials={iniciaisDe(d.aluno.nome)} src={d.aluno.fotoUrl} color={OURO} size={34} />
                <div className="min-w-0 flex-1">
                  <div className="text-[0.6875rem] font-bold text-muted break-words">{d.titulo}</div>
                  <div className="font-display font-bold text-[0.875rem] break-words">{d.aluno.nome}</div>
                </div>
                <span className="font-num text-[1.0625rem] flex-shrink-0 tabular-nums">{d.valor}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

// Números a mais de um treino ou cardio medido: pontos de esforço, zona intensa e a % da FC máxima, para os resultados
// que antes só mostravam bpm e calorias.
export function MetricasDaSessao({ sessao }) {
  const itens = metricasDaSessao(sessao);
  return (
    <div data-testid="metricas-sessao" className={`grid gap-2 mt-2 ${itens.length >= 3 ? "grid-cols-3" : "grid-cols-2"}`}>
      {itens.map((i) => <StatTile key={i.id} valor={i.valor} rotulo={i.rotulo} />)}
    </div>
  );
}
