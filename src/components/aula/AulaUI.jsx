import React from "react";
import { Avatar, ProgressRing } from "../ui";
import { ZonasBarra } from "../HistoricoCardio";
import { HR_ZONES } from "../../lib/calorieCalc";
import { MEDALHAS, marcoDaTurma, MARCOS_TURMA } from "../../lib/gamificacao";
import { LIMITE_ALERTA, mmss } from "../../lib/aoVivo";
import { suave } from "../../lib/tema";
import { MetaProgresso, ChipMeta } from "./MetaUI";
import { IconFlame, IconBolt, IconBattery, IconTrophy } from "../../icons";

const iniciaisDe = (nome) => String(nome || "").trim().split(/\s+/).slice(0, 2).map((p) => p[0]).join("").toUpperCase() || "?";
// Cor do cartão quando ainda não há leitura (aguardando, sem sinal ou reconectando): um azul-violeta vivo, no lugar do cinza,
// para o texto e os números continuarem fáceis de ler.
export const COR_SEM_LEITURA = "#7C8CFF";
export const primeiroNome = (nome) => String(nome || "").trim().split(/\s+/)[0] || "Aluno";

// Número da posição no ranking: ouro, prata e bronze nos três primeiros.
export function MedalhaPosicao({ posicao, size = 24, className = "" }) {
  const cor = MEDALHAS[posicao];
  return (
    <span
      className={`inline-flex items-center justify-center rounded-full font-num leading-none flex-shrink-0 ${cor ? "" : "bg-surface2 text-muted border border-line"} ${className}`}
      style={{ width: size, height: size, fontSize: size * 0.58, ...(cor ? { background: cor, color: "#1b1400", boxShadow: `0 0 0 2px rgb(var(--c-surface)), 0 2px 8px ${suave(cor, 60)}` } : {}) }}
      aria-label={`${posicao}º lugar`}
    >
      {posicao}
    </span>
  );
}

export function StatTile({ icone: Icone, valor, rotulo, cor = "rgb(var(--c-marca-texto))", grande = false }) {
  return (
    <div className="rounded-2xl bg-surface2/80 border border-line/70 px-3 py-2.5 min-w-0">
      <div className="flex items-center gap-1.5" style={{ color: cor }}>
        {Icone && <Icone size={grande ? 16 : 13} />}
        <span className={`font-num leading-none text-ink ${grande ? "text-[2rem]" : "text-[1.375rem]"}`}>{valor}</span>
      </div>
      <div className={`text-muted font-semibold mt-1 truncate ${grande ? "text-[0.8125rem]" : "text-[0.6875rem]"}`}>{rotulo}</div>
    </div>
  );
}

// Cartão de um participante da aula: anel com % da FC máxima, zona, BPM pulsando no ritmo real, tempo em cada zona,
// pontos de esforço, calorias e XP.
export function CardParticipante({ p, grande = false, acao, mostrarPosicao = true, meta = null }) {
  const cor = p.alerta ? "#FF3B3B" : p.zona?.color || COR_SEM_LEITURA;
  // Texto na cor da zona, puxado um pouco para a cor do texto do tema: verde-claro e laranja continuam legíveis no tema claro.
  const corTxt = p.alerta ? cor : `color-mix(in srgb, ${cor} 70%, rgb(var(--c-ink)))`;
  const tam = grande ? 92 : 60;
  const batida = p.bpm && !p.semSinal ? { animationDuration: `${Math.max(0.35, 60 / p.bpm)}s` } : undefined;
  return (
    <div
      className={`relative rounded-[22px] border overflow-hidden ${p.alerta ? "animate-pulse" : ""}`}
      style={{
        borderColor: p.alerta ? "#FF3B3B" : suave(cor, p.semSinal ? 40 : 50),
        background: `linear-gradient(135deg, ${suave(cor, p.semSinal ? 24 : 20)}, rgb(var(--c-surface)) 68%)`,
        boxShadow: p.semSinal ? undefined : `0 10px 30px -16px ${cor}`,
      }}
    >
      <div className={grande ? "p-5" : "p-3.5"}>
        <div className="flex items-center gap-3">
          <div className="relative flex-shrink-0">
            <ProgressRing pct={p.semSinal ? 0 : Math.min(100, (p.pct / 1) * 100)} size={tam} stroke={grande ? 7 : 5} color={cor}>
              <Avatar initials={p.iniciais || iniciaisDe(p.nome)} src={p.fotoUrl} color={cor} size={tam - (grande ? 22 : 17)} />
            </ProgressRing>
            {mostrarPosicao && p.posicao ? <MedalhaPosicao posicao={p.posicao} size={grande ? 34 : 24} className="absolute -bottom-1 -left-1" /> : null}
          </div>
          <div className="flex-1 min-w-0">
            <div className={`font-display font-bold truncate ${grande ? "text-[1.5rem]" : "text-[0.9375rem]"}`}>{p.nome}</div>
            {p.semSinal ? (
              <div className={`text-muted mt-0.5 ${grande ? "text-[1rem]" : "text-[0.75rem]"}`}>
                {p.status === "reconnecting" ? "Reconectando o bracelete…" : p.erro || (p.aguardando ? "Aguardando a primeira leitura…" : "Sem sinal")}
              </div>
            ) : (
              <div className="flex items-center flex-wrap gap-x-2 gap-y-1 mt-1">
                <span className={`font-extrabold rounded-full px-2.5 py-0.5 ${grande ? "text-[0.9375rem]" : "text-[0.6875rem]"}`} style={{ color: corTxt, background: suave(cor, 22) }}>
                  Z{p.zona.zone} · {p.zona.label}
                </span>
                <span className={`text-muted font-semibold ${grande ? "text-[1rem]" : "text-[0.75rem]"}`}>{Math.round(p.pct * 100)}% da FC máx.</span>
              </div>
            )}
          </div>
          <div className="text-right flex-shrink-0">
            <div className={`font-num leading-none ${p.semSinal ? "" : "batida"}`} style={{ color: corTxt, fontSize: grande ? 76 : 40, ...batida }}>
              {p.semSinal ? "--" : p.bpm}
            </div>
            <div className={`text-muted font-semibold ${grande ? "text-[0.9375rem]" : "text-[0.6875rem]"}`}>bpm</div>
          </div>
        </div>

        {p.alerta && <div className={`font-extrabold text-[#FF3B3B] mt-2.5 ${grande ? "text-[1.0625rem]" : "text-[0.75rem]"}`}>FC acima de {Math.round(LIMITE_ALERTA * 100)}% da máxima: reduza a intensidade</div>}

        <div className={grande ? "mt-4" : "mt-3"}>
          <ZonasBarra zonasSeg={p.zonasSeg} altura={grande ? 12 : 7} />
        </div>
        {meta && <MetaProgresso meta={meta} medido={{ calorias: p.calorias, zonasSeg: p.zonasSeg }} compacto={!grande} />}
        <div className={`flex items-center justify-between gap-2 font-semibold ${grande ? "mt-4 text-[1.0625rem]" : "mt-2.5 text-[0.75rem]"}`}>
          <span className="inline-flex items-center gap-1" style={{ color: "#FF7A45" }}>
            <IconFlame size={grande ? 18 : 13} /> <b className="text-ink">{p.pontos}</b> <span className="text-muted">pts</span>
          </span>
          <span className="text-muted"><b className="text-ink">{p.calorias || 0}</b> kcal</span>
          <span className="text-muted tabular-nums">{mmss(p.elapsedSec)}</span>
          <span className="inline-flex items-center gap-1 text-greenText">
            <IconBolt size={grande ? 17 : 12} /> <b>{p.xp}</b> <span className="text-muted">XP</span>
          </span>
          {p.bateria != null && (
            <span className="inline-flex items-center gap-1 text-muted">
              <IconBattery size={grande ? 16 : 12} /> {p.bateria}%
            </span>
          )}
        </div>
        {acao && <div className="mt-2.5 pt-1 border-t border-line/50 flex items-center justify-end gap-4">{acao}</div>}
      </div>
    </div>
  );
}

// Quantos alunos estão em cada zona agora, com uma barra proporcional por cima.
export function ResumoZonas({ lista, grande = false }) {
  const ativos = lista.filter((p) => !p.semSinal);
  const total = ativos.length || 1;
  return (
    <div aria-label="Alunos por zona">
      <div className={`flex w-full rounded-full overflow-hidden bg-surface2 ${grande ? "h-3" : "h-2"}`} role="img" aria-label="Distribuição dos alunos por zona">
        {HR_ZONES.map((z) => {
          const n = ativos.filter((p) => p.zona?.zone === z.zone).length;
          return n ? <div key={z.zone} style={{ width: `${(n / total) * 100}%`, background: z.color }} className="transition-all duration-700" /> : null;
        })}
      </div>
      <div className="flex flex-wrap gap-1.5 mt-2.5">
        {HR_ZONES.map((z) => {
          const n = ativos.filter((p) => p.zona?.zone === z.zone).length;
          return (
            <span key={z.zone} className={`font-bold rounded-full ${grande ? "text-[0.9375rem] px-3.5 py-1.5" : "text-[0.75rem] px-2.5 py-1"}`} style={{ color: z.color, background: suave(z.color, 14), opacity: n ? 1 : 0.4 }}>
              Z{z.zone} · {n}
            </span>
          );
        })}
        <span className={`font-bold rounded-full bg-surface2 text-muted ${grande ? "text-[0.9375rem] px-3.5 py-1.5" : "text-[0.75rem] px-2.5 py-1"}`}>Sem sinal · {lista.length - ativos.length}</span>
      </div>
    </div>
  );
}

// Energia da turma: a soma dos pontos de todos, com marcos coletivos para bater.
export function EnergiaTurma({ pontos, grande = false }) {
  const m = marcoDaTurma(pontos);
  return (
    <div className="rounded-[22px] border border-[#FF7A45]/40 overflow-hidden relative" style={{ background: "linear-gradient(135deg, rgb(255 122 69 / 0.20), rgb(var(--c-surface)) 70%)" }}>
      <div className={grande ? "p-6" : "p-4"}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 font-display font-bold" style={{ color: "#FF9A6C", fontSize: grande ? "1.25rem" : "0.9375rem" }}>
            <IconFlame size={grande ? 24 : 18} /> Energia da turma
          </div>
          <span className={`font-extrabold rounded-full px-3 py-1 ${grande ? "text-[1rem]" : "text-[0.6875rem]"}`} style={{ background: "rgb(255 122 69 / 0.18)", color: "#FFB089" }}>
            {m.atual ? m.atual.nome : "Esquentando"}
          </span>
        </div>
        <div className="flex items-end gap-2 mt-2">
          <span className="font-num leading-none text-ink" style={{ fontSize: grande ? 84 : 46 }}>{pontos}</span>
          <span className={`text-muted font-semibold mb-1.5 ${grande ? "text-[1.125rem]" : "text-[0.8125rem]"}`}>pontos de esforço</span>
        </div>
        <div className={`relative w-full rounded-full overflow-hidden bg-surface2 mt-3 ${grande ? "h-4" : "h-2.5"}`} role="progressbar" aria-valuenow={Math.round(m.pct)} aria-valuemin={0} aria-valuemax={100} aria-label="Progresso para o próximo marco da turma">
          <div className="h-full rounded-full transition-all duration-700 relative overflow-hidden" style={{ width: `${m.pct}%`, background: "linear-gradient(90deg, #FF7A45, #FFD23F)" }}>
            <div className="absolute inset-0 brilho-xp" />
          </div>
        </div>
        <div className={`flex items-center justify-between mt-2 text-muted font-semibold ${grande ? "text-[1rem]" : "text-[0.75rem]"}`}>
          <span>{m.proximo ? `Faltam ${m.proximo.pts - pontos} pts para “${m.proximo.nome}”` : "Todos os marcos conquistados"}</span>
          <span className="inline-flex gap-1" aria-hidden="true">
            {MARCOS_TURMA.map((x) => (
              <span key={x.pts} className="w-2 h-2 rounded-full" style={{ background: pontos >= x.pts ? "#FFD23F" : "rgb(var(--c-line))" }} />
            ))}
          </span>
        </div>
      </div>
    </div>
  );
}

// Pódio com os três primeiros: segundo, primeiro e terceiro lado a lado, com degraus de alturas diferentes.
export function Podio({ ranking, grande = false }) {
  const por = (n) => ranking.find((r) => r.posicao === n) || null;
  const colunas = [
    { r: por(2), n: 2, alt: 62 },
    { r: por(1), n: 1, alt: 92 },
    { r: por(3), n: 3, alt: 44 },
  ];
  if (!ranking.length) return null;
  return (
    <div className="flex items-end justify-center gap-2.5" role="list" aria-label="Pódio da aula">
      {colunas.map(({ r, n, alt }) => (
        <div key={n} role="listitem" className="flex-1 min-w-0 flex flex-col items-center sobe" style={{ animationDelay: `${(4 - n) * 0.12}s`, maxWidth: grande ? 220 : 120 }}>
          {r ? (
            <>
              {n === 1 && <IconTrophy size={grande ? 34 : 24} color={MEDALHAS[1]} />}
              <Avatar initials={iniciaisDe(r.nome)} src={r.fotoUrl} size={n === 1 ? (grande ? 84 : 58) : grande ? 68 : 46} color={MEDALHAS[n]} />
              <div className={`font-bold truncate w-full text-center mt-1.5 ${grande ? "text-[1.125rem]" : "text-[0.75rem]"}`}>{primeiroNome(r.nome)}</div>
              <div className={`font-extrabold text-greenText ${grande ? "text-[1rem]" : "text-[0.6875rem]"}`}>{r.xp} XP</div>
            </>
          ) : (
            <div style={{ height: grande ? 90 : 60 }} />
          )}
          <div
            className="w-full rounded-t-2xl mt-2 flex items-start justify-center pt-1.5 font-num"
            style={{ height: alt * (grande ? 1.6 : 1), background: `linear-gradient(180deg, ${MEDALHAS[n]}, ${suave(MEDALHAS[n], 45)})`, color: "#1b1400", fontSize: grande ? 34 : 22, opacity: r ? 1 : 0.25 }}
          >
            {n}
          </div>
        </div>
      ))}
    </div>
  );
}

// Linha do ranking final de uma aula.
export function LinhaRanking({ r }) {
  return (
    <li className="flex items-center gap-3 rounded-2xl bg-surface2/70 border border-line/60 px-3 py-2.5">
      <MedalhaPosicao posicao={r.posicao} size={28} />
      <Avatar initials={iniciaisDe(r.nome)} src={r.fotoUrl} size={36} />
      <div className="flex-1 min-w-0">
        <div className="font-bold text-[0.875rem] truncate">{r.nome}</div>
        <div className="text-[0.6875rem] text-muted truncate">
          {r.calorias || 0} kcal · {Math.round((r.duracaoSeg || 0) / 60)} min{r.mediaBpm ? ` · ${r.mediaBpm} bpm médio` : ""}
        </div>
        {r.zonasSeg && <div className="mt-1.5"><ZonasBarra zonasSeg={r.zonasSeg} altura={5} /></div>}
        {r.meta && <div className="mt-1.5"><ChipMeta meta={r.meta} /></div>}
      </div>
      <div className="text-right flex-shrink-0">
        <div className="font-num text-[1.375rem] leading-none text-greenText">{r.xp}</div>
        <div className="text-[0.625rem] font-bold text-muted">XP</div>
      </div>
    </li>
  );
}
