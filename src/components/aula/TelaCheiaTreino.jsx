import React, { useCallback, useEffect, useRef } from "react";
import { AreaCartoes } from "./TelaoCompacto";
import { COR_SEM_LEITURA, iniciaisDe } from "./AulaUI";
import { HR_ZONES } from "../../lib/calorieCalc";
import { LIMITE_ALERTA, mmss } from "../../lib/aoVivo";
import { manterTelaAcesa } from "../../lib/telaAcesa";
import { suave } from "../../lib/tema";
import TextoAjustado from "../TextoAjustado";
import { IconBattery, IconFlame, IconClose } from "../../icons";

// Tela cheia do treino individual (aluno no cardio dele, ou o bracelete de um aluno no atendimento do personal). É o mesmo
// modelo do telão da aula ao vivo, com uma pessoa só: fundo cheio (nada da página aparece por baixo), cabeçalho com o
// cronômetro grande, placar em blocos e o cartão do telão ocupando todo o espaço que sobra, com a frequência cardíaca e a meta
// em números grandes. Tudo cabe na tela, sem rolagem, em pé ou deitado. Mantém a tela acesa (Wake Lock, ou o vídeo mudo onde
// não existe) e pede tela cheia ao navegador; onde ele não oferece (iPhone), a própria tela cobre tudo. Sai pelo X, pela tecla
// Esc ou ao sair da tela cheia do navegador. Não finaliza nada: o treino segue igual por baixo.

const fundoLaranja = "rgb(255 122 69 / 0.18)";

// Calorias do treino, no mesmo bloco laranja do placar da aula. Só aparece quando o cartão mostra outra meta (esforço ou intensidade) no lugar delas.
function Calorias({ valor }) {
  return (
    <div data-testid="calorias-totais" className="rounded-xl border min-w-0 overflow-hidden flex flex-col justify-between" style={{ borderColor: "rgb(255 122 69 / 0.4)", background: fundoLaranja, padding: "6px 10px", minHeight: 74 }}>
      <div className="flex items-center gap-1 font-display font-bold text-[0.6875rem]" style={{ color: "#FF9A6C" }}><IconFlame size={13} /> Calorias</div>
      <div className="flex items-baseline gap-1">
        <span data-testid="tela-cheia-kcal" className="font-num leading-none tabular-nums text-ink text-[1.75rem]">{valor}</span>
        <span className="text-muted font-bold text-[0.6875rem]">kcal</span>
      </div>
    </div>
  );
}

// Escada das cinco zonas: a zona de agora fica acesa, como o quadro de zonas do telão.
function EscadaZonas({ atual }) {
  return (
    <div className="rounded-xl border border-line bg-surface min-w-0" style={{ padding: "5px 8px" }}>
      <div className="flex flex-nowrap items-center gap-1" aria-label="Zonas de frequência cardíaca">
        {HR_ZONES.map((z) => {
          const ligada = atual === z.zone;
          return (
            <span key={z.zone} className="flex-1 min-w-0 text-center font-bold rounded-[12px] text-[0.75rem] transition-all" style={{ color: ligada ? "#0b0f0c" : z.color, background: ligada ? z.color : suave(z.color, 14), opacity: ligada ? 1 : 0.7, padding: "4px 0" }}>
              Z{z.zone}
            </span>
          );
        })}
      </div>
    </div>
  );
}

export default function TelaCheiaTreino({ t, gam = true, onSair: aoSair }) {
  const x = t.treino;
  // A função de sair é recriada a cada atualização da tela; sem isto, a tela cheia e a tela acesa seriam pedidas de novo a cada segundo.
  const sairRef = useRef(aoSair);
  sairRef.current = aoSair;
  const onSair = useCallback(() => sairRef.current(), []);

  useEffect(() => {
    const soltarTela = manterTelaAcesa();
    let entrou = false;
    const pedido = document.documentElement.requestFullscreen?.();
    if (pedido?.then) pedido.then(() => { entrou = true; }).catch(() => {});
    const aoTecla = (e) => e.key === "Escape" && onSair();
    // Saiu da tela cheia do navegador (gesto do sistema, botão voltar): fecha também a nossa.
    const aoMudar = () => { if (entrou && !document.fullscreenElement) onSair(); };
    // A página por trás não rola junto quando o dedo desliza sobre a tela cheia.
    const overflowAntes = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", aoTecla);
    document.addEventListener("fullscreenchange", aoMudar);
    return () => {
      document.removeEventListener("keydown", aoTecla);
      document.removeEventListener("fullscreenchange", aoMudar);
      document.body.style.overflow = overflowAntes;
      soltarTela();
      if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    };
  }, [onSair]);

  const conectado = x.status === "connected" || x.status === "reconnecting";
  const reconectando = x.status === "reconnecting";
  const pausado = !conectado && x.status !== "connecting";
  const semSinal = pausado || x.bpm == null;
  const pct = x.pct || 0;
  const zonaAtual = !semSinal && x.zone ? x.zone.zone : 0;
  const meta = gam ? t.meta || null : null;
  // Cabeçalho: aula ao vivo, treino do aluno ou (no atendimento do personal) o nome de quem está medindo.
  const titulo = String(t.naAula ? t.sala?.titulo || "" : t.titulo || "").toUpperCase();
  const base = t.naAula ? "AULA" : t.rotulo || "TREINO";
  const cabecalho = titulo ? `${base} · ${titulo}` : base;
  const estado = reconectando ? " · RECONECTANDO" : pausado ? " · PAUSADO" : "";
  const nome = t.naAula ? t.sala?.titulo || "Aula" : t.titulo || "Você";

  // O mesmo formato de participante do telão, para o cartão ser idêntico ao dele.
  const p = {
    id: "treino",
    nome,
    iniciais: iniciaisDe(nome),
    fotoUrl: t.fotoUrl || null,
    calorias: x.calories,
    pontos: x.pontos,
    xp: x.xp,
    bateria: x.battery ?? null,
    zonasSeg: x.zonasSeg,
    zona: semSinal ? null : x.zone,
    pct,
    bpm: x.bpm,
    semSinal,
    aguardando: x.status === "connecting",
    alerta: !semSinal && pct >= LIMITE_ALERTA,
    erro: pausado ? "Bracelete desconectado" : null,
    status: x.status,
    posicao: null,
  };

  const placar = (
    <div className="flex flex-col gap-2 flex-shrink-0 landscape:w-[37%] landscape:justify-center min-w-0">
      {meta && meta.tipo !== "calorias" && <Calorias valor={x.calories} />}
      <EscadaZonas atual={zonaAtual} />
    </div>
  );

  return (
    <div
      data-testid="tela-cheia-treino"
      className="fixed inset-0 z-[80] flex flex-col gap-2 text-ink overflow-hidden"
      style={{ background: "rgb(var(--c-bg))", padding: "max(8px, env(safe-area-inset-top)) max(10px, env(safe-area-inset-right)) max(8px, env(safe-area-inset-bottom)) max(10px, env(safe-area-inset-left))" }}
      role="dialog"
      aria-modal="true"
      aria-label="Treino em tela cheia"
    >
      <div className="flex items-center justify-between gap-2 flex-shrink-0">
        <span className="inline-flex items-center gap-1.5 text-[0.625rem] font-extrabold tracking-[0.16em] min-w-0 flex-1" style={{ color: pausado ? "#FFB020" : "#FF6B6B" }}>
          <span className="ponto-ao-vivo flex-shrink-0" style={pausado ? { background: "#FFB020", animation: "none" } : undefined} />
          <span className="flex-1 min-w-0"><TextoAjustado textos={[`${cabecalho}${estado}`, `${base}${estado}`, base]} max={11} min={8.5} /></span>
        </span>
        <div className="flex items-center gap-2 flex-shrink-0">
          {x.battery != null && <span className="inline-flex items-center gap-1 text-[0.75rem]" style={{ color: pausado ? COR_SEM_LEITURA : undefined }}><IconBattery size={14} /> {x.battery}%</span>}
          <div data-testid="tela-cheia-tempo" className="font-num leading-none tabular-nums text-[1.875rem]">{mmss(x.elapsedSec)}</div>
          <button onClick={onSair} aria-label="Sair da tela cheia" data-testid="sair-tela-cheia" className="w-8 h-8 rounded-[12px] border border-line text-muted flex items-center justify-center flex-shrink-0"><IconClose size={16} /></button>
        </div>
      </div>

      {/* Em pé: o placar em cima e o cartão embaixo. Deitado: o placar à esquerda e o cartão à direita. */}
      <div className="flex-1 min-h-0 flex flex-col landscape:flex-row gap-2">
        {placar}
        <AreaCartoes lista={[p]} meta={meta} />
      </div>
    </div>
  );
}
