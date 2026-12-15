import React, { useEffect, useRef, useState } from "react";
import { useAulaTreinador } from "../context/AulaTreinador";
import { useAuth } from "../hooks/useAuth";
import { useToast } from "./Toast";
import { apiPost } from "../lib/api";
import { Card, Avatar, OutlineButton, PrimaryButton, Spinner, Sheet } from "./ui";
import CompartilharImagem from "./CompartilharImagem";
import { identidadeDoPersonal } from "../lib/cartaoImagem";
import { mmss } from "../lib/aoVivo";
import PainelBPM from "./aula/PainelBPM";
import TelaCheiaTreino from "./aula/TelaCheiaTreino";
import { SeletorMeta, MetaDestaque } from "./aula/MetaUI";
import { rotuloMeta } from "../lib/metas";
import { AdicionarBracelete, gradeDaTurma } from "../pages/treinador/Cardio";
import { CardParticipante, CaloriasTotais } from "./aula/CardsAula";
import { MetricasDaSessao } from "./aula/ResumoAula";
import { ZonasBarra } from "./HistoricoCardio";
import { interpretar } from "../lib/aoVivo";
import { estimateMaxHR, getHRZone } from "../lib/calorieCalc";
import { xpAoVivo } from "../lib/gamificacao";
import { IconBluetooth, IconClose, IconExpand, IconPlay, IconPlus, IconStop } from "../icons";

// Bracelete que já mediu algo (ligado, reconectando ou caído com a medição guardada).
// O bracelete em preparação (`aguardando`) já mostra o batimento, mas ainda não mede: espera o Começar.
const medindo = (s) => !s.aguardando && (["connected", "reconnecting"].includes(s.status) || (s.status === "idle" && (s.elapsedSec > 0 || s.zonasSeg.some(Boolean))));

// O bracelete deste aparelho no formato dos cards da aula (batimento, zonas, calorias, tempo, bateria).
function participanteDoSlot(s) {
  return {
    id: s.id,
    origem: "local",
    status: s.status,
    nome: s.label,
    iniciais: s.initials,
    fotoUrl: s.fotoUrl,
    alunoId: s.profile?.alunoId || null,
    bpm: s.bpm,
    fcMax: Number(s.profile?.fcMax) || undefined,
    idade: s.profile?.age,
    calorias: s.calories,
    elapsedSec: s.elapsedSec,
    zonasSeg: s.zonasSeg,
    bateria: s.battery,
    erro: s.error || s.aviso || null,
    ts: s.ts || (s.status === "connected" ? Date.now() : null),
  };
}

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
  const [telaCheiaId, setTelaCheiaId] = useState(null); // bracelete aberto em tela cheia, como o aluno faz no cardio dele
  const [resultado, setResultado] = useState(null); // o que acabou de ser salvo: vira o card de resultado para compartilhar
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
      let xpGanho = null;
      let rotuloDaMeta = null;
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
        xpGanho = r?.xp ?? null;
        rotuloDaMeta = r?.meta ? `${r.meta.atingida ? "Meta batida" : "Meta"}: ${rotuloMeta(r.meta)}` : null;
        toast(r?.meta ? (r.meta.atingida ? `Sessão de ${slot.label} salva. Meta batida: ${rotuloMeta(r.meta)} (+${r.meta.xpBonus} XP)!` : `Sessão de ${slot.label} salva. Meta não batida (${r.meta.pct}% de ${rotuloMeta(r.meta)}).`) : `Sessão de cardio de ${slot.label} salva no histórico.`, "ok");
      }
      // O resultado vira um card para compartilhar: título da aula (se há uma aberta) ou do cardio, aluno, números e a marca do personal.
      setResultado({
        nome: slot.label,
        resumo,
        dados: {
          titulo: a.ativa && a.aula?.titulo ? a.aula.titulo : "Cardio individual",
          nome: slot.label,
          quando: "Treino individual",
          xp: gam ? xpGanho : null,
          gamificacao: gam,
          calorias: resumo.calories,
          avgBpm: resumo.avgBpm,
          maxBpm: resumo.maxBpm,
          duracaoSeg: resumo.durationSec,
          zonasSeg: resumo.zonasSeg,
          meta: gam ? rotuloDaMeta : null,
          fotos: [slot.fotoUrl || null],
          identidade: identidadeDoPersonal(a.treinador),
        },
      });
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
      {a.ativa && <div className="rounded-[14px] bg-surface2 px-3.5 py-2.5 text-[0.8125rem] text-muted leading-relaxed">Há uma aula ao vivo aberta. Os braceletes são os mesmos da aula; aqui a sessão é gravada como individual.</div>}

      {/* Dois ou mais braceletes: cards lado a lado, como na aula ao vivo, para acompanhar todos sem rolar a tela. */}
      {ativos.length >= 2 && <CaloriasTotais lista={ativos.map((s) => ({ calorias: s.calories }))} rotulo="Calorias de todos" />}
      {ativos.length >= 2 && (
        <div data-testid="grade-cardio" style={gradeDaTurma(ativos.length)}>
          {ativos.map((s) => {
            const p = interpretar(participanteDoSlot(s), Date.now(), false);
            return (
              <CardParticipante
                key={s.id}
                p={p}
                denso
                mostrarPosicao={false}
                meta={gam ? s.meta || null : null}
                acao={
                  <>
                    {s.status !== "connected" && (
                      <button onClick={() => hr.reconectarSlot(s.id)} className="text-[0.75rem] font-extrabold text-greenText min-h-[36px] inline-flex items-center gap-1">
                        <IconBluetooth size={12} /> {s.status === "reconnecting" ? "Reconectar agora" : "Reconectar"}
                      </button>
                    )}
                    {s.status === "idle" && <button onClick={() => hr.connectSlot(s.id)} className="text-[0.75rem] font-bold text-muted min-h-[36px]">Trocar</button>}
                    <button onClick={() => setTelaCheiaId(s.id)} data-testid="abrir-tela-cheia" className="text-[0.75rem] font-extrabold text-greenText min-h-[36px] inline-flex items-center gap-1"><IconExpand size={12} /> Tela cheia</button>
                    <button onClick={() => setConfirmar(s)} disabled={salvando === s.id} data-testid="finalizar-slot" className="text-[0.75rem] font-extrabold text-coral min-h-[36px] disabled:opacity-60">{salvando === s.id ? "Salvando…" : "Finalizar e salvar"}</button>
                  </>
                }
              />
            );
          })}
        </div>
      )}

      {ativos.length === 1 && ativos.map((s) => (
        <div key={s.id}>
          <PainelBPM x={xDoSlot(s)} rotulo={s.profile?.alunoId === aluno.id ? "ATENDIMENTO" : "TREINO"} nome={s.label} onTelaCheia={() => setTelaCheiaId(s.id)}>
            {gam && s.meta && <MetaDestaque tamanho="m" meta={s.meta} medido={{ calorias: s.calories, zonasSeg: s.zonasSeg }} />}
            <button onClick={() => setConfirmar(s)} disabled={salvando === s.id} className="btn-3d w-full mt-4 min-h-[50px] rounded-[14px] font-extrabold text-[0.875rem] flex items-center justify-center gap-2 text-white disabled:opacity-60" style={{ background: "#E5484D" }}>
              {salvando === s.id ? <Spinner size={16} color="#fff" /> : <><IconStop size={16} /> Finalizar e salvar</>}
            </button>
          </PainelBPM>
          {s.status !== "connected" && (
            <div className="mt-2 flex gap-2">
              <button onClick={() => hr.reconectarSlot(s.id)} className="flex-1 min-h-[44px] rounded-[14px] bg-greenDim text-greenText font-extrabold text-[0.8125rem] inline-flex items-center justify-center gap-1.5">
                <IconBluetooth size={14} /> {s.status === "reconnecting" ? "Reconectar agora" : "Reconectar o bracelete"}
              </button>
              {s.status === "idle" && (
                <button onClick={() => hr.connectSlot(s.id)} className="min-h-[44px] px-4 rounded-[14px] bg-surface2 text-muted font-bold text-[0.8125rem]">Trocar</button>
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
              <div className="font-bold text-[0.9375rem] break-words">{s.label}</div>
              <div data-testid={s.aguardando && s.status === "connected" ? "slot-preparacao" : undefined} className={`text-[0.75rem] mt-0.5 ${s.error ? "text-coral" : "text-muted"}`}>{s.status === "connecting" ? "Conectando…" : s.error || (s.aguardando && s.status === "connected" ? (s.bpm ? `Bracelete pronto · ${s.bpm} bpm. Toque em Começar quando for a hora.` : "Bracelete conectado, aguardando a leitura…") : "Ligue o bracelete e toque em Conectar. O tempo só conta quando você tocar em Começar.")}</div>
            </div>
            {s.aguardando && s.status === "connected" ? (
              <button onClick={() => hr.comecarSlot(s.id)} data-testid="comecar-slot" className="bg-green text-onGreen font-extrabold text-[0.8125rem] px-4 min-h-[44px] rounded-[12px] flex items-center gap-1.5">
                <IconPlay size={13} color="rgb(var(--c-on-marca))" filled /> Começar
              </button>
            ) : (
              <button onClick={() => conectar(s)} disabled={s.status === "connecting"} data-testid="conectar-slot" className="bg-green text-onGreen font-extrabold text-[0.8125rem] px-4 min-h-[44px] rounded-[12px] flex items-center gap-1.5 disabled:opacity-60">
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
      {resultado && (
        <Sheet title="Cardio salvo" onClose={() => setResultado(null)}>
          <div data-testid="resultado-cardio" className="text-center">
            <div className="font-display font-bold text-[1.125rem]">{resultado.nome}</div>
            <div className="text-[0.8125rem] text-muted mt-0.5">{resultado.dados.titulo} · {mmss(resultado.resumo.durationSec)}</div>
            {resultado.dados.xp != null && <div className="font-num text-[3.25rem] leading-none text-greenText mt-3">+{resultado.dados.xp}<span className="font-display font-bold text-[1rem] text-muted ml-1.5">XP</span></div>}
            <div className="grid grid-cols-3 gap-2 mt-4">
              <div className="rounded-[14px] bg-surface2 py-2.5"><div className="font-num text-[1.25rem]" style={{ color: "#FF7A45" }}>{resultado.resumo.calories}</div><div className="text-[0.6875rem] text-muted">kcal</div></div>
              <div className="rounded-[14px] bg-surface2 py-2.5"><div className="font-num text-[1.25rem]">{resultado.resumo.avgBpm}</div><div className="text-[0.6875rem] text-muted">bpm médio</div></div>
              <div className="rounded-[14px] bg-surface2 py-2.5"><div className="font-num text-[1.25rem]">{resultado.resumo.maxBpm}</div><div className="text-[0.6875rem] text-muted">bpm máximo</div></div>
            </div>
            <MetricasDaSessao sessao={{ calories: resultado.resumo.calories, avgBpm: resultado.resumo.avgBpm, maxBpm: resultado.resumo.maxBpm, durationSec: resultado.resumo.durationSec, zonasSeg: resultado.resumo.zonasSeg, fcMax: resultado.resumo.fcMax }} />
            {resultado.resumo.zonasSeg && <div className="mt-3"><ZonasBarra zonasSeg={resultado.resumo.zonasSeg} altura={12} /></div>}
          </div>
          <CompartilharImagem
            tipo="cardio"
            dados={resultado.dados}
            nomeArquivo="resultado-cardio"
            titulo={resultado.dados.titulo}
            rotulo="Gerar card do resultado"
            className="inline-flex items-center justify-center gap-2 w-full min-h-[48px] mt-4 rounded-[14px] bg-greenDim text-greenText font-extrabold text-[0.875rem]"
          />
          <PrimaryButton onClick={() => setResultado(null)}>Fechar</PrimaryButton>
        </Sheet>
      )}
      {(() => {
        // Tela cheia do bracelete escolhido; se ele foi finalizado ou desligado, a tela fecha sozinha.
        const s = telaCheiaId ? ativos.find((x) => x.id === telaCheiaId) : null;
        if (!s) return null;
        return <TelaCheiaTreino t={{ treino: xDoSlot(s), naAula: false, meta: s.meta || null, titulo: s.label, rotulo: s.profile?.alunoId === aluno.id ? "ATENDIMENTO" : "TREINO" }} gam={gam} onSair={() => setTelaCheiaId(null)} />;
      })()}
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
