import React, { useState } from "react";
import { useHRSessions, useApiPost } from "../hooks/useData";
import { useToast } from "./Toast";
import { Card, ProgressRing, Sheet, ListaSkeleton } from "./ui";
import { HR_ZONES } from "../lib/calorieCalc";
import { formatDuration } from "../lib/format";
import { ChipMeta } from "./aula/MetaUI";

// Tempo em cada zona como uma barra única (cada pedaço na cor da zona).
export function ZonasBarra({ zonasSeg, altura = 10 }) {
  const total = (zonasSeg || []).reduce((a, b) => a + b, 0);
  if (!total) return <div className="text-[0.75rem] text-muted">Sem tempo nas zonas (FC abaixo de 50% da máxima).</div>;
  return (
    <div className="flex w-full rounded-[12px] overflow-hidden" style={{ height: altura }} role="img" aria-label={`Tempo por zona: ${zonasSeg.map((s, i) => `Z${i + 1} ${Math.round(s / 60)} min`).join(", ")}`}>
      {zonasSeg.map((s, i) => (s > 0 ? <div key={i} style={{ width: `${(s / total) * 100}%`, background: HR_ZONES[i].color }} /> : null))}
    </div>
  );
}

// Curva da FC ao longo da sessão, com a linha da zona 4 (80% da FC máxima) como referência.
export function CurvaFC({ serie, fcMax }) {
  if (!serie || serie.length < 2) return null;
  const L = 300;
  const A = 90;
  const min = Math.min(...serie, fcMax ? Math.round(fcMax * 0.5) : 999);
  const max = Math.max(...serie, fcMax || 0);
  const y = (v) => A - 6 - ((v - min) / (max - min || 1)) * (A - 12);
  const pontos = serie.map((v, i) => `${((i / (serie.length - 1)) * L).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${L} ${A}`} className="w-full" role="img" aria-label="Curva da frequência cardíaca na sessão">
      {fcMax ? <line x1="0" x2={L} y1={y(fcMax * 0.8)} y2={y(fcMax * 0.8)} stroke="#FF7A45" strokeWidth="1" strokeDasharray="4 4" /> : null}
      <polyline points={pontos} fill="none" stroke="rgb(var(--c-marca))" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

const quando = (iso) => new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });

// Resumo de uma sessão: zonas, curva, calorias e esforço (estilo Polar).
export function ResumoSessao({ s, onClose, titulo = "Resumo da sessão" }) {
  return (
    <Sheet title={titulo} onClose={onClose}>
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="rounded-[14px] bg-surface2 py-3"><div className="font-num text-[1.25rem]">{s.avgBpm ?? "—"}</div><div className="text-[0.75rem] text-muted">bpm médio</div></div>
        <div className="rounded-[14px] bg-surface2 py-3"><div className="font-num text-[1.25rem]">{s.maxBpm ?? "—"}</div><div className="text-[0.75rem] text-muted">bpm máximo</div></div>
        <div className="rounded-[14px] bg-surface2 py-3"><div className="font-num text-[1.25rem]">{s.calorias ?? 0}</div><div className="text-[0.75rem] text-muted">kcal</div></div>
      </div>
      <div className="text-[0.8125rem] text-muted mt-2">{formatDuration(s.duracaoSeg)} de treino{s.esforco != null ? ` · ${s.esforco} pontos de esforço` : ""}{s.xp != null ? ` · ${s.xp} XP` : ""}{s.aulaTitulo ? ` · aula ${s.aulaTitulo}` : ""}{s.treinoSessaoId ? " · medido durante o treino de musculação" : ""}</div>
      {s.meta && <div className="mt-2"><ChipMeta meta={s.meta} /></div>}
      <div className="mt-4"><CurvaFC serie={s.serie} fcMax={s.fcMax} /></div>
      {s.zonasSeg && (
        <div className="mt-4">
          <div className="text-[0.75rem] font-bold uppercase tracking-wide text-muted mb-2">Tempo em cada zona</div>
          <ZonasBarra zonasSeg={s.zonasSeg} altura={14} />
          <ul className="mt-3 space-y-1.5">
            {HR_ZONES.map((z, i) => (
              <li key={z.zone} className="flex items-center justify-between text-[0.8125rem]">
                <span className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full" style={{ background: z.color }} />Z{z.zone} · {z.label}</span>
                <span className="font-bold">{formatDuration(s.zonasSeg[i])}</span>
              </li>
            ))}
          </ul>
          {s.fcMax && <div className="text-[0.75rem] text-muted mt-2">Zonas calculadas com FC máxima de {s.fcMax} bpm. Z1 vai de 50 a 60% e Z5 passa de 90%.</div>}
        </div>
      )}
    </Sheet>
  );
}

// Conquistas de cardio (calculadas dos dados, nada fica guardado).
function conquistasCardio(sessoes, semana, perfil) {
  const lista = [];
  if (perfil?.aulas >= 1) lista.push("Primeira aula ao vivo");
  if (perfil?.aulas >= 5) lista.push("5 aulas ao vivo");
  if (perfil?.podios >= 1) lista.push("Pódio na aula");
  if (perfil?.vitorias >= 1) lista.push("Campeão da aula");
  if (sessoes.length >= 1) lista.push("Primeira sessão");
  if (sessoes.length >= 5) lista.push("5 sessões");
  if (sessoes.some((s) => (s.zonasSeg?.[3] || 0) + (s.zonasSeg?.[4] || 0) >= 60)) lista.push("1 min em zona intensa");
  if (sessoes.some((s) => (s.zonasSeg?.[4] || 0) >= 30)) lista.push("Chegou na Z5");
  if (semana && semana.minutosAtivos >= semana.meta) lista.push("Meta da semana");
  return lista;
}

// Histórico de cardio: meta da semana em minutos ativos, conquistas e as últimas sessões. Serve ao aluno
// e ao treinador (alunoId).
export default function HistoricoCardio({ alunoId, gamificacao = true }) {
  const { data, loading } = useHRSessions(alunoId);
  const [aberta, setAberta] = useState(null);
  if (loading) return <ListaSkeleton />;
  const sessoes = Array.isArray(data) ? data : data?.sessoes || [];
  const semana = Array.isArray(data) ? null : data?.semana;
  const perfil = Array.isArray(data) ? null : data?.perfil;
  const badges = gamificacao ? conquistasCardio(sessoes, semana, perfil) : [];

  return (
    <div>
      {semana && (
        <Card className="flex items-center gap-4">
          <ProgressRing pct={Math.min(100, Math.round((semana.minutosAtivos / semana.meta) * 100))} size={88}>
            <span className="font-num text-[1.25rem] leading-none">{semana.minutosAtivos}</span>
            <span className="text-[0.6875rem] text-muted font-semibold">min</span>
          </ProgressRing>
          <div>
            <div className="font-bold text-[0.9375rem]">Minutos ativos na semana</div>
            <div className="text-[0.75rem] text-muted mt-1 leading-relaxed">Meta de {semana.meta} min. Cada minuto acima de 50% da FC máxima vale 1; nas zonas 4 e 5 vale 2. Sem bracelete, conta o tempo todo. {semana.sessoes} {semana.sessoes === 1 ? "sessão" : "sessões"} · {semana.esforco} pontos de esforço.</div>
          </div>
        </Card>
      )}
      {badges.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mt-3" aria-label="Conquistas de cardio">
          {badges.map((b) => <span key={b} className="text-[0.75rem] font-bold px-2.5 py-1 rounded-[12px] bg-greenDim text-greenText">{b}</span>)}
        </div>
      )}
      <div className="space-y-2 mt-3">
        {!sessoes.length ? (
          <Card className="!p-3.5 text-[0.75rem] text-muted text-center">Nenhuma sessão registrada ainda.</Card>
        ) : (
          sessoes.map((s) => (
            <button key={s.id} onClick={() => setAberta(s)} className="w-full text-left">
              <Card className="!p-3.5">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-bold text-[0.78125rem]">{quando(s.createdAt)} · {s.aulaTitulo || (s.modo === "turma" ? "Aula em grupo" : s.treinoSessaoId ? "No treino" : "Cardio extra")}</div>
                    <div className="text-[0.75rem] text-muted mt-0.5">
                      {s.calorias ?? 0} kcal · {formatDuration(s.duracaoSeg)}{s.esforco != null ? ` · ${s.esforco} pts` : ""}
                      {gamificacao && s.xp != null ? <span className="text-greenText font-bold"> · +{s.xp} XP</span> : null}
                      {s.posicao && s.participantes >= 3 ? ` · ${s.posicao}º de ${s.participantes}` : ""}
                    </div>
                    {gamificacao && s.meta && <div className="mt-1"><ChipMeta meta={s.meta} /></div>}
                  </div>
                  <div className="font-num text-[0.9375rem]">{s.avgBpm ?? "—"} bpm</div>
                </div>
                {s.zonasSeg && <div className="mt-2"><ZonasBarra zonasSeg={s.zonasSeg} /></div>}
              </Card>
            </button>
          ))
        )}
      </div>
      {aberta && <ResumoSessao s={aberta} onClose={() => setAberta(null)} titulo={`Sessão de ${quando(aberta.createdAt)}`} />}
    </div>
  );
}

// FC máxima do aluno, ajustável pelo personal (teste de esforço ou a que ele já conhece).
export function FcMaxAluno({ aluno, onSalvo }) {
  const post = useApiPost();
  const toast = useToast();
  const [valor, setValor] = useState(aluno.fcMax ? String(aluno.fcMax) : "");
  const [salvando, setSalvando] = useState(false);
  // A estimada vem da idade (que sai da data de nascimento); sem idade cadastrada o app assume 30 anos.
  const estimada = aluno.fcMaxAuto || Math.round(208 - 0.7 * (Number(aluno.idade) || 30));
  const salvar = async () => {
    setSalvando(true);
    try {
      await post("/api/alunos?acao=atualizar", { alunoId: aluno.id, fcMax: valor.trim() === "" ? null : Number(valor) });
      toast("FC máxima salva.", "ok");
      onSalvo?.();
    } catch (err) {
      toast(err.message || "Não foi possível salvar.");
    } finally {
      setSalvando(false);
    }
  };
  return (
    <Card className="!p-3.5 mt-3">
      <label className="block text-[0.75rem] font-bold text-muted">
        FC máxima do aluno (bpm)
        <input className="w-full min-h-[44px] rounded-xl border border-line bg-surface2 px-3 text-[0.9375rem] text-ink mt-1" inputMode="numeric" placeholder={`Estimada: ${estimada}`} value={valor} onChange={(e) => setValor(e.target.value.replace(/\D/g, "").slice(0, 3))} aria-label="FC máxima em batimentos por minuto" />
      </label>
      <div className="text-[0.75rem] text-muted mt-1.5 leading-relaxed">Define as zonas de cardio dele. Sem valor, o app calcula pela idade: 208 − 0,7 × idade = {estimada} bpm{aluno.idade ? ` (${aluno.idade} anos)` : ""}.</div>
      <button onClick={salvar} disabled={salvando} className="mt-1 min-h-[44px] text-[0.8125rem] font-bold text-greenText disabled:opacity-50">Salvar FC máxima</button>
    </Card>
  );
}
