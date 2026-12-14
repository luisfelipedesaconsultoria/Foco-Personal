import React, { useEffect, useRef, useState } from "react";
import { Avatar, Confete } from "../ui";
import { ZonasBarra } from "../HistoricoCardio";
import { HR_ZONES } from "../../lib/calorieCalc";
import { MEDALHAS } from "../../lib/gamificacao";
import { suave } from "../../lib/tema";
import { ChipMeta } from "./MetaUI";
import TextoAjustado from "../TextoAjustado";
import { IconTrophy } from "../../icons";

// Os cartões do aluno ao vivo e a energia da turma moraram aqui: agora estão em ./CardsAula.
export const iniciaisDe = (nome) => String(nome || "").trim().split(/\s+/).slice(0, 2).map((p) => p[0]).join("").toUpperCase() || "?";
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
      <div className={`text-muted font-semibold mt-1 break-words ${grande ? "text-[0.8125rem]" : "text-[0.6875rem]"}`}>{rotulo}</div>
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
      <div className={`flex flex-nowrap items-stretch ${grande ? "gap-2 mt-3" : "gap-1 mt-2"}`}>
        {HR_ZONES.map((z) => {
          const n = ativos.filter((p) => p.zona?.zone === z.zone).length;
          return (
            <span key={z.zone} className={`flex-1 min-w-0 text-center whitespace-nowrap font-bold rounded-full flex items-center justify-center ${grande ? "px-2 py-1.5" : "px-1 py-1"}`} style={{ color: z.color, background: suave(z.color, 14), opacity: n ? 1 : 0.4, fontSize: grande ? "clamp(0.8125rem, 1.5vw, 1.0625rem)" : "0.6875rem" }}>
              Z{z.zone}·{n}
            </span>
          );
        })}
        <span className={`flex-[2] min-w-0 text-center font-bold rounded-full bg-surface2 text-muted flex items-center justify-center ${grande ? "px-2 py-1.5" : "px-1 py-1"}`}>
          <TextoAjustado textos={[`Sem sinal·${lista.length - ativos.length}`, `S/ sinal·${lista.length - ativos.length}`, `S/S·${lista.length - ativos.length}`]} max={grande ? 17 : 11} min={8.5} className="text-center w-full" />
        </span>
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
              <TextoAjustado textos={[primeiroNome(r.nome), iniciaisDe(r.nome)]} max={grande ? 18 : 12} min={9} className="font-bold w-full text-center mt-1.5" />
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
        <div className="font-bold text-[0.875rem] break-words">{r.nome}</div>
        <div className="text-[0.6875rem] text-muted break-words">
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
