import React, { useEffect, useState } from "react";
import { Titulo } from "../../components/Campo";
import { useOutletContext } from "react-router-dom";
import { useTreinoAluno } from "../../context/TreinoAluno";
import { useResumo, useAulas } from "../../hooks/useData";
import HistoricoCardio, { ZonasBarra } from "../../components/HistoricoCardio";
import { HistoricoAulasAluno } from "../../components/aula/HistoricoAulas";
import { StatTile, COR_SEM_LEITURA } from "../../components/aula/AulaUI";
import { SeletorMeta, MetaDestaque } from "../../components/aula/MetaUI";
import TelaCheiaTreino from "../../components/aula/TelaCheiaTreino";
import { rotuloMeta } from "../../lib/metas";
import { Card, SectionLabel, Sheet, BarraProgresso, ProgressRing, PrimaryButton, OutlineButton, Spinner, Recolhe } from "../../components/ui";
import { calcularXP, nivelDoXP } from "../../lib/gamificacao";
import { HR_ZONES } from "../../lib/calorieCalc";
import { mmss } from "../../lib/aoVivo";
import { suave } from "../../lib/tema";
import { IconCheck, IconBluetooth, IconBattery, IconFlame, IconBolt, IconHeartbeat, IconStop, IconPeople, IconTrophy, IconPlay, IconExpand } from "../../icons";
import BlockedScreen from "./BlockedScreen";

export default function Cardio() {
  const { aluno, isBlocked } = useOutletContext();
  const t = useTreinoAluno();
  const gam = aluno?.gamificacao !== false;
  if (isBlocked) return <BlockedScreen />;
  if (!t) return null;

  return (
    <div className="px-[18px] pt-6 pb-4 page-enter">
      <Titulo>Cardio</Titulo>

      {gam && <NivelCard versao={t.versao} />}

      {t.aulaAtiva && !t.naAula && <AulaDisponivel t={t} aluno={aluno} />}

      <div className="mt-3">{t.noAr ? (t.treino.aguardando ? <Preparo t={t} /> : <TreinoNoAr t={t} gam={gam} />) : <IniciarTreino t={t} liberado={aluno?.regras?.cardio?.extra !== false} />}</div>

      <Recolhe titulo="Suas aulas" resumo="Aulas ao vivo que você já fez" className="!mt-5" semPadding data-testid="cardio-aulas">
        <div className="px-3.5 pb-3.5 pt-3"><HistoricoAulasAluno versao={t.versao} /></div>
      </Recolhe>

      <Recolhe titulo="Sua semana e últimas sessões" resumo="Minutos nas zonas e histórico do cardio" semPadding data-testid="cardio-historico">
        <div className="px-3.5 pb-3.5 pt-3"><HistoricoCardio key={t.versao} gamificacao={gam} /></div>
      </Recolhe>
    </div>
  );
}

// ---------------- Nível e XP ----------------

function NivelCard({ versao }) {
  const { data: resumo, refetch } = useResumo();
  const { data: aulas } = useAulas(versao, "aluno");
  useEffect(() => {
    if (versao) refetch();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [versao]);
  if (!resumo) return null;
  const n = nivelDoXP(calcularXP(resumo));
  const p = aulas?.perfil;
  const chips = [
    resumo.semanasSeguidas > 0 && [IconFlame, `${resumo.semanasSeguidas} ${resumo.semanasSeguidas === 1 ? "semana" : "semanas"} seguidas`, "#FF7A45"],
    p?.aulas > 0 && [IconPeople, `${p.aulas} ${p.aulas === 1 ? "aula" : "aulas"} ao vivo`],
    p?.podios > 0 && [IconTrophy, `${p.podios} ${p.podios === 1 ? "pódio" : "pódios"}`, "#FFD23F"],
  ].filter(Boolean);
  return (
    <div className="rounded-[14px] border p-4 relative overflow-hidden" style={{ borderColor: suave("rgb(var(--c-marca))", 40), background: "rgb(var(--c-marca) / 0.20)" }}>
      <div className="flex items-center gap-4">
        <ProgressRing pct={n.pct} size={86} stroke={8}>
          <span className="text-[0.5625rem] font-extrabold tracking-wider text-muted -mb-0.5">NÍVEL</span>
          <span className="font-num text-[2.25rem] leading-none">{n.numero}</span>
        </ProgressRing>
        <div className="flex-1 min-w-0">
          <div className="font-display font-bold text-[1.125rem]">{n.nome}</div>
          <div className="inline-flex items-center gap-1 text-greenText font-extrabold text-[0.9375rem]"><IconBolt size={15} /> {n.xp} XP</div>
          <div className="text-[0.75rem] text-muted mt-1">Faltam {n.faltam} XP para o nível {n.numero + 1}</div>
        </div>
      </div>
      <div className="mt-3"><BarraProgresso pct={n.pct} rotulo="Progresso para o próximo nível" /></div>
      {chips.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mt-3" aria-label="Seu momento">
          {chips.map(([Icone, texto, cor]) => (
            <span key={texto} className="inline-flex items-center gap-1 text-[0.75rem] font-bold px-2.5 py-1 rounded-[12px] bg-surface/80 border border-line/70" style={cor ? { color: cor } : undefined}>
              <Icone size={12} /> <span className="text-ink">{texto}</span>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

// ---------------- Aula que o personal abriu ----------------

function AulaDisponivel({ t, aluno }) {
  const [abrindo, setAbrindo] = useState(false);
  const [aceito, setAceito] = useState(false);
  const entrar = async () => {
    const ok = await t.entrarNaAula();
    if (ok) setAbrindo(false);
  };
  return (
    <>
      <div className="mt-3 rounded-[14px] border p-4 relative overflow-hidden sobe" style={{ borderColor: "rgb(255 59 59 / 0.5)", background: "rgb(255 59 59 / 0.18) 66%)" }}>
        <span className="inline-flex items-center gap-2 text-[0.6875rem] font-extrabold tracking-[0.16em] text-[#FF6B6B]"><span className="ponto-ao-vivo" /> {t.aulaAtiva.comecouEm ? "AULA AO VIVO" : "SALA ABERTA"}</span>
        <div className="font-display font-bold text-[1.25rem] mt-1 leading-tight">{t.aulaAtiva.titulo}</div>
        <div className="text-[0.8125rem] text-muted mt-1 leading-relaxed">{aluno?.treinadorNome ? `${String(aluno.treinadorNome).split(" ")[0]} abriu` : "Seu personal abriu"} a aula. Entre para aparecer no ranking e ganhar XP.</div>
        {t.gam && t.aulaAtiva.meta && <div data-testid="meta-da-aula" className="inline-flex items-center rounded-[7px] px-3 py-1 mt-2 text-[0.75rem] font-extrabold" style={{ color: "#FFD23F", background: suave("#FFD23F", 16) }}>Meta da aula: {rotuloMeta(t.aulaAtiva.meta)} · +25 XP se bater</div>}
        <PrimaryButton onClick={() => setAbrindo(true)} className="!mt-3.5"><IconPlay size={17} /> Entrar na aula</PrimaryButton>
      </div>
      {abrindo && (
        <Sheet title="Entrar na aula" onClose={() => setAbrindo(false)}>
          <div className="text-[0.875rem] leading-relaxed">
            <b>{t.aulaAtiva.titulo}</b>
            <div className="text-muted text-[0.8125rem] mt-1">Seu personal vai ver sua frequência cardíaca em tempo real durante a aula. Você conecta o bracelete e confere o sinal; o tempo só começa quando a aula for iniciada. Você pode sair a qualquer momento.</div>
          </div>
          <label className="flex items-start gap-2.5 mt-4 text-[0.8125rem] text-muted leading-relaxed cursor-pointer">
            <input type="checkbox" checked={aceito} onChange={(e) => setAceito(e.target.checked)} className="mt-0.5 w-5 h-5 accent-[rgb(var(--c-marca))] flex-shrink-0" />
            <span>Concordo em compartilhar minha frequência cardíaca, em tempo real, com meu personal durante esta aula.</span>
          </label>
          <PrimaryButton onClick={entrar} disabled={!aceito || t.entrando}>
            {t.entrando ? <Spinner size={18} color="rgb(var(--c-on-marca))" /> : <><IconBluetooth size={16} color="rgb(var(--c-on-marca))" /> Entrar e conectar bracelete</>}
          </PrimaryButton>
          {!t.treino.supported && <div className="text-[0.75rem] text-muted mt-2.5 leading-relaxed">Este navegador não conecta braceletes. Use Chrome ou Edge (no iPhone, o app Bluefy).</div>}
        </Sheet>
      )}
    </>
  );
}

// ---------------- Treino ----------------

function IniciarTreino({ t, liberado }) {
  const x = t.treino;
  if (!liberado) {
    return (
      <Card data-testid="cardio-extra-desligado" className="text-center py-7">
        <div className="font-bold text-[0.9375rem] mb-1">Cardio por conta não liberado</div>
        <div className="text-[0.8125rem] text-muted leading-relaxed">Seu personal deixou o cardio para a aula ao vivo e para dentro do treino. Quando ele abrir uma aula, ela aparece aqui.</div>
      </Card>
    );
  }
  if (!x.supported) {
    return (
      <Card className="text-center py-8">
        <div className="font-bold text-sm mb-2">Bluetooth indisponível</div>
        <div className="text-xs text-muted leading-relaxed">
          Este navegador não suporta Web Bluetooth. Use Chrome ou Edge (computador ou Android). No iPhone, abra este site pelo app <strong>Bluefy – Web BLE Browser</strong>.
        </div>
      </Card>
    );
  }
  if (x.status === "connecting") {
    return (
      <Card className="flex flex-col items-center gap-3 py-8">
        <Spinner size={26} color="rgb(var(--c-marca))" />
        <span className="text-sm text-muted">Conectando ao bracelete…</span>
      </Card>
    );
  }
  return (
    <Card className="flex flex-col items-center text-center py-7 gap-3">
      <div className="w-14 h-14 rounded-[12px] bg-greenDim text-greenText flex items-center justify-center batida" style={{ animationDuration: "1.2s" }}>
        <IconHeartbeat size={26} />
      </div>
      <div>
        <div className="font-display font-bold text-[1.0625rem] mb-1">Cardio extra com bracelete</div>
        <div className="text-[0.8125rem] text-muted leading-relaxed">Funciona com qualquer bracelete BLE (COOSPO, Polar, Garmin…). Primeiro você conecta e confere o sinal; o tempo só começa quando você tocar em Começar. Cada minuto nas zonas vira ponto de esforço e XP.</div>
      </div>
      {x.error && <div className="text-xs text-coral">{x.error}</div>}
      {t.gam && (
        <div className="w-full rounded-[14px] border border-line/70 bg-surface2/50 p-3.5">
          <SeletorMeta valor={t.meta} onChange={t.escolherMeta} titulo="Meta deste treino (opcional)" />
        </div>
      )}
      <PrimaryButton onClick={t.prepararTreino} data-testid="conectar-bracelete" className="max-w-[240px]">
        <IconBluetooth size={16} color="rgb(var(--c-on-marca))" /> Conectar bracelete
      </PrimaryButton>
    </Card>
  );
}

// Preparação: o bracelete já lê o batimento (para conferir sinal, bateria e login), mas o tempo e os pontos ainda não contam.
function Preparo({ t }) {
  const x = t.treino;
  const conectado = x.status === "connected" || x.status === "reconnecting";
  const lendo = conectado && !!x.bpm;
  const caiu = !conectado && x.status !== "connecting";
  const naAula = t.naAula;
  const aulaRolando = naAula && !!t.aulaAtiva?.comecouEm && t.aulaAtiva.id === t.sala?.aulaId;
  const cor = lendo ? x.zone?.color || "rgb(var(--c-marca))" : COR_SEM_LEITURA;
  const personal = t.aluno?.treinadorNome ? String(t.aluno.treinadorNome).split(" ")[0] : "o personal";
  const Item = ({ ok, children }) => (
    <li className="flex items-start gap-2" style={{ color: ok ? undefined : "#FFB020" }}>
      {ok ? <IconCheck size={15} color="rgb(var(--c-marca-texto))" className="mt-0.5 flex-shrink-0" /> : <IconHeartbeat size={15} className="mt-0.5 flex-shrink-0" />}
      <span>{children}</span>
    </li>
  );
  return (
    <>
      <div data-testid="preparo-treino" className="rounded-[28px] border p-5 relative overflow-hidden" style={{ borderColor: "rgb(255 176 32 / 0.55)", background: "rgb(255 176 32 / 0.14)" }}>
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2 text-[0.6875rem] font-extrabold tracking-[0.16em] text-[#FFB020]">
            <span className="ponto-ao-vivo" style={{ background: "#FFB020", animation: "none" }} />
            PREPARAÇÃO{naAula ? ` · ${t.sala.titulo.toUpperCase()}` : ""}
          </span>
          {x.battery != null && <span className="inline-flex items-center gap-1 text-[0.75rem] text-muted"><IconBattery size={14} /> {x.battery}%</span>}
        </div>
        <div className="flex justify-center mt-3">
          <ProgressRing pct={lendo ? Math.min(100, x.pct * 100) : 0} size={176} stroke={11} color={cor}>
            <span className="font-num leading-none" style={{ fontSize: 72, color: cor }}>{lendo ? x.bpm : "--"}</span>
            <span className="text-[0.8125rem] text-muted font-semibold -mt-1">bpm</span>
          </ProgressRing>
        </div>
        <ul className="mt-4 space-y-1.5 text-[0.8125rem]">
          <Item ok={!!t.aluno?.nome}>Você está logado{t.aluno?.nome ? ` como ${String(t.aluno.nome).split(" ")[0]}` : ""}</Item>
          <Item ok={conectado}>{conectado ? `Bracelete conectado${x.deviceName ? `: ${x.deviceName}` : ""}` : x.status === "connecting" ? "Conectando ao bracelete…" : "Bracelete desconectado"}</Item>
          <Item ok={lendo}>{lendo ? "Lendo seu batimento" : "Aguardando a primeira leitura do batimento…"}</Item>
        </ul>
        <div className="text-[0.75rem] text-muted mt-3 leading-relaxed">O tempo, os pontos e as calorias ainda não estão contando.</div>
      </div>

      {caiu && <PrimaryButton onClick={t.retomarTreino} className="!mt-3"><IconBluetooth size={16} color="rgb(var(--c-on-marca))" /> Reconectar o bracelete</PrimaryButton>}
      {naAula ? (
        aulaRolando ? (
          <PrimaryButton onClick={t.comecarTreino} data-testid="comecar-treino" className="!mt-3"><IconPlay size={17} /> Entrar na aula agora</PrimaryButton>
        ) : (
          <div data-testid="aguardando-personal" className="mt-3 rounded-[14px] border border-line/70 bg-surface/70 p-3.5 text-[0.8125rem] leading-relaxed flex items-center gap-2.5">
            <Spinner size={16} color="rgb(var(--c-marca))" /> Aguardando {personal} iniciar a aula. Seu tempo começa junto com o dele.
          </div>
        )
      ) : (
        <PrimaryButton onClick={t.comecarTreino} disabled={!conectado} data-testid="comecar-treino" className="!mt-3"><IconPlay size={17} /> Começar treino</PrimaryButton>
      )}
      <OutlineButton onClick={t.cancelarPreparo}>{naAula ? "Sair da sala" : "Cancelar"}</OutlineButton>
    </>
  );
}

function EscadaZonas({ atual }) {
  return (
    <div className="grid grid-cols-5 gap-1.5" aria-label="Zonas de frequência cardíaca">
      {HR_ZONES.map((z) => {
        const ligada = atual === z.zone;
        return (
          <div key={z.zone} className="rounded-xl py-1.5 text-center transition-all" style={{ background: ligada ? z.color : suave(z.color, 14), color: ligada ? "#0b0f0c" : z.color, transform: ligada ? "scale(1.06)" : undefined }}>
            <div className="font-num text-[1.125rem] leading-none">Z{z.zone}</div>
          </div>
        );
      })}
    </div>
  );
}

function TreinoNoAr({ t, gam }) {
  const x = t.treino;
  const [confirmando, setConfirmando] = useState(false);
  const [telaCheia, setTelaCheia] = useState(false);
  const conectado = x.status === "connected" || x.status === "reconnecting";
  const reconectando = x.status === "reconnecting";
  const pausado = !conectado && x.status !== "connecting";
  const cor = pausado ? COR_SEM_LEITURA : x.zone?.color || "rgb(var(--c-marca))";
  const batida = x.bpm && !pausado ? { animationDuration: `${Math.max(0.35, 60 / x.bpm)}s` } : undefined;

  return (
    <>
      <div className="rounded-[28px] border p-5 relative overflow-hidden" style={{ borderColor: suave(cor, 55), background: `${suave(cor, 20)}` }}>
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2 text-[0.6875rem] font-extrabold tracking-[0.16em]" style={{ color: pausado ? "#FFB020" : "#FF6B6B" }}>
            <span className="ponto-ao-vivo" style={pausado ? { background: "#FFB020", animation: "none" } : undefined} />
            {t.naAula ? `AULA · ${t.sala.titulo.toUpperCase()}` : "TREINO"}{reconectando ? " · RECONECTANDO" : pausado ? " · PAUSADO" : ""}
          </span>
          <span className="inline-flex items-center gap-2.5">
            {x.battery != null && <span className="inline-flex items-center gap-1 text-[0.75rem] text-muted"><IconBattery size={14} /> {x.battery}%</span>}
            <button onClick={() => setTelaCheia(true)} data-testid="abrir-tela-cheia" aria-label="Abrir em tela cheia" className="inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-[12px] border border-line text-[0.75rem] font-extrabold text-greenText"><IconExpand size={14} /> Tela cheia</button>
          </span>
        </div>

        <div className="flex justify-center mt-3">
          <ProgressRing pct={Math.min(100, x.pct * 100)} size={208} stroke={13} color={cor}>
            <span className="font-num leading-none batida" style={{ fontSize: 88, color: cor, ...batida }}>{x.bpm ?? "--"}</span>
            <span className="text-[0.8125rem] text-muted font-semibold -mt-1">bpm</span>
            {!pausado && x.bpm ? <span className="text-[0.8125rem] font-extrabold mt-1" style={{ color: cor }}>{Math.round(x.pct * 100)}% da FC máx.</span> : null}
          </ProgressRing>
        </div>
        {x.bpm && !pausado ? (
          <div className="text-center mt-2.5">
            <span className="inline-block text-[0.875rem] font-extrabold rounded-[7px] px-3.5 py-1" style={{ color: cor, background: suave(cor, 18) }}>Zona {x.zone.zone} · {x.zone.label}</span>
          </div>
        ) : null}
        <div className="mt-4"><EscadaZonas atual={!pausado && x.bpm ? x.zone.zone : 0} /></div>

        {pausado && (
          <div className="mt-4 rounded-[14px] border border-[#FFB020]/50 bg-[#FFB020]/10 p-3 text-[0.8125rem] leading-relaxed">
            O bracelete desconectou. O que já foi medido está guardado: retome o treino ou finalize para salvar.
          </div>
        )}

        <div className="grid grid-cols-2 gap-2.5 mt-4">
          <StatTile icone={IconFlame} valor={x.calories} rotulo="kcal" cor="#FF7A45" grande />
          <StatTile icone={IconHeartbeat} valor={mmss(x.elapsedSec)} rotulo="tempo" grande />
          {gam && <StatTile icone={IconFlame} valor={x.pontos} rotulo="pontos de esforço" cor="#FFB020" grande />}
          {gam && <StatTile icone={IconBolt} valor={x.xp} rotulo="XP deste treino" grande />}
        </div>
        {t.meta && <MetaDestaque tamanho="m" meta={t.meta} medido={{ calorias: x.calories, zonasSeg: x.zonasSeg }} />}
        <div className="mt-3.5"><ZonasBarra zonasSeg={x.zonasSeg} altura={10} /></div>
        {t.naAula && <div className="text-[0.75rem] text-muted mt-3 leading-relaxed">Seu personal está vendo sua frequência cardíaca. O treino continua ligado se você abrir outras telas.</div>}
      </div>

      {pausado && (
        <>
          <PrimaryButton onClick={t.retomarTreino} className="!mt-3"><IconBluetooth size={16} color="rgb(var(--c-on-marca))" /> Reconectar o bracelete</PrimaryButton>
          <OutlineButton onClick={t.trocarBracelete}>Trocar de bracelete</OutlineButton>
        </>
      )}
      {reconectando && (
        <OutlineButton onClick={t.retomarTreino}><IconBluetooth size={16} /> Reconectar agora</OutlineButton>
      )}
      <button onClick={() => setConfirmando(true)} className="btn-3d w-full mt-3 min-h-[54px] rounded-[14px] font-extrabold text-[0.9375rem] flex items-center justify-center gap-2 text-white" style={{ background: "#E0412F", ["--sombra-botao"]: "0 4px 0 #8c2417" }}>
        <IconStop size={17} /> {t.naAula ? "Finalizar e sair da aula" : "Finalizar treino"}
      </button>
      {t.naAula && (
        <OutlineButton onClick={t.sairDaSala}>Sair da aula e seguir treinando sozinho</OutlineButton>
      )}

      {telaCheia && <TelaCheiaTreino t={t} gam={gam} onSair={() => setTelaCheia(false)} />}
      {confirmando && (
        <Sheet title="Finalizar treino?" onClose={() => !t.finalizando && setConfirmando(false)}>
          <div className="text-[0.875rem] leading-relaxed">
            {mmss(x.elapsedSec)} de treino · {x.calories} kcal{gam ? ` · ${x.xp} XP` : ""}.
            <div className="text-muted text-[0.8125rem] mt-1">Vamos salvar no seu histórico e no do seu personal{t.naAula ? ", dentro da aula" : ""}.</div>
          </div>
          <PrimaryButton
            onClick={async () => {
              const r = await t.finalizarTreino();
              if (r) setConfirmando(false);
            }}
            disabled={t.finalizando}
          >
            {t.finalizando ? <Spinner size={18} color="rgb(var(--c-on-marca))" /> : "Finalizar e salvar"}
          </PrimaryButton>
          <OutlineButton onClick={() => setConfirmando(false)} disabled={t.finalizando}>Continuar treinando</OutlineButton>
          <button
            onClick={async () => {
              const r = await t.finalizarTreino({ descartar: true });
              if (r) setConfirmando(false);
            }}
            disabled={t.finalizando}
            className="w-full min-h-[44px] mt-1 text-[0.8125rem] font-bold text-muted underline disabled:opacity-50"
          >
            Foi sem querer? Finalizar sem registrar
          </button>
        </Sheet>
      )}
    </>
  );
}
