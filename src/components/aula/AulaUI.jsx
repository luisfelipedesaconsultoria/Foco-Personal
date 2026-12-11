import React, { useEffect, useRef, useState } from "react";
import { Avatar, ProgressRing, Confete } from "../ui";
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
export function CardParticipante({ p, grande = false, denso = false, acao, mostrarPosicao = true, meta = null }) {
  if (denso) return <CardDenso p={p} acao={acao} mostrarPosicao={mostrarPosicao} meta={meta} />;
  const cor =p.alerta ? "#FF3B3B" : p.zona?.color || COR_SEM_LEITURA;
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

// Versão compacta: vários alunos lado a lado na mesma tela, para o personal ver a turma toda sem rolar.
function CardDenso({ p, acao, mostrarPosicao, meta }) {
  const cor = p.alerta ? "#FF3B3B" : p.zona?.color || COR_SEM_LEITURA;
  const corTxt = p.alerta ? cor : `color-mix(in srgb, ${cor} 70%, rgb(var(--c-ink)))`;
  const batida = p.bpm && !p.semSinal ? { animationDuration: `${Math.max(0.35, 60 / p.bpm)}s` } : undefined;
  return (
    <div
      data-testid="card-aluno"
      className={`relative rounded-[20px] border overflow-hidden h-full ${p.alerta ? "animate-pulse" : ""}`}
      style={{
        borderColor: p.alerta ? "#FF3B3B" : suave(cor, p.semSinal ? 40 : 50),
        background: `linear-gradient(135deg, ${suave(cor, p.semSinal ? 24 : 20)}, rgb(var(--c-surface)) 68%)`,
        boxShadow: p.semSinal ? undefined : `0 10px 30px -16px ${cor}`,
      }}
    >
      <div className="p-3 h-full flex flex-col">
        <div className="flex items-center gap-2">
          <div className="relative flex-shrink-0">
            <ProgressRing pct={p.semSinal ? 0 : Math.min(100, p.pct * 100)} size={46} stroke={4} color={cor}>
              <Avatar initials={p.iniciais || iniciaisDe(p.nome)} src={p.fotoUrl} color={cor} size={34} />
            </ProgressRing>
            {mostrarPosicao && p.posicao ? <MedalhaPosicao posicao={p.posicao} size={19} className="absolute -bottom-1 -left-1" /> : null}
          </div>
          <div className="min-w-0 flex-1">
            <div className="font-display font-bold text-[0.8125rem] leading-tight truncate">{p.nome}</div>
            {p.semSinal ? (
              <div className="text-muted text-[0.6875rem] leading-tight mt-0.5">
                {p.status === "reconnecting" ? "Reconectando…" : p.erro || (p.aguardando ? "Sem leitura ainda" : "Sem sinal")}
              </div>
            ) : (
              <div className="text-[0.6875rem] font-extrabold leading-tight mt-0.5 truncate" style={{ color: corTxt }}>
                Z{p.zona.zone} · {p.zona.label}
              </div>
            )}
          </div>
        </div>
        <div className="flex items-end justify-between mt-2">
          <div className={`font-num leading-none text-[2.25rem] ${p.semSinal ? "" : "batida"}`} style={{ color: corTxt, ...batida }}>{p.semSinal ? "--" : p.bpm}</div>
          <div className="text-right text-[0.6875rem] text-muted font-semibold leading-tight">
            <div>bpm{!p.semSinal ? ` · ${Math.round(p.pct * 100)}%` : ""}</div>
            <div className="tabular-nums">{mmss(p.elapsedSec)}</div>
          </div>
        </div>
        {p.alerta && <div className="font-extrabold text-[#FF3B3B] text-[0.6875rem] mt-1 leading-tight">Acima de {Math.round(LIMITE_ALERTA * 100)}% da FC máx.</div>}
        <div className="mt-2"><ZonasBarra zonasSeg={p.zonasSeg} altura={6} /></div>
        {meta && <MetaProgresso meta={meta} medido={{ calorias: p.calorias, zonasSeg: p.zonasSeg }} compacto />}
        <div className="flex items-center justify-between gap-1 mt-2 text-[0.6875rem] font-semibold">
          <span className="inline-flex items-center gap-0.5" style={{ color: "#FF7A45" }}><IconFlame size={11} /> <b className="text-ink">{p.pontos}</b></span>
          <span className="text-muted"><b className="text-ink">{p.calorias || 0}</b> kcal</span>
          <span className="inline-flex items-center gap-0.5 text-greenText"><IconBolt size={11} /> <b>{p.xp}</b></span>
          {p.bateria != null && <span className="inline-flex items-center gap-0.5 text-muted"><IconBattery size={11} /> {p.bateria}%</span>}
        </div>
        {acao && <div className="mt-auto pt-2"><div className="mt-1 pt-1 border-t border-line/50 flex items-center justify-end flex-wrap gap-x-3">{acao}</div></div>}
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
      {/* Sempre em uma linha só: as seis etiquetas dividem a largura e encolhem junto com a tela. */}
      <div className={`flex flex-nowrap items-center ${grande ? "gap-2 mt-3" : "gap-1 mt-2"}`}>
        {HR_ZONES.map((z) => {
          const n = ativos.filter((p) => p.zona?.zone === z.zone).length;
          return (
            <span key={z.zone} className={`flex-1 min-w-0 text-center whitespace-nowrap font-bold rounded-full ${grande ? "px-2 py-1.5" : "px-1 py-1"}`} style={{ color: z.color, background: suave(z.color, 14), opacity: n ? 1 : 0.4, fontSize: grande ? "clamp(0.8125rem, 1.5vw, 1.0625rem)" : "0.6875rem" }}>
              Z{z.zone}·{n}
            </span>
          );
        })}
        <span className={`flex-[2] min-w-0 text-center whitespace-nowrap truncate font-bold rounded-full bg-surface2 text-muted ${grande ? "px-2 py-1.5" : "px-1 py-1"}`} style={{ fontSize: grande ? "clamp(0.8125rem, 1.5vw, 1.0625rem)" : "0.6875rem" }}>
          Sem sinal·{lista.length - ativos.length}
        </span>
      </div>
    </div>
  );
}

// Energia da turma: a soma dos pontos de todos, com marcos coletivos para bater.
// Três tamanhos: normal (tela do personal), compacto (celular no telão, em pé ou deitado) e grande (TV e telas largas;
// cresce com a tela, mas nunca passa de um teto, para não virar um bloco desproporcional).
export function EnergiaTurma({ pontos, grande = false, compacto = false }) {
  const m = marcoDaTurma(pontos);
  const pequeno = compacto && !grande;
  return (
    <div className="rounded-[22px] border border-[#FF7A45]/40 overflow-hidden relative" style={{ background: "linear-gradient(135deg, rgb(255 122 69 / 0.20), rgb(var(--c-surface)) 70%)" }}>
      <div className={grande ? "p-5" : pequeno ? "px-3 py-2.5" : "px-3.5 py-3"}>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 font-display font-bold min-w-0" style={{ color: "#FF9A6C", fontSize: grande ? "clamp(1rem, 1.8vw, 1.25rem)" : pequeno ? "0.8125rem" : "0.875rem" }}>
            <IconFlame size={grande ? 22 : pequeno ? 14 : 16} /> <span className="truncate">Energia da turma</span>
          </div>
          <span className={`font-extrabold rounded-full flex-shrink-0 ${grande ? "text-[0.9375rem] px-3 py-1" : "text-[0.625rem] px-2.5 py-0.5"}`} style={{ background: "rgb(255 122 69 / 0.18)", color: "#FFB089" }}>
            {m.atual ? m.atual.nome : "Esquentando"}
          </span>
        </div>
        <div className="flex items-end gap-2 mt-1">
          <span className="font-num leading-none text-ink" style={{ fontSize: grande ? "clamp(44px, min(6vw, 11vh), 76px)" : pequeno ? 28 : 34 }}>{pontos}</span>
          <span className={`text-muted font-semibold mb-0.5 ${grande ? "text-[1rem]" : "text-[0.75rem]"}`}>pontos de esforço</span>
        </div>
        <div className={`relative w-full rounded-full overflow-hidden bg-surface2 ${grande ? "h-3.5 mt-3" : "h-2 mt-2"}`} role="progressbar" aria-valuenow={Math.round(m.pct)} aria-valuemin={0} aria-valuemax={100} aria-label="Progresso para o próximo marco da turma">
          <div className="h-full rounded-full transition-all duration-700 relative overflow-hidden" style={{ width: `${m.pct}%`, background: "linear-gradient(90deg, #FF7A45, #FFD23F)" }}>
            <div className="absolute inset-0 brilho-xp" />
          </div>
        </div>
        <div className={`flex items-center justify-between gap-2 text-muted font-semibold ${grande ? "mt-2.5 text-[0.9375rem]" : "mt-1.5 text-[0.6875rem]"}`}>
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

// Linha do ranking final de uma aula. `destaque`: o campeão da aula ganha moldura dourada.
export function LinhaRanking({ r, destaque = false }) {
  return (
    <li className="flex items-center gap-3 rounded-2xl border px-3 py-2.5" style={destaque ? { borderColor: suave("#FFD23F", 70), background: `linear-gradient(135deg, ${suave("#FFD23F", 20)}, rgb(var(--c-surface2) / 0.7) 70%)`, boxShadow: `0 10px 28px -14px ${MEDALHAS[1]}` } : { borderColor: "rgb(var(--c-line) / 0.6)", background: "rgb(var(--c-surface2) / 0.7)" }}>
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

// ---------------- Ranking animado (fim da aula) ----------------

const semMovimento = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

// Conta de 0 até o valor, ao longo de `ms`, quando `ativo`.
function useContagem(alvo, ativo, ms = 900) {
  const [v, setV] = useState(ativo ? 0 : alvo);
  useEffect(() => {
    if (!ativo || semMovimento()) {
      setV(alvo);
      return undefined;
    }
    let raf;
    const ini = performance.now();
    const passo = (agora) => {
      const t = Math.min(1, (agora - ini) / ms);
      setV(Math.round(alvo * (1 - Math.pow(1 - t, 3))));
      if (t < 1) raf = requestAnimationFrame(passo);
    };
    raf = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(raf);
  }, [alvo, ativo, ms]);
  return v;
}

function LinhaAnimada({ r, destaque }) {
  const xp = useContagem(r.xp, true, 1000);
  return (
    <div className="sobe" data-testid="linha-ranking">
      <ol><LinhaRanking r={{ ...r, xp }} destaque={destaque} /></ol>
    </div>
  );
}

// Ranking final com suspense: apura, revela do último ao primeiro, e termina com pódio, confete e o destaque da aula.
// Tocar na área pula a animação.
export function RankingAnimado({ ranking }) {
  const n = ranking.length;
  const [revelados, setRevelados] = useState(0); // quantas linhas já apareceram, de baixo para cima
  const [apurando, setApurando] = useState(true);
  const jaTerminou = useRef(false); // o resultado se atualiza sozinho depois: quem já viu a apuração não a vê de novo

  useEffect(() => {
    if (jaTerminou.current) {
      setRevelados(n);
      return undefined;
    }
    setRevelados(0);
    setApurando(true);
    if (!n || semMovimento()) {
      setRevelados(n);
      setApurando(false);
      jaTerminou.current = true;
      return undefined;
    }
    const passo = Math.max(420, Math.min(900, 4200 / n));
    let intervalo;
    const inicio = setTimeout(() => {
      setApurando(false);
      let k = 0;
      intervalo = setInterval(() => {
        k += 1;
        setRevelados(k);
        if (k >= n) {
          clearInterval(intervalo);
          jaTerminou.current = true;
        }
      }, passo);
    }, 1300);
    return () => {
      clearTimeout(inicio);
      clearInterval(intervalo);
    };
  }, [n]);

  const terminou = n > 0 && revelados >= n;
  const campeao = ranking[0];
  const pularAnimacao = () => {
    if (terminou) return;
    jaTerminou.current = true;
    setApurando(false);
    setRevelados(n);
  };

  if (!n) return null;
  return (
    <div data-testid="ranking-animado" onClick={pularAnimacao} className="select-none">
      {terminou && <Confete quantidade={70} />}
      <div className="text-center min-h-[34px]">
        {apurando ? (
          <div data-testid="apurando" className="inline-flex items-center gap-2 font-display font-bold text-[1rem] text-muted">
            <IconTrophy size={20} color={MEDALHAS[1]} /> Apurando o ranking da aula…
          </div>
        ) : terminou ? (
          <div data-testid="campeao-da-aula" className="pop font-display font-bold text-[1.0625rem]" style={{ color: "#FFD23F" }}>
            {primeiroNome(campeao.nome)} foi o destaque da aula · {campeao.xp} XP
          </div>
        ) : (
          <div className="text-[0.8125rem] text-muted font-semibold">Quem fica em {n - revelados}º lugar?</div>
        )}
      </div>

      <div className="mt-3" style={{ minHeight: terminou ? 0 : 150 }}>
        {terminou && <Podio ranking={ranking} />}
      </div>

      <div className="mt-4 space-y-2" aria-label="Ranking completo" role="list">
        {ranking.map((r, i) => {
          const visivel = i >= n - revelados;
          return visivel ? (
            <LinhaAnimada key={r.alunoId} r={r} destaque={terminou && i === 0} />
          ) : (
            <div key={r.alunoId} className="rounded-2xl border border-dashed border-line/60 h-[58px] flex items-center justify-center text-muted font-num text-[1.125rem]" aria-hidden="true">
              {apurando ? "" : "?"}
            </div>
          );
        })}
      </div>
      {!terminou && !apurando && <div className="text-center text-[0.6875rem] text-muted mt-2">Toque para pular a animação.</div>}
    </div>
  );
}
