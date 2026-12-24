import React, { useState } from "react";
import { useHRSessions, useApiPost } from "../hooks/useData";
import { useToast } from "./Toast";
import { Card, ProgressRing, Sheet, ListaSkeleton, Recolhe, BotaoPequeno } from "./ui";
import { HR_ZONES } from "../lib/calorieCalc";
import { formatDuration } from "../lib/format";
import { ChipMeta } from "./aula/MetaUI";
import { GraficoLinha } from "./Grafico";

// Tempo em cada zona como uma barra única (cada pedaço na cor da zona).
export function ZonasBarra({ zonasSeg, altura = 10 }) {
  const total = (zonasSeg || []).reduce((a, b) => a + b, 0);
  if (!total) return <div className="text-legenda text-texto-2">Sem tempo nas zonas (FC abaixo de 50% da máxima).</div>;
  return (
    <div className="flex w-full rounded-controle overflow-hidden" style={{ height: altura }} role="img" aria-label={`Tempo por zona: ${zonasSeg.map((s, i) => `Z${i + 1} ${Math.round(s / 60)} min`).join(", ")}`}>
      {zonasSeg.map((s, i) => (s > 0 ? <div key={i} style={{ width: `${(s / total) * 100}%`, background: HR_ZONES[i].color }} /> : null))}
    </div>
  );
}

// Curva da FC ao longo da sessão: toque num ponto para ler o minuto e os batimentos; a linha tracejada é a zona 4 (80% da FC máxima).
// `duracaoSeg` (opcional) põe o minuto real em cada ponto; sem ele, usa a posição na sessão.
export function CurvaFC({ serie, fcMax, duracaoSeg }) {
  const valores = (serie || []).filter((v) => Number.isFinite(Number(v)));
  if (valores.length < 2) return null;
  const minuto = (i) => {
    const seg = duracaoSeg ? (i / (valores.length - 1)) * duracaoSeg : null;
    return seg == null ? `${i + 1}º registro` : `${Math.floor(seg / 60)}:${String(Math.round(seg % 60) % 60).padStart(2, "0")} min`;
  };
  return (
    <GraficoLinha
      serie="Frequência cardíaca"
      unidade=" bpm"
      casas={0}
      altura={100}
      melhorQuando="alto"
      pontos={valores.map((v, i) => ({ x: minuto(i), y: Number(v) }))}
      meta={fcMax ? { valor: Math.round(fcMax * 0.8), rotulo: "Zona 4 (80%)" } : null}
      descricao={`Frequência cardíaca na sessão: de ${Math.min(...valores)} a ${Math.max(...valores)} bpm. Toque ou use as setas para ver cada momento.`}
    />
  );
}

const quando = (iso) => new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });

// Resumo de uma sessão: zonas, curva, calorias e esforço (estilo Polar).
export function ResumoSessao({ s, onClose, titulo = "Resumo da sessão" }) {
  return (
    <Sheet title={titulo} onClose={onClose}>
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="rounded-cartao bg-superficie-2 py-3"><div className="font-num text-numero-medio">{s.avgBpm ?? "—"}</div><div className="text-legenda text-texto-2">bpm médio</div></div>
        <div className="rounded-cartao bg-superficie-2 py-3"><div className="font-num text-numero-medio">{s.maxBpm ?? "—"}</div><div className="text-legenda text-texto-2">bpm máximo</div></div>
        <div className="rounded-cartao bg-superficie-2 py-3"><div className="font-num text-numero-medio">{s.calorias ?? 0}</div><div className="text-legenda text-texto-2">kcal</div></div>
      </div>
      <div className="text-apoio text-texto-2 mt-2">{formatDuration(s.duracaoSeg)} de treino{s.esforco != null ? ` · ${s.esforco} pontos de esforço` : ""}{s.xp != null ? ` · ${s.xp} XP` : ""}{s.aulaTitulo ? ` · aula ${s.aulaTitulo}` : ""}{s.treinoSessaoId ? " · medido durante o treino de musculação" : ""}</div>
      {s.meta && <div className="mt-2"><ChipMeta meta={s.meta} /></div>}
      <div className="mt-4"><CurvaFC serie={s.serie} fcMax={s.fcMax} duracaoSeg={s.duracaoSeg} /></div>
      {s.zonasSeg && (
        <div className="mt-4">
          <div className="text-legenda font-bold uppercase tracking-wide text-texto-2 mb-2">Tempo em cada zona</div>
          <ZonasBarra zonasSeg={s.zonasSeg} altura={14} />
          <ul className="mt-3 space-y-1.5">
            {HR_ZONES.map((z, i) => (
              <li key={z.zone} className="flex items-center justify-between text-apoio">
                <span className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full" style={{ background: z.color }} />Z{z.zone} · {z.label}</span>
                <span className="font-bold">{formatDuration(s.zonasSeg[i])}</span>
              </li>
            ))}
          </ul>
          {s.fcMax && <div className="text-legenda text-texto-2 mt-2">Zonas calculadas com FC máxima de {s.fcMax} bpm. Z1 vai de 50 a 60% e Z5 passa de 90%.</div>}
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
// `recolher`: o histórico de sessões fica fechado atrás de uma linha com a contagem (menos rolagem); quem já está dentro de um bloco recolhido passa false.
export default function HistoricoCardio({ alunoId, gamificacao = true, recolher = true }) {
  const { data, loading } = useHRSessions(alunoId);
  const [aberta, setAberta] = useState(null);
  if (loading) return <ListaSkeleton />;
  const sessoes = Array.isArray(data) ? data : data?.sessoes || [];
  const semana = Array.isArray(data) ? null : data?.semana;
  const perfil = Array.isArray(data) ? null : data?.perfil;
  const badges = gamificacao ? conquistasCardio(sessoes, semana, perfil) : [];

  const lista = (
    <div className={`space-y-2 ${recolher ? "" : "mt-3"}`} data-testid="historico-sessoes">
      {!sessoes.length ? (
        <Card className="!p-3.5 text-legenda text-texto-2 text-center">Nenhuma sessão registrada ainda.</Card>
      ) : (
        sessoes.map((s) => (
          <button key={s.id} onClick={() => setAberta(s)} className="w-full text-left">
            <Card className="!p-3.5">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-bold text-legenda">{quando(s.createdAt)} · {s.aulaTitulo || (s.modo === "turma" ? "Aula em grupo" : s.treinoSessaoId ? "No treino" : "Cardio extra")}</div>
                  <div className="text-legenda text-texto-2 mt-0.5">
                    {s.calorias ?? 0} kcal · {formatDuration(s.duracaoSeg)}{s.esforco != null ? ` · ${s.esforco} pts` : ""}
                    {gamificacao && s.xp != null ? <span className="text-marca-texto font-bold"> · +{s.xp} XP</span> : null}
                    {s.posicao && s.participantes >= 3 ? ` · ${s.posicao}º de ${s.participantes}` : ""}
                  </div>
                  {gamificacao && s.meta && <div className="mt-1"><ChipMeta meta={s.meta} /></div>}
                </div>
                <div className="font-num text-corpo">{s.avgBpm ?? "—"} bpm</div>
              </div>
              {s.zonasSeg && <div className="mt-2"><ZonasBarra zonasSeg={s.zonasSeg} /></div>}
            </Card>
          </button>
        ))
      )}
    </div>
  );

  return (
    <div>
      {semana && (
        <Card className="flex items-center gap-4">
          <ProgressRing pct={Math.min(100, Math.round((semana.minutosAtivos / semana.meta) * 100))} size={88}>
            <span className="font-num text-numero-medio leading-none">{semana.minutosAtivos}</span>
            <span className="text-selo text-texto-2 font-semibold">min</span>
          </ProgressRing>
          <div>
            <div className="font-bold text-corpo">Minutos ativos na semana</div>
            <div className="text-legenda text-texto-2 mt-1 leading-relaxed">Meta de {semana.meta} min. Cada minuto acima de 50% da FC máxima vale 1; nas zonas 4 e 5 vale 2. Sem bracelete, conta o tempo todo. {semana.sessoes} {semana.sessoes === 1 ? "sessão" : "sessões"} · {semana.esforco} pontos de esforço.</div>
          </div>
        </Card>
      )}
      {badges.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mt-3" aria-label="Conquistas de cardio">
          {badges.map((b) => <span key={b} className="text-legenda font-bold px-2.5 py-1 rounded-controle bg-marca-fraca text-marca-texto">{b}</span>)}
        </div>
      )}
      {recolher && sessoes.length > 0 ? (
        <Recolhe titulo="Últimas sessões" resumo={`${sessoes.length} ${sessoes.length === 1 ? "sessão" : "sessões"} · última em ${quando(sessoes[0].createdAt)}`} data-testid="historico-recolhe">
          {lista}
        </Recolhe>
      ) : (
        lista
      )}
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
      <label className="block text-legenda font-bold text-texto-2">
        FC máxima do aluno (bpm)
        <input className="w-full min-h-[44px] rounded-controle border border-linha bg-superficie-2 px-3 text-corpo text-texto mt-1" inputMode="numeric" placeholder={`Estimada: ${estimada}`} value={valor} onChange={(e) => setValor(e.target.value.replace(/\D/g, "").slice(0, 3))} aria-label="FC máxima em batimentos por minuto" />
      </label>
      <div className="text-legenda text-texto-2 mt-1.5 leading-relaxed">Define as zonas de cardio dele. Sem valor, o app calcula pela idade: 208 − 0,7 × idade = {estimada} bpm{aluno.idade ? ` (${aluno.idade} anos)` : ""}.</div>
      <BotaoPequeno onClick={salvar} disabled={salvando} className="mt-1">Salvar FC máxima</BotaoPequeno>
    </Card>
  );
}
