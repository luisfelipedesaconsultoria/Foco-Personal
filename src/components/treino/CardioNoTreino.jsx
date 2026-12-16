import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTreinoAluno } from "../../context/TreinoAluno";
import { SeletorMeta, MetaDestaque } from "../aula/MetaUI";
import { Sheet, PrimaryButton, Spinner } from "../ui";
import CaixaInfo from "./CaixaInfo";
import { rotuloMeta } from "../../lib/metas";
import { mmss } from "../../lib/aoVivo";
import { suave } from "../../lib/tema";
import { IconBluetooth, IconBattery, IconFlame, IconHeartbeat, IconChevronRight } from "../../icons";

// O cardio dentro do treino de musculação: se o aluno liga o bracelete, as calorias, a frequência e o esforço deste
// treino ficam ligados a ele (e valem XP). É opcional: sem bracelete, o treino segue como sempre. O menu Cardio continua
// existindo para treinar só com o bracelete. No atendimento presencial o personal liga o bracelete do aluno atendido no próprio celular.
// `antes`: na tela do treino, antes de tocar em Começar sessão. O bracelete conecta em preparação (mostra o batimento, mas só
// mede quando o treino começa) e as métricas passam a fazer parte do treino de musculação.
export default function CardioNoTreino({ antes = false, compacto = false }) {
  const t = useTreinoAluno();
  const navigate = useNavigate();
  const [escolhendoMeta, setEscolhendoMeta] = useState(false);
  if (!t) return null;
  const x = t.treino;
  if (compacto) return <FaixaBracelete t={t} x={x} antes={antes} />;

  // O navegador não fala com braceletes (iPhone no Safari/Chrome, ou um navegador sem Web Bluetooth): em vez de sumir sem
  // explicar, o cartão fica na tela dizendo o que fazer. O treino de musculação segue normal.
  if (!x.supported) {
    return (
      <div data-testid="cardio-no-treino" className="mt-3 rounded-[14px] border border-dashed border-line px-3.5 py-2.5 flex items-start gap-3">
        <span className="w-9 h-9 rounded-[12px] bg-surface2 text-muted flex items-center justify-center flex-shrink-0"><IconHeartbeat size={17} /></span>
        <div className="flex-1 min-w-0">
          <div className="font-bold text-[0.8125rem]">Bracelete neste treino <span className="text-muted font-semibold">(opcional)</span></div>
          <div data-testid="bracelete-indisponivel" className="text-[0.6875rem] text-muted leading-snug mt-0.5">Não conecta neste navegador. Use o Bluefy (iPhone) ou o Chrome. O treino segue normal sem ele.</div>
        </div>
      </div>
    );
  }

  // Ainda sem bracelete: uma linha discreta para ligar.
  if (!t.noAr) {
    const conectando = x.status === "connecting";
    return (
      <>
        <div data-testid="cardio-no-treino" className="mt-3 rounded-[14px] border border-dashed border-line px-3.5 py-2.5 flex items-center gap-3">
          <span className="w-9 h-9 rounded-[12px] bg-greenDim text-greenText flex items-center justify-center flex-shrink-0"><IconHeartbeat size={17} /></span>
          <div className="flex-1 min-w-0">
            <div className="font-bold text-[0.8125rem]">Bracelete neste treino <span className="text-muted font-semibold">(opcional)</span></div>
            <div className="text-[0.6875rem] text-muted leading-snug">{t.meta ? `Meta: ${rotuloMeta(t.meta)}. ` : ""}{x.error || "Conta as calorias e o esforço deste treino."}</div>
          </div>
          {t.gam && <button onClick={() => setEscolhendoMeta(true)} className="text-[0.75rem] font-bold text-muted min-h-[40px] px-1">Meta</button>}
          <button onClick={antes ? t.prepararTreino : t.iniciarTreino} data-testid="conectar-bracelete-treino" disabled={conectando} className="bg-green text-onGreen font-extrabold text-[0.75rem] px-3.5 min-h-[40px] rounded-[12px] inline-flex items-center gap-1.5 disabled:opacity-60">
            {conectando ? <Spinner size={13} color="rgb(var(--c-on-marca))" /> : <IconBluetooth size={13} color="rgb(var(--c-on-marca))" />} Conectar
          </button>
        </div>
        {escolhendoMeta && (
          <Sheet title="Meta deste treino" onClose={() => setEscolhendoMeta(false)}>
            <SeletorMeta valor={t.meta} onChange={t.escolherMeta} titulo="Escolha antes de ligar o bracelete" />
            <PrimaryButton onClick={() => setEscolhendoMeta(false)}>Pronto</PrimaryButton>
          </Sheet>
        )}
      </>
    );
  }

  // Conectado, esperando o treino começar: confere o sinal, e a medição só corre depois do play.
  if (x.aguardando) {
    const lendo = x.status === "connected" && !!x.bpm;
    return (
      <div data-testid="cardio-no-treino" className="mt-3 rounded-[14px] border px-3.5 py-3" style={{ borderColor: "rgb(255 176 32 / 0.55)", background: "rgb(255 176 32 / 0.14)" }}>
        <div className="flex items-center gap-3">
          <span className="w-9 h-9 rounded-[12px] flex items-center justify-center flex-shrink-0 bg-[#FFB020]/20 text-[#FFB020]"><IconHeartbeat size={17} /></span>
          <div className="flex-1 min-w-0">
            <div className="font-bold text-[0.8125rem]">{lendo ? `Bracelete pronto · ${x.bpm} bpm` : x.status === "connecting" ? "Conectando ao bracelete…" : "Bracelete conectado, aguardando a leitura…"}</div>
            <div className="text-[0.6875rem] text-muted leading-snug">A medição começa quando você tocar em {antes ? "Começar sessão" : "Começar"}; calorias e frequência entram no card deste treino.</div>
          </div>
          <button onClick={t.cancelarPreparo} aria-label="Desconectar o bracelete" className="text-[0.75rem] font-bold text-muted min-h-[40px] px-2">Tirar</button>
        </div>
      </div>
    );
  }

  // Bracelete ligado (ou caído com a medição guardada): o cartão do treino ao vivo, em tamanho de apoio.
  const cor = x.status === "connected" && x.zone?.color ? x.zone.color : "#7C8CFF";
  const caiu = x.status === "idle";
  const reconectando = x.status === "reconnecting";
  return (
    <div data-testid="cardio-no-treino" className="mt-3 rounded-[14px] border px-3.5 py-3" style={{ borderColor: suave(cor, 50), background: `${suave(cor, 18)}` }}>
      <div className="flex items-center gap-3">
        <span className="w-9 h-9 rounded-[12px] flex items-center justify-center flex-shrink-0" style={{ background: suave(cor, 20), color: cor }}><IconHeartbeat size={17} /></span>
        <div className="flex-1 min-w-0">
          <div className="flex items-baseline gap-2">
            <span className={`font-num text-[1.75rem] leading-none tabular-nums ${x.bpm && !caiu ? "batida" : ""}`} style={{ color: `color-mix(in srgb, ${cor} 70%, rgb(var(--c-ink)))`, animationDuration: x.bpm ? `${Math.max(0.35, 60 / x.bpm)}s` : undefined }}>{x.bpm && !caiu ? x.bpm : "--"}</span>
            <span className="text-[0.6875rem] text-muted font-semibold">bpm</span>
            {x.zone && x.bpm && !caiu && <span className="text-[0.6875rem] font-extrabold rounded-[7px] px-2 py-0.5" style={{ color: cor, background: suave(cor, 18) }}>Z{x.zone.zone}</span>}
          </div>
          <div className="flex items-center gap-3 text-[0.75rem] text-muted font-semibold mt-0.5">
            <span className="inline-flex items-center gap-1" style={{ color: "#FF7A45" }}><IconFlame size={12} /> <b className="text-ink">{x.calories || 0}</b> <span className="text-muted">kcal</span></span>
            <span className="tabular-nums">{mmss(x.elapsedSec)}</span>
            {x.battery != null && <span className="inline-flex items-center gap-1"><IconBattery size={12} /> {x.battery}%</span>}
          </div>
        </div>
        {!t.atendimento && <button onClick={() => navigate("/aluno/cardio")} aria-label="Abrir o monitor de cardio" className="w-10 h-10 flex items-center justify-center text-muted flex-shrink-0"><IconChevronRight size={16} /></button>}
      </div>
      {t.meta && <MetaDestaque tamanho="p" meta={t.meta} medido={{ calorias: x.calories, zonasSeg: x.zonasSeg }} />}
      {(caiu || reconectando) && (
        <div className="mt-2.5 flex gap-2">
          <button onClick={t.retomarTreino} className="flex-1 min-h-[40px] rounded-xl bg-greenDim text-greenText font-extrabold text-[0.75rem] inline-flex items-center justify-center gap-1.5">
            <IconBluetooth size={13} /> {reconectando ? "Reconectar agora" : "Reconectar o bracelete"}
          </button>
          {caiu && <button onClick={t.trocarBracelete} className="min-h-[40px] px-3 rounded-xl bg-surface2 text-muted font-bold text-[0.75rem]">Trocar</button>}
        </div>
      )}
      {caiu && <div className="mt-1.5 text-[0.6875rem] text-muted leading-snug">{x.error || "O bracelete desconectou. O que já foi medido está guardado."}</div>}
    </div>
  );
}

// Faixa de uma linha na própria tela do exercício (sem rolagem): o bracelete fica à vista durante o treino.
// Sem bracelete: convite para conectar. Com bracelete: batimento, zona, calorias e tempo ao vivo; se cair, reconecta num toque.
function FaixaBracelete({ t, x, antes }) {
  const [ajuda, setAjuda] = useState(false);
  const base = "mt-1.5 rounded-[14px] border px-3 min-h-[44px] flex items-center gap-2.5 flex-shrink-0";
  // Navegador sem Bluetooth (Safari ou o app normal no iPhone): a faixa não some em silêncio, diz o que fazer.
  if (!x.supported) {
    return (
      <>
        <CaixaInfo tom="tracejado" icone={IconHeartbeat} rotulo="Bracelete" onClick={() => setAjuda(true)} testid="faixa-bracelete-indisponivel" aria="Bracelete indisponível neste navegador. Toque para ver como conectar" className="mt-1.5 !min-h-[40px] flex-shrink-0">
          indisponível neste navegador
        </CaixaInfo>
        {ajuda && (
          <Sheet title="Bracelete neste navegador" onClose={() => setAjuda(false)}>
            <div className="text-[0.875rem] leading-snug text-muted">
              Este navegador não conecta braceletes. Abra o Foco Personal pelo <b className="text-ink">Bluefy</b> (iPhone), pelo <b className="text-ink">Chrome</b> (Android) ou pelo Chrome/Edge no computador. O treino funciona normalmente sem ele.
            </div>
            <PrimaryButton onClick={() => setAjuda(false)}>Entendi</PrimaryButton>
          </Sheet>
        )}
      </>
    );
  }
  if (!t.noAr) {
    const conectando = x.status === "connecting";
    return (
      <div data-testid="faixa-bracelete" className={`${base} border-dashed border-line`}>
        <span className="text-greenText flex-shrink-0"><IconHeartbeat size={16} /></span>
        <div className="flex-1 min-w-0 text-[0.75rem] font-bold break-words">Bracelete <span className="text-muted font-semibold">(opcional)</span>{x.error ? <span className="text-coral font-semibold"> · {x.error}</span> : null}</div>
        <button onClick={antes ? t.prepararTreino : t.iniciarTreino} data-testid="conectar-bracelete-faixa" disabled={conectando} className="bg-green text-onGreen font-extrabold text-[0.75rem] px-3 min-h-[34px] rounded-[12px] inline-flex items-center gap-1.5 disabled:opacity-60">
          {conectando ? <Spinner size={12} color="rgb(var(--c-on-marca))" /> : <IconBluetooth size={12} color="rgb(var(--c-on-marca))" />} Conectar
        </button>
      </div>
    );
  }
  const cor = x.status === "connected" && x.zone?.color ? x.zone.color : "#7C8CFF";
  const caiu = x.status === "idle";
  const reconectando = x.status === "reconnecting";
  return (
    <div data-testid="faixa-bracelete" className={base} style={{ borderColor: suave(cor, 50), background: suave(cor, 12) }}>
      <span className="flex-shrink-0" style={{ color: cor }}><IconHeartbeat size={17} /></span>
      <span className={`font-num text-[1.375rem] leading-none tabular-nums ${x.bpm && !caiu ? "batida" : ""}`} style={{ color: `color-mix(in srgb, ${cor} 70%, rgb(var(--c-ink)))`, animationDuration: x.bpm ? `${Math.max(0.35, 60 / x.bpm)}s` : undefined }}>{x.bpm || "—"}</span>
      <span className="text-[0.6875rem] text-muted font-semibold -ml-1">bpm</span>
      {x.zone && x.bpm && !caiu && <span className="text-[0.6875rem] font-extrabold rounded-[7px] px-2 py-0.5" style={{ color: cor, background: suave(cor, 18) }}>Z{x.zone.zone}</span>}
      <span className="ml-auto inline-flex items-center gap-1 text-[0.75rem] font-semibold" style={{ color: "#FF7A45" }}><IconFlame size={12} /> <b className="text-ink">{x.calories || 0}</b> <span className="text-muted">kcal</span></span>
      {(caiu || reconectando) && <button onClick={t.retomarTreino} className="min-h-[34px] px-3 rounded-[12px] bg-greenDim text-greenText font-extrabold text-[0.6875rem]">{reconectando ? "Reconectar" : "Reconectar"}</button>}
    </div>
  );
}
