import React, { useEffect, useRef, useState } from "react";
import { useAulaTreinador } from "../context/AulaTreinador";
import { useAuth } from "../hooks/useAuth";
import { useToast } from "./Toast";
import { apiPost } from "../lib/api";
import { Card, Avatar, OutlineButton, PrimaryButton, Spinner, Sheet } from "./ui";
import PainelBPM from "./aula/PainelBPM";
import { SeletorMeta, MetaProgresso } from "./aula/MetaUI";
import { rotuloMeta } from "../lib/metas";
import { AdicionarBracelete } from "../pages/treinador/Cardio";
import { estimateMaxHR, getHRZone } from "../lib/calorieCalc";
import { xpAoVivo } from "../lib/gamificacao";
import { IconBluetooth, IconClose, IconPlay, IconPlus, IconStop } from "../icons";

// Bracelete que já mediu algo (ligado, reconectando ou caído com a medição guardada).
// O bracelete em preparação (`aguardando`) já mostra o batimento, mas ainda não mede: espera o Começar.
const medindo = (s) => !s.aguardando && (["connected", "reconnecting"].includes(s.status) || (s.status === "idle" && (s.elapsedSec > 0 || s.zonasSeg.some(Boolean))));

function xDoSlot(s) {
  const maxHR = Number(s.profile?.fcMax) || estimateMaxHR(s.profile?.age);
  const live = xpAoVivo({ zonasSeg: s.zonasSeg, elapsedSec: s.elapsedSec, naAula: false });
  return { status: s.status, bpm: s.bpm, calories: s.calories, elapsedSec: s.elapsedSec, zonasSeg: s.zonasSeg, battery: s.battery, maxHR, pct: s.bpm ? s.bpm / maxHR : 0, zone: getHRZone(s.bpm, maxHR), pontos: live.pontos, xp: live.xp };
}

// Cardio ao vivo no atendimento individual: a mesma tela que o aluno vê no celular dele, no celular do personal. Dá para
// ligar mais braceletes (outros alunos) ao mesmo tempo; cada um tem a própria tela e, ao finalizar, grava a sessão no
// histórico do aluno (e no do personal). Os braceletes ficam ligados mesmo se o personal abrir outras telas.
export default function CardioIndividual({ aluno }) {
  const a = useAulaTreinador();
  const { isDemo } = useAuth();
  const toast = useToast();
  const hr = a?.hr;
  const gam = a?.gamificacao !== false; // metas fazem parte da gamificação, que o personal liga ou desliga
  const [adicionando, setAdicionando] = useState(false);
  const [salvando, setSalvando] = useState(null);
  const [confirmar, setConfirmar] = useState(null);
  const [, setTick] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setTick((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, []);

  // Deixa o bracelete do aluno atendido pronto: é só tocar em "Conectar".
  const jaTem = !!hr && hr.slots.some((s) => s.profile?.alunoId === aluno.id);
  const preparado = useRef(null); // evita criar o bracelete duas vezes antes de o estado atualizar
  useEffect(() => {
    if (!hr || jaTem || preparado.current === aluno.id) return;
    preparado.current = aluno.id;
    hr.addSlot({ label: aluno.nome, initials: String(aluno.nome || "?").slice(0, 2).toUpperCase(), fotoUrl: aluno.fotoUrl, profile: { alunoId: aluno.id, age: aluno.idade, weightKg: aluno.pesoKg, gender: aluno.genero, fcMax: aluno.fcMax } });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jaTem, aluno.id]);

  if (!hr) return <Card className="text-[0.875rem] text-muted">O monitor ao vivo não está disponível agora.</Card>;

  // Conecta em preparação: o bracelete mostra o batimento e a medição só começa no Começar. Sem Bluetooth no aparelho, explica.
  const conectar = (s) => {
    if (!hr.supported) return toast("Este aparelho não conecta braceletes pelo navegador. Use o Chrome no Android ou no computador (no iPhone, o app Bluefy).");
    hr.connectSlot(s.id, { aguardar: true });
  };
  const ativos = hr.slots.filter(medindo);
  const pendentes = hr.slots.filter((s) => !medindo(s));

  // salvar=false: finaliza sem registrar (clicou sem querer): a medição é descartada e nada vai para o histórico.
  const finalizar = async (slot, salvar = true) => {
    setSalvando(slot.id);
    try {
      const resumo = hr.finalizarSlot(slot.id);
      if (!salvar) {
        toast("Medição descartada: nada foi registrado.", "ok");
        if (slot.profile?.alunoId !== aluno.id) hr.removeSlot(slot.id);
        return;
      }
      if (!resumo || resumo.durationSec <= 0) {
        toast("Nada foi medido ainda.");
        return;
      }
      if (isDemo || !slot.profile?.alunoId) {
        toast(slot.profile?.alunoId ? "Sessão encerrada (modo demonstração)." : "Perfil sem cadastro: a sessão não fica no histórico de ninguém.", "ok");
      } else {
        const r = await apiPost("/api/hr-sessions", {
          alunoId: slot.profile.alunoId,
          modo: "individual",
          deviceName: resumo.deviceName,
          avgBpm: resumo.avgBpm,
          maxBpm: resumo.maxBpm,
          minBpm: resumo.minBpm,
          calorias: resumo.calories,
          duracaoSeg: resumo.durationSec,
          fcMax: resumo.fcMax,
          zonasSeg: resumo.zonasSeg,
          serie: resumo.serie,
          meta: gam ? slot.meta || undefined : undefined,
        });
        toast(r?.meta ? (r.meta.atingida ? `Sessão de ${slot.label} salva. Meta batida: ${rotuloMeta(r.meta)} (+${r.meta.xpBonus} XP)!` : `Sessão de ${slot.label} salva. Meta não batida (${r.meta.pct}% de ${rotuloMeta(r.meta)}).`) : `Sessão de cardio de ${slot.label} salva no histórico.`, "ok");
      }
      if (slot.profile?.alunoId !== aluno.id) hr.removeSlot(slot.id);
    } catch (err) {
      toast(err.message || "Não foi possível salvar a sessão.");
    } finally {
      setSalvando(null);
      setConfirmar(null);
    }
  };

  return (
    <div className="space-y-3">
      {a.ativa && <div className="rounded-2xl bg-surface2 px-3.5 py-2.5 text-[0.8125rem] text-muted leading-relaxed">Há uma aula ao vivo aberta. Os braceletes são os mesmos da aula; aqui a sessão é gravada como individual.</div>}

      {ativos.map((s) => (
        <div key={s.id}>
          <PainelBPM x={xDoSlot(s)} rotulo={s.profile?.alunoId === aluno.id ? "ATENDIMENTO" : "TREINO"} nome={s.label}>
            {gam && s.meta && <MetaProgresso meta={s.meta} medido={{ calorias: s.calories, zonasSeg: s.zonasSeg }} />}
            <button onClick={() => setConfirmar(s)} disabled={salvando === s.id} className="btn-3d w-full mt-4 min-h-[50px] rounded-2xl font-extrabold text-[0.875rem] flex items-center justify-center gap-2 text-white disabled:opacity-60" style={{ background: "#E5484D" }}>
              {salvando === s.id ? <Spinner size={16} color="#fff" /> : <><IconStop size={16} /> Finalizar e salvar</>}
            </button>
          </PainelBPM>
          {s.status !== "connected" && (
            <div className="mt-2 flex gap-2">
              <button onClick={() => hr.reconectarSlot(s.id)} className="flex-1 min-h-[44px] rounded-2xl bg-greenDim text-greenText font-extrabold text-[0.8125rem] inline-flex items-center justify-center gap-1.5">
                <IconBluetooth size={14} /> {s.status === "reconnecting" ? "Reconectar agora" : "Reconectar o bracelete"}
              </button>
              {s.status === "idle" && (
                <button onClick={() => hr.connectSlot(s.id)} className="min-h-[44px] px-4 rounded-2xl bg-surface2 text-muted font-bold text-[0.8125rem]">Trocar</button>
              )}
            </div>
          )}
          {s.error && s.status !== "connected" && <div role="alert" className="mt-1.5 text-[0.75rem] text-coral">{s.error}</div>}
        </div>
      ))}

      {pendentes.map((s) => (
        <Card key={s.id} className="!p-3.5">
          <div className="flex items-center gap-3">
            <Avatar initials={s.initials} src={s.fotoUrl} color="rgb(var(--c-marca))" />
            <div className="flex-1 min-w-0">
              <div className="font-bold text-[0.9375rem] truncate">{s.label}</div>
              <div data-testid={s.aguardando && s.status === "connected" ? "slot-preparacao" : undefined} className={`text-[0.75rem] mt-0.5 ${s.error ? "text-coral" : "text-muted"}`}>{s.status === "connecting" ? "Conectando…" : s.error || (s.aguardando && s.status === "connected" ? (s.bpm ? `Bracelete pronto · ${s.bpm} bpm. Toque em Começar quando for a hora.` : "Bracelete conectado, aguardando a leitura…") : "Ligue o bracelete e toque em Conectar. O tempo só conta quando você tocar em Começar.")}</div>
            </div>
            {s.aguardando && s.status === "connected" ? (
              <button onClick={() => hr.comecarSlot(s.id)} data-testid="comecar-slot" className="bg-green text-onGreen font-extrabold text-[0.8125rem] px-4 min-h-[44px] rounded-full flex items-center gap-1.5">
                <IconPlay size={13} color="rgb(var(--c-on-marca))" filled /> Começar
              </button>
            ) : (
              <button onClick={() => conectar(s)} disabled={s.status === "connecting"} data-testid="conectar-slot" className="bg-green text-onGreen font-extrabold text-[0.8125rem] px-4 min-h-[44px] rounded-full flex items-center gap-1.5 disabled:opacity-60">
                {s.status === "connecting" ? <Spinner size={14} color="rgb(var(--c-on-marca))" /> : <IconBluetooth size={14} color="rgb(var(--c-on-marca))" />} Conectar
              </button>
            )}
            {s.aguardando && s.status === "connected" && (
              <button onClick={() => { hr.finalizarSlot(s.id); if (s.profile?.alunoId !== aluno.id) hr.removeSlot(s.id); }} aria-label={`Desconectar o bracelete de ${s.label}`} className="text-[0.75rem] font-bold text-muted min-h-[40px] px-1">Tirar</button>
            )}
            {s.profile?.alunoId !== aluno.id && (
              <button onClick={() => hr.removeSlot(s.id)} aria-label={`Remover ${s.label}`} className="w-10 h-10 flex items-center justify-center text-muted">
                <IconClose size={15} />
              </button>
            )}
          </div>
          {gam && !s.error && s.status !== "connecting" && (
            <div className="mt-3 pt-3 border-t border-line/60">
              <SeletorMeta valor={s.meta || null} onChange={(m) => hr.definirMeta(s.id, m)} titulo="Meta deste treino (opcional, antes de começar)" />
            </div>
          )}
        </Card>
      ))}

      {!hr.supported && <Card className="text-[0.8125rem] text-muted leading-relaxed">Este navegador não conecta braceletes. Use o Chrome no Android ou no computador (no iPhone, o app Bluefy).</Card>}

      <OutlineButton onClick={() => (hr.supported ? setAdicionando(true) : toast("Este aparelho não conecta braceletes pelo navegador. Use o Chrome no Android ou no computador (no iPhone, o app Bluefy)."))} className="!mt-1">
        <IconPlus size={16} /> Adicionar outro aluno com bracelete
      </OutlineButton>

      {adicionando && <AdicionarBracelete hr={hr} onClose={() => setAdicionando(false)} />}
      {confirmar && (
        <Sheet title="Finalizar este treino?" onClose={() => setConfirmar(null)}>
          <div className="text-[0.875rem] leading-relaxed">
            A medição de <b>{confirmar.label}</b> vai para o histórico dele{confirmar.profile?.alunoId ? "" : " (perfil sem cadastro: não fica salvo)"}.
          </div>
          <PrimaryButton onClick={() => finalizar(confirmar)} disabled={salvando === confirmar.id}>Finalizar e salvar</PrimaryButton>
          <OutlineButton onClick={() => setConfirmar(null)}>Continuar medindo</OutlineButton>
          <button onClick={() => finalizar(confirmar, false)} disabled={salvando === confirmar.id} className="w-full min-h-[44px] mt-1 text-[0.8125rem] font-bold text-muted underline disabled:opacity-50">
            Foi sem querer? Finalizar sem registrar
          </button>
        </Sheet>
      )}
    </div>
  );
}
