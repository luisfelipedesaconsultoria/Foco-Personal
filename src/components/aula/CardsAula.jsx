import React from "react";
import { Avatar, ProgressRing } from "../ui";
import { ZonasBarra } from "../HistoricoCardio";
import { LIMITE_ALERTA, mmss } from "../../lib/aoVivo";
import { marcosDaTurma, marcoDaTurma } from "../../lib/gamificacao";
import { avaliarMeta, rotuloMeta, META_XP, TIPOS_META } from "../../lib/metas";
import { suave } from "../../lib/tema";
import { MetaDestaque } from "./MetaUI";
import TextoAjustado, { variantesDoNome } from "../TextoAjustado";
import { MedalhaPosicao, COR_SEM_LEITURA, iniciaisDe, primeiroNome } from "./AulaUI";
import { IconFlame, IconBolt, IconBattery, IconTrophy, IconCheck } from "../../icons";

const OURO = "#FFD23F";

// Três tamanhos do cartão do aluno ao vivo: "p" (vários lado a lado), "m" (poucos alunos, ocupa a altura da tela) e "g" (um aluno
// no telão grande). Os números de frequência cardíaca e da meta são o centro do cartão e crescem junto com a tela.
const TAM = {
  p: { anel: 42, traco: 4, avatar: 30, medalha: 18, nome: "0.8125rem", zona: "0.6875rem", fc: "2.875rem", rot: "0.6875rem", pad: "p-3", num: "1.5rem", rodape: "0.6875rem", icone: 11, barra: 6, meta: "p" },
  m: { anel: 58, traco: 5, avatar: 44, medalha: 22, nome: "1.0625rem", zona: "0.8125rem", fc: "clamp(3.75rem, 13vh, 8.5rem)", rot: "0.8125rem", pad: "p-4", num: "clamp(1.875rem, 5.5vh, 3.25rem)", rodape: "0.875rem", icone: 14, barra: 10, meta: "m" },
  g: { anel: 92, traco: 7, avatar: 70, medalha: 34, nome: "1.5rem", zona: "0.9375rem", fc: "clamp(4.5rem, 15vh, 10rem)", rot: "1rem", pad: "p-5", num: "clamp(2.25rem, 7vh, 4rem)", rodape: "1.0625rem", icone: 17, barra: 12, meta: "g" },
};

// Cartão de um participante da aula (ou de um bracelete no treino): anel com a % da FC máxima, zona, BPM pulsando no ritmo real
// em tamanho grande, tempo em cada zona, a META em destaque (ou calorias e pontos, se não há meta), XP e bateria.
export function CardParticipante({ p, grande = false, denso = false, acao, mostrarPosicao = true, meta = null, tamanho, preencher = false }) {
  const tam = tamanho || (denso ? "p" : grande ? "g" : "m");
  const t = TAM[tam];
  const pequeno = tam === "p";
  const cor = p.alerta ? "#FF3B3B" : p.zona?.color || COR_SEM_LEITURA;
  // Texto na cor da zona, puxado um pouco para a cor do texto do tema: verde-claro e laranja continuam legíveis no tema claro.
  const corTxt = p.alerta ? cor : `color-mix(in srgb, ${cor} 70%, rgb(var(--c-ink)))`;
  const batida = p.bpm && !p.semSinal ? { animationDuration: `${Math.max(0.35, 60 / p.bpm)}s` } : undefined;
  const av = meta ? avaliarMeta(meta, { calorias: p.calorias, zonasSeg: p.zonasSeg }) : null;
  const medido = { calorias: p.calorias, zonasSeg: p.zonasSeg };
  const borda = p.alerta ? "#FF3B3B" : av?.atingida ? OURO : suave(cor, p.semSinal ? 40 : 50);

  return (
    <div
      data-testid="card-aluno"
      data-tamanho={tam}
      data-meta-batida={av?.atingida ? "sim" : undefined}
      className={`relative rounded-[22px] border overflow-hidden ${pequeno || preencher ? "h-full" : ""} ${p.alerta ? "animate-pulse" : ""}`}
      style={{
        borderColor: borda,
        background: `linear-gradient(135deg, ${suave(cor, p.semSinal ? 24 : 20)}, rgb(var(--c-surface)) 68%)`,
        boxShadow: av?.atingida ? `0 10px 30px -14px ${OURO}` : p.semSinal ? undefined : `0 10px 30px -16px ${cor}`,
      }}
    >
      <div className={`${t.pad} h-full flex flex-col`}>
        <div className="flex items-center gap-2.5">
          <div className="relative flex-shrink-0">
            <ProgressRing pct={p.semSinal ? 0 : Math.min(100, p.pct * 100)} size={t.anel} stroke={t.traco} color={cor}>
              <Avatar initials={p.iniciais || iniciaisDe(p.nome)} src={p.fotoUrl} color={cor} size={t.avatar} />
            </ProgressRing>
            {mostrarPosicao && p.posicao ? <MedalhaPosicao posicao={p.posicao} size={t.medalha} className="absolute -bottom-1 -left-1" /> : null}
          </div>
          <div className="min-w-0 flex-1">
            <TextoAjustado textos={variantesDoNome(p.nome)} max={t.nome} min={10} className="font-display font-bold" />
            {p.semSinal ? (
              <div className="text-muted leading-tight mt-0.5" style={{ fontSize: t.zona }}>
                {p.status === "reconnecting" ? (pequeno ? "Reconectando…" : "Reconectando o bracelete…") : p.erro || (p.aguardando ? (pequeno ? "Sem leitura ainda" : "Aguardando a primeira leitura…") : "Sem sinal")}
              </div>
            ) : (
              <TextoAjustado textos={[`Z${p.zona.zone} · ${p.zona.label}`, `Z${p.zona.zone}`]} max={t.zona} min={9} className="font-extrabold mt-0.5" style={{ color: corTxt }} />
            )}
          </div>
          {av?.atingida && (
            <span data-testid="selo-meta-batida" className="pop flex-shrink-0 rounded-full inline-flex items-center justify-center" style={{ width: t.medalha + 6, height: t.medalha + 6, background: OURO, color: "#1b1400" }} aria-label="Meta batida" title="Meta batida">
              <IconTrophy size={t.medalha - 6} />
            </span>
          )}
        </div>

        {/* A frequência cardíaca é o número principal do cartão. */}
        <div className={`flex justify-between gap-2 mt-2 ${preencher ? "flex-1 items-center" : "items-end"}`}>
          <div className={`font-num leading-[0.95] tabular-nums ${p.semSinal ? "" : "batida"}`} style={{ color: corTxt, fontSize: t.fc, ...batida }}>
            {p.semSinal ? "--" : p.bpm}
          </div>
          <div className="text-right text-muted font-semibold leading-tight flex-shrink-0 pb-0.5" style={{ fontSize: t.rot }}>
            <div>{pequeno ? `bpm${!p.semSinal ? ` · ${Math.round(p.pct * 100)}%` : ""}` : "bpm"}</div>
            {!pequeno && !p.semSinal && <div className="font-bold" style={{ color: corTxt }}>{Math.round(p.pct * 100)}% da FC máx.</div>}
            <div className="tabular-nums">{mmss(p.elapsedSec)}</div>
          </div>
        </div>
        {p.alerta && (
          <div className="font-extrabold text-[#FF3B3B] mt-1 leading-tight" style={{ fontSize: t.rot }}>
            {pequeno ? `Acima de ${Math.round(LIMITE_ALERTA * 100)}% da FC máx.` : `FC acima de ${Math.round(LIMITE_ALERTA * 100)}% da máxima: reduza a intensidade`}
          </div>
        )}
        <div className="mt-2"><ZonasBarra zonasSeg={p.zonasSeg} altura={t.barra} /></div>

        {/* A meta escolhida, em destaque; sem meta, calorias e pontos de esforço. */}
        {meta ? (
          <MetaDestaque meta={meta} medido={medido} tamanho={t.meta} />
        ) : (
          <div className="grid grid-cols-2 gap-2 mt-2.5" data-testid="numeros-sem-meta">
            <div className="rounded-2xl px-2.5 py-1.5 min-w-0" style={{ background: suave("#FF7A45", 12) }}>
              <div className="font-num leading-none tabular-nums text-ink" style={{ fontSize: t.num }}>{p.calorias || 0}</div>
              <div className="inline-flex items-center gap-1 font-bold mt-0.5" style={{ fontSize: t.rodape, color: "#FF9A6C" }}><IconFlame size={t.icone} /> kcal</div>
            </div>
            <div className="rounded-2xl px-2.5 py-1.5 min-w-0" style={{ background: suave("#FFB020", 12) }}>
              <div className="font-num leading-none tabular-nums text-ink" style={{ fontSize: t.num }}>{p.pontos}</div>
              <TextoAjustado textos={["pts de esforço", "pts"]} max={t.rodape} min={9} className="font-bold mt-0.5" style={{ color: "#FFC24D" }} />
            </div>
          </div>
        )}

        <div className="flex items-center justify-between gap-2 mt-2.5 font-semibold" style={{ fontSize: t.rodape }}>
          {meta && meta.tipo !== "pontos" && (
            <span className="inline-flex items-center gap-1 whitespace-nowrap" style={{ color: "#FF7A45" }}>
              <IconFlame size={t.icone} /> <b className="text-ink">{p.pontos}</b> <span className="text-muted">pts</span>
            </span>
          )}
          {meta && meta.tipo !== "calorias" && <span className="text-muted whitespace-nowrap"><b className="text-ink">{p.calorias || 0}</b> kcal</span>}
          <span className="inline-flex items-center gap-1 text-greenText">
            <IconBolt size={t.icone} /> <b>{p.xp}</b> <span className="text-muted">XP</span>
          </span>
          {p.bateria != null && (
            <span className="inline-flex items-center gap-1 text-muted">
              <IconBattery size={t.icone} /> {p.bateria}%
            </span>
          )}
        </div>
        {acao && <div className="mt-auto pt-2"><div className="mt-1 pt-1 border-t border-line/50 flex items-center justify-end flex-wrap gap-x-4">{acao}</div></div>}
      </div>
    </div>
  );
}

// Energia da turma: a soma dos pontos de todos, com marcos coletivos para bater. A régua acompanha o tamanho da turma
// (ver marcosDaTurma): com poucos alunos os marcos vêm perto. `config` é o ajuste do personal (automático ou o total que ele digitou).
// Três tamanhos: normal (tela do personal), compacto (celular no telão, em pé ou deitado) e grande (TV e telas largas;
// cresce com a tela, mas nunca passa de um teto, para não virar um bloco desproporcional).
export function EnergiaTurma({ pontos, presentes = 0, config, grande = false, compacto = false, onAjustar }) {
  const marcos = marcosDaTurma(presentes, config);
  const m = marcoDaTurma(pontos, marcos);
  const pequeno = compacto && !grande;
  const n = Math.max(1, presentes);
  return (
    <div data-testid="energia-turma" data-completa={m.completa ? "sim" : undefined} className="rounded-[22px] border overflow-hidden relative" style={{ borderColor: m.completa ? suave(OURO, 70) : "rgb(255 122 69 / 0.4)", background: "linear-gradient(135deg, rgb(255 122 69 / 0.20), rgb(var(--c-surface)) 70%)" }}>
      <div className={grande ? "p-5" : pequeno ? "px-3 py-2.5" : "px-3.5 py-3"}>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 font-display font-bold min-w-0 flex-1" style={{ color: "#FF9A6C", fontSize: grande ? "clamp(1rem, 1.8vw, 1.25rem)" : pequeno ? "0.8125rem" : "0.875rem" }}>
            <IconFlame size={grande ? 22 : pequeno ? 14 : 16} /> <span className="flex-1 min-w-0"><TextoAjustado textos={["Energia da turma", "Energia"]} max={grande ? 20 : pequeno ? 13 : 14} min={10} /></span>
          </div>
          <span data-testid="marco-da-turma" className={`font-extrabold rounded-full flex-shrink-0 ${grande ? "text-[0.9375rem] px-3 py-1" : "text-[0.625rem] px-2.5 py-0.5"}`} style={{ background: m.completa ? suave(OURO, 24) : "rgb(255 122 69 / 0.18)", color: m.completa ? OURO : "#FFB089" }}>
            {m.atual ? m.atual.nome : "Esquentando"}
          </span>
        </div>
        <div className="flex items-end gap-2 mt-1 min-w-0">
          <span className="font-num leading-none text-ink" style={{ fontSize: grande ? "clamp(44px, min(6vw, 11vh), 76px)" : pequeno ? 28 : 34 }}>{pontos}</span>
          <span className="flex-1 min-w-0 mb-0.5"><TextoAjustado textos={[`de ${m.total} pontos de esforço`, `de ${m.total} pts`, `/ ${m.total}`]} max={grande ? 16 : 12} min={9} className="text-muted font-semibold" /></span>
        </div>
        <div className={`relative w-full rounded-full overflow-hidden bg-surface2 ${grande ? "h-3.5 mt-3" : "h-2.5 mt-2"}`} role="progressbar" aria-valuenow={Math.round(m.pctTotal)} aria-valuemin={0} aria-valuemax={100} aria-label="Progresso da energia da turma">
          <div className="h-full rounded-full transition-all duration-700 relative overflow-hidden" style={{ width: `${m.pctTotal}%`, background: m.completa ? "linear-gradient(90deg, #FFB020, #FFD23F)" : "linear-gradient(90deg, #FF7A45, #FFD23F)" }}>
            <div className="absolute inset-0 brilho-xp" />
          </div>
          {marcos.slice(0, -1).map((x) => (
            <span key={x.pts} aria-hidden="true" className="absolute top-0 bottom-0 w-px" style={{ left: `${(x.pts / m.total) * 100}%`, background: "rgb(var(--c-bg) / 0.6)" }} />
          ))}
        </div>
        <div className={`flex items-center justify-between gap-2 text-muted font-semibold ${grande ? "mt-2.5 text-[0.9375rem]" : "mt-1.5 text-[0.6875rem]"}`}>
          <span data-testid="proximo-marco">{m.proximo ? `Faltam ${m.proximo.pts - pontos} pts para “${m.proximo.nome}”` : "Todos os marcos conquistados"}</span>
          <span className="inline-flex gap-1" aria-hidden="true">
            {marcos.map((x) => (
              <span key={x.pts} className="w-2 h-2 rounded-full" style={{ background: pontos >= x.pts ? OURO : "rgb(var(--c-line))" }} />
            ))}
          </span>
        </div>
        {(onAjustar || grande) && (
          <div className={`flex items-center justify-between gap-2 text-muted ${grande ? "mt-2 text-[0.875rem]" : "mt-1 text-[0.6875rem]"}`}>
            <span data-testid="regua-da-turma">Régua: {m.total} pts para {n} {n === 1 ? "aluno" : "alunos"}{config?.modo === "manual" ? " (ajustada)" : ""}</span>
            {onAjustar && (
              <button type="button" onClick={onAjustar} data-testid="ajustar-energia" className="min-h-[36px] px-1 font-extrabold text-greenText">Ajustar</button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// Calorias de todos juntos (aula, ou cardio/treino com mais de um aluno medindo): o total em destaque e quanto cada um fez.
export function CaloriasTotais({ lista, rotulo = "Calorias de todos", grande = false, compacto = false }) {
  const total = Math.round(lista.reduce((t, p) => t + (Number(p.calorias) || 0), 0));
  const n = lista.length;
  const pequeno = compacto && !grande;
  return (
    <div data-testid="calorias-totais" className="rounded-[22px] border overflow-hidden" style={{ borderColor: "rgb(255 122 69 / 0.4)", background: "linear-gradient(135deg, rgb(255 122 69 / 0.14), rgb(var(--c-surface)) 70%)" }}>
      <div className={`flex items-center justify-between gap-3 ${grande ? "p-5" : pequeno ? "px-3 py-2.5" : "px-3.5 py-3"}`}>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 font-display font-bold" style={{ color: "#FF9A6C" }}><IconFlame size={grande ? 22 : 15} /> <span className="flex-1 min-w-0"><TextoAjustado textos={[rotulo, "Calorias", "Kcal"]} max={grande ? 20 : pequeno ? 13 : 14} min={10} /></span></div>
          <div className={`text-muted font-semibold mt-0.5 ${grande ? "text-[1rem]" : "text-[0.6875rem]"}`}>{n} {n === 1 ? "aluno" : "alunos"}{n > 1 ? ` · média de ${Math.round(total / n)} kcal` : ""}</div>
        </div>
        <div className="flex items-end gap-1.5 flex-shrink-0">
          <span data-testid="calorias-total-valor" className="font-num leading-none tabular-nums text-ink" style={{ fontSize: grande ? "clamp(2.75rem, min(5vw, 9vh), 4.75rem)" : pequeno ? 28 : 34 }}>{total}</span>
          <span className={`text-muted font-bold mb-0.5 ${grande ? "text-[1.125rem]" : "text-[0.75rem]"}`}>kcal</span>
        </div>
      </div>
    </div>
  );
}

// Meta da aula na turma toda: uma barra por aluno (ouro quando bateu) e quantos já bateram. Quando todos batem, a turma completa a meta.
export function PlacarMetas({ participantes, meta, grande = false, compacto = false }) {
  if (!meta || !participantes?.length) return null;
  const itens = participantes.map((p) => ({ id: p.id, nome: p.nome, iniciais: p.iniciais || iniciaisDe(p.nome), av: avaliarMeta(meta, { calorias: p.calorias, zonasSeg: p.zonasSeg }) }));
  const bateram = itens.filter((i) => i.av.atingida).length;
  const todos = bateram === itens.length;
  const pequeno = compacto && !grande;
  return (
    <div data-testid="placar-metas" data-completa={todos ? "sim" : undefined} className="rounded-[22px] border overflow-hidden" style={{ borderColor: todos ? suave(OURO, 70) : suave(OURO, 30), background: `linear-gradient(135deg, ${suave(OURO, todos ? 20 : 10)}, rgb(var(--c-surface)) 70%)` }}>
      <div className={grande ? "p-5" : pequeno ? "px-3 py-2.5" : "px-3.5 py-3"}>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 font-display font-bold min-w-0 flex-1" style={{ color: OURO, fontSize: grande ? "clamp(1rem, 1.8vw, 1.25rem)" : pequeno ? "0.8125rem" : "0.875rem" }}>
            {todos ? <IconCheck size={grande ? 22 : 15} /> : <IconTrophy size={grande ? 22 : pequeno ? 14 : 16} />}
            <span className="flex-1 min-w-0"><TextoAjustado textos={[`Meta da aula · ${rotuloMeta(meta)}`, `Meta · ${rotuloMeta(meta)}`, `Meta · ${meta.alvo} ${TIPOS_META[meta.tipo].unidade}`, "Meta"]} max={grande ? 20 : pequeno ? 13 : 14} min={10} /></span>
          </div>
          <span data-testid="metas-batidas" className={`font-num tabular-nums flex-shrink-0 ${grande ? "text-[1.5rem]" : "text-[1.0625rem]"}`} style={{ color: todos ? OURO : undefined }}>{bateram}/{itens.length}</span>
        </div>
        <div className={`grid gap-1.5 ${grande ? "mt-3" : "mt-2"}`} style={{ gridTemplateColumns: `repeat(${Math.min(itens.length, grande ? 10 : 6)}, minmax(0, 1fr))` }}>
          {itens.map((i) => (
            <div key={i.id} className="min-w-0" title={`${i.nome}: ${i.av.pct}%`}>
              <div className="rounded-full overflow-hidden bg-surface2" style={{ height: grande ? 12 : 7 }}>
                <div className="h-full rounded-full transition-all duration-700" style={{ width: `${i.av.pct}%`, background: i.av.atingida ? "linear-gradient(90deg, #FFB020, #FFD23F)" : "rgb(var(--c-marca))" }} />
              </div>
              <TextoAjustado textos={[String(i.nome).trim().split(/\s+/)[0], i.iniciais]} max={grande ? 13 : 10} min={8.5} className="text-center font-bold mt-0.5" style={{ color: i.av.atingida ? OURO : "rgb(var(--c-muted))" }} />
            </div>
          ))}
        </div>
        <div className={`font-semibold mt-1.5 ${grande ? "text-[0.9375rem]" : "text-[0.6875rem]"}`} style={{ color: todos ? OURO : "rgb(var(--c-muted))" }}>
          {todos ? `Turma completa! Todos bateram a meta · +${META_XP} XP cada` : bateram ? `${bateram} ${bateram === 1 ? "aluno já bateu" : "alunos já bateram"} a meta. Falta${itens.length - bateram === 1 ? "" : "m"} ${itens.length - bateram}.` : "Ninguém bateu a meta ainda."}
        </div>
      </div>
    </div>
  );
}

// Faixa de comemoração: aparece no alto da tela quando alguém bate a meta ou a turma passa de um marco, e some sozinha.
export function FaixaCelebracao({ eventos }) {
  if (!eventos?.length) return null;
  return (
    <div className="fixed z-[90] left-1/2 -translate-x-1/2 w-[calc(100%-24px)] max-w-[420px] top-[calc(0.75rem+env(safe-area-inset-top))] space-y-2 pointer-events-none" role="status" aria-live="polite" data-testid="celebracoes">
      {eventos.map((e) => (
        <div key={e.id} data-testid={`celebracao-${e.tipo}`} className="celebra rounded-2xl border px-4 py-2.5 flex items-center gap-3 shadow-card backdrop-blur-xl" style={{ borderColor: suave(OURO, 70), background: `linear-gradient(135deg, ${suave(OURO, 28)}, rgb(var(--c-surface) / 0.96) 72%)` }}>
          <span className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: OURO, color: "#1b1400" }}>{e.tipo === "turma" ? <IconFlame size={19} /> : <IconTrophy size={19} />}</span>
          <div className="min-w-0">
            <div className="font-display font-bold text-[0.9375rem] leading-tight">{e.titulo}</div>
            {e.texto && <div className="text-[0.75rem] text-muted leading-tight">{e.texto}</div>}
          </div>
        </div>
      ))}
    </div>
  );
}

export { primeiroNome };
