import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Sheet, Confete, BarraProgresso, PrimaryButton, OutlineButton, Spinner, TextoDestacado } from "../ui";
import { CurvaFC, ZonasBarra } from "../HistoricoCardio";
import { Podio, LinhaRanking, RankingAnimado, MedalhaPosicao, StatTile } from "./AulaUI";
import { ChipMeta } from "./MetaUI";
import { ResumoDaAula, MetricasDaSessao } from "./ResumoAula";
import { rotuloMeta } from "../../lib/metas";
import { useAulaTreinador } from "../../context/AulaTreinador";
import { useTreinoAluno } from "../../context/TreinoAluno";
import { apiGet } from "../../lib/api";
import { mmss } from "../../lib/aoVivo";
import { HR_ZONES } from "../../lib/calorieCalc";
import { suave } from "../../lib/tema";
import CompartilharImagem from "../CompartilharImagem";
import { identidadeDoPersonal, identidadeDoAluno } from "../../lib/cartaoImagem";
import { IconPeople, IconTrophy, IconBolt, IconFlame, IconHeartbeat, IconChevronRight, IconCheck } from "../../icons";
import { CORES } from "../../lib/cores";
import { verboFaltar } from "../../lib/format";

const POSICAO_BASE = "bottom-[calc(5.6rem+env(safe-area-inset-bottom))]";
const caixa = (extra = "") => `fixed z-30 left-1/2 -translate-x-1/2 w-[calc(100%-24px)] max-w-[396px] ${extra}`;

// ---------- Faixa flutuante: a aula segue ligada em qualquer tela ----------

export function BarraAulaTreinador() {
  const a = useAulaTreinador();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  if (!a?.ativa || pathname.startsWith("/treinador/cardio")) return null;
  return (
    <button
      onClick={() => navigate("/treinador/cardio")}
      aria-label={`Aula ao vivo em andamento: ${a.aula.titulo}. Abrir o monitor`}
      className={`${caixa(`${POSICAO_BASE} md:left-auto md:translate-x-0 md:right-6 md:bottom-6 md:w-[380px]`)} nao-imprimir text-left rounded-cartao border border-erro/50 px-4 py-3 flex items-center gap-3 backdrop-blur-xl`}
      style={{ background: "rgb(255 59 59 / 0.22)" }}
    >
      <span className="ponto-ao-vivo flex-shrink-0" />
      <div className="flex-1 min-w-0">
        <div className="text-selo font-extrabold tracking-[0.14em]" style={{ color: a.aula.comecouEm ? CORES.erro : CORES.alerta }}>{a.aula.comecouEm ? "AO VIVO" : "SALA DE PREPARAÇÃO"}</div>
        <div className="font-bold text-corpo break-words">{a.aula.titulo}</div>
      </div>
      <div className="text-right flex-shrink-0">
        <div className="font-num text-titulo leading-none tabular-nums">{a.aula.comecouEm ? mmss(a.elapsedSec) : "--:--"}</div>
        <div className="text-selo text-texto-2 font-semibold inline-flex items-center gap-1">
          <IconPeople size={11} /> {a.totais.presentes}
        </div>
      </div>
      <IconChevronRight size={16} color="rgb(var(--cor-texto-2))" />
    </button>
  );
}

export function BarraTreinoAluno({ topo = false }) {
  const t = useTreinoAluno();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  if (!t?.noAr || pathname.startsWith("/aluno/cardio") || topo) return null; // no treino de musculação (topo) o cartão fica dentro da própria tela
  const x = t.treino;
  const cor = x.zone?.color || "rgb(var(--cor-marca))";
  const reconectando = x.status === "reconnecting";
  const pausado = x.status === "idle";
  return (
    <button
      onClick={() => navigate("/aluno/cardio")}
      aria-label="Treino em andamento. Abrir o monitor"
      className={`${caixa(topo ? "top-[calc(0.5rem+env(safe-area-inset-top))]" : POSICAO_BASE)} nao-imprimir text-left rounded-cartao border px-4 py-3 flex items-center gap-3 backdrop-blur-xl`}
      style={{ borderColor: suave(cor, 55), background: `${suave(cor, 22)}` }}
    >
      <span className="ponto-ao-vivo flex-shrink-0" style={pausado ? { background: CORES.alerta, animation: "none" } : undefined} />
      <div className="flex-1 min-w-0">
        <div className="text-selo font-extrabold tracking-[0.14em]" style={{ color: pausado ? CORES.alerta : CORES.erro }}>
          {t.naAula ? "AULA AO VIVO" : "TREINO"} · {x.aguardando ? "PREPARAÇÃO" : reconectando ? "RECONECTANDO" : pausado ? "PAUSADO" : "NO AR"}
        </div>
        <div className="font-bold text-corpo break-words">{t.naAula ? t.sala.titulo : "Treino individual"}</div>
      </div>
      <div className="text-right flex-shrink-0">
        <div className="font-num text-numero-grande leading-none tabular-nums batida" style={{ color: cor, animationDuration: x.bpm ? `${Math.max(0.35, 60 / x.bpm)}s` : undefined }}>
          {x.bpm || "--"}
        </div>
        <div className="text-selo text-texto-2 font-semibold tabular-nums">{x.aguardando ? "--:--" : mmss(x.elapsedSec)}</div>
      </div>
      <IconChevronRight size={16} color="rgb(var(--cor-texto-2))" />
    </button>
  );
}

// ---------- Resultado da aula (personal) ----------

const dataHora = (iso) => new Date(iso).toLocaleString("pt-BR", { weekday: "short", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

// Dados do card de resultado da aula: todos os participantes que tiveram a frequência registrada, com foto, XP e calorias.
export function cartaoDaAula({ aula, ranking }, treinador, gamificacao = true) {
  return {
    titulo: aula.titulo,
    quando: `${new Date(aula.iniciadaEm).toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "2-digit" })} · ${new Date(aula.iniciadaEm).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}${aula.duracaoSeg ? ` · ${Math.max(1, Math.round(aula.duracaoSeg / 60))} min` : ""}`,
    duracaoSeg: aula.duracaoSeg || 0,
    calorias: aula.calorias || 0,
    xp: aula.xp || 0,
    gamificacao,
    meta: aula.meta ? `Meta: ${rotuloMeta(aula.meta)}` : null,
    ranking: ranking.map((r) => ({ nome: r.nome, posicao: r.posicao, xp: r.xp, calorias: r.calorias, mediaBpm: r.mediaBpm, duracaoSeg: r.duracaoSeg, metaAtingida: !!r.meta?.atingida })),
    fotos: ranking.map((r) => r.fotoUrl || null),
    identidade: identidadeDoPersonal(treinador),
  };
}

export function DetalheResultadoAula({ dados, animado = false, energia, gamificacao = true }) {
  const { aula, ranking } = dados;
  return (
    <div>
      <div className="text-apoio text-texto-2 text-center">{aula.titulo} · {dataHora(aula.iniciadaEm)}</div>
      {ranking.length > 0 ? (
        animado ? <div className="mt-4"><RankingAnimado ranking={ranking} /></div> : <div className="mt-5"><Podio ranking={ranking} /></div>
      ) : (
        <div className="mt-5 rounded-cartao bg-superficie-2 p-5 text-center text-apoio text-texto-2 leading-relaxed">Ninguém teve a frequência cardíaca registrada nesta aula.</div>
      )}
      {aula.meta && ranking.length > 0 && (
        <div data-testid="resumo-meta" className="mt-4 rounded-cartao border p-3 text-apoio leading-snug" style={{ borderColor: suave(CORES.marcaTexto, 40), background: suave(CORES.marcaTexto, 10) }}>
          <b>Meta da aula: {rotuloMeta(aula.meta)}.</b> {ranking.filter((r) => r.meta?.atingida).length} de {ranking.length} {ranking.length === 1 ? "aluno bateu" : "alunos bateram"} a meta.
        </div>
      )}
      {ranking.length > 0 ? (
        <ResumoDaAula aula={aula} ranking={ranking} energia={energia} gamificacao={gamificacao} />
      ) : (
        <div className="grid grid-cols-2 gap-2.5 mt-5">
          <StatTile icone={IconHeartbeat} valor={mmss(aula.duracaoSeg)} rotulo="duração" />
          <StatTile icone={IconPeople} valor={aula.participantes} rotulo="alunos registrados" />
          <StatTile icone={IconFlame} valor={aula.calorias} rotulo="kcal da turma" cor={CORES.alerta} />
          <StatTile icone={IconBolt} valor={aula.xp} rotulo="XP gerado" />
        </div>
      )}
      {ranking.length > 0 && !animado && (
        <ol className="mt-5 space-y-2" aria-label="Ranking completo">
          {ranking.map((r) => <LinhaRanking key={r.alunoId} r={r} />)}
        </ol>
      )}
    </div>
  );
}

// Aparece em qualquer tela quando o personal finaliza a aula.
export function ResultadoAulaGlobal() {
  const a = useAulaTreinador();
  const [dados, setDados] = useState(null);
  const [atualizando, setAtualizando] = useState(false);
  const resultado = a?.resultado;

  useEffect(() => {
    setDados(resultado ? { aula: resultado.aula, ranking: resultado.ranking } : null);
  }, [resultado]);

  const atualizar = async () => {
    if (!resultado || resultado.demo) return;
    setAtualizando(true);
    try {
      setDados(await apiGet(`/api/aulas?id=${resultado.aula.id}`));
    } catch {
      /* mantém o que já está na tela */
    } finally {
      setAtualizando(false);
    }
  };

  // Quem estava no celular grava a própria sessão alguns segundos depois: o resultado se atualiza sozinho.
  useEffect(() => {
    if (!resultado || resultado.demo) return undefined;
    const ts = [4000, 9000, 22000, 45000].map((ms) => setTimeout(atualizar, ms));
    return () => ts.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resultado]);

  if (!resultado || !dados) return null;
  return (
    <>
      <Sheet title="Aula finalizada" onClose={a.fecharResultado}>
        <div className="flex justify-center -mt-1 mb-2">
          <span className="w-14 h-14 rounded-controle flex items-center justify-center pop" style={{ background: suave(CORES.marcaTexto, 18), color: CORES.marcaTexto }}>
            <IconTrophy size={28} />
          </span>
        </div>
        <DetalheResultadoAula dados={dados} animado energia={resultado.energia} gamificacao={a.gamificacao} />
        <div className="mt-4 space-y-1.5 text-legenda text-texto-2 leading-relaxed">
          {resultado.alunosNoCelular > 0 && <div>Quem estava pelo celular registra a própria sessão em alguns segundos. O resultado se atualiza sozinho.</div>}
          {resultado.avulsos > 0 && <div>{resultado.avulsos} {resultado.avulsos === 1 ? "perfil só desta aula não tem" : "perfis só desta aula não têm"} cadastro, então não {resultado.avulsos === 1 ? "entrou" : "entraram"} no histórico.</div>}
          {resultado.falhas > 0 && <div className="text-erro font-semibold">{resultado.falhas} {resultado.falhas === 1 ? "sessão não pôde" : "sessões não puderam"} ser salva{resultado.falhas === 1 ? "" : "s"}. Verifique a conexão.</div>}
          <div>Tudo isto fica no histórico de aulas e no perfil de cada aluno.</div>
        </div>
        {!resultado.demo && (
          <OutlineButton onClick={atualizar} disabled={atualizando}>
            {atualizando ? <Spinner size={16} /> : "Atualizar resultado"}
          </OutlineButton>
        )}
        {dados.ranking.length > 0 && (
          <div className="flex justify-center mt-2">
            <CompartilharImagem
              tipo="aula"
              dados={cartaoDaAula(dados, a.treinador, a.gamificacao)}
              nomeArquivo="resultado-da-aula"
              titulo={dados.aula.titulo}
              rotulo="Gerar card da aula"
              className="inline-flex items-center justify-center gap-2 w-full min-h-[48px] rounded-cartao bg-marca-fraca text-marca-texto font-extrabold text-corpo"
            />
          </div>
        )}
        <PrimaryButton onClick={a.fecharResultado}>Fechar</PrimaryButton>
      </Sheet>
    </>
  );
}

// ---------- Resultado do treino (aluno) ----------

const DEMO_PODIO = [
  { posicao: 1, nome: "Ana", fotoUrl: null, xp: 96 },
  { posicao: 2, nome: "Você", fotoUrl: null, xp: 81, eu: true },
  { posicao: 3, nome: "Bruno", fotoUrl: null, xp: 64 },
];

export function ResultadoTreinoGlobal() {
  const t = useTreinoAluno();
  const r = t?.resultado;
  const [posicao, setPosicao] = useState(null);
  const gam = t?.aluno?.gamificacao !== false;

  // A posição na aula só existe depois que a turma toda gravou: pergunta de novo alguns segundos depois.
  useEffect(() => {
    setPosicao(null);
    if (!r?.aulaId || t.isDemo) {
      if (r?.aulaId && t.isDemo) setPosicao({ posicao: 2, participantes: 8, podio: t.aluno?.regras?.aula?.podioAoAluno === false ? null : DEMO_PODIO });
      return undefined;
    }
    let vivo = true;
    const buscar = () =>
      apiGet(`/api/aulas?id=${r.aulaId}`)
        .then((d) => vivo && d.eu && setPosicao({ posicao: d.eu.posicao, participantes: d.aula.participantes, podio: d.podio || null }))
        .catch(() => {});
    const ts = [6000, 18000, 40000].map((ms) => setTimeout(buscar, ms));
    return () => {
      vivo = false;
      ts.forEach(clearTimeout);
    };
  }, [r, t?.isDemo]);

  if (!r) return null;
  const s = r.sessao;

  if (r.vazio) {
    return (
      <Sheet title="Treino finalizado" onClose={t.fecharResultado}>
        <TextoDestacado compacto texto={"Não deu tempo de medir nada, então nada foi guardado. Conecte o bracelete e comece de novo quando quiser."} />
        <PrimaryButton onClick={t.fecharResultado}>Fechar</PrimaryButton>
      </Sheet>
    );
  }

  return (
    <>
      {gam && r.subiuDeNivel && <Confete />}
      <Sheet title={r.aula ? (r.porAula ? "A aula terminou" : "Aula concluída") : "Treino concluído"} onClose={t.fecharResultado}>
        {r.aula && <div className="text-apoio text-texto-2 text-center -mt-2 mb-1">{r.aula.titulo}</div>}
        {gam && (
          <div className="text-center">
            <div className="inline-flex items-end gap-2 pop">
              <IconBolt size={30} color="rgb(var(--cor-marca-texto))" />
              <span className="font-num text-[4.5rem] leading-none text-marca-texto">+{s.xp}</span>
              <span className="font-display font-bold text-secao text-texto-2 mb-2">XP</span>
            </div>
            <div className="text-legenda text-texto-2 mt-1">
              {s.pontos} pts de esforço{s.presenca ? ` · ${s.presenca} de presença` : ""}{s.intensa ? ` · ${s.intensa} de zona intensa` : ""}{s.metaXp ? ` · ${s.metaXp} da meta` : ""}{s.medidoXp ? ` · ${s.medidoXp} de treino medido` : ""}
            </div>
            {s.meta && <div className="mt-2 flex justify-center"><ChipMeta meta={s.meta} /></div>}
          </div>
        )}
        {gam && r.nivelDepois && (
          <div className="mt-4 rounded-cartao border border-linha bg-superficie-2/70 p-3.5">
            {r.subiuDeNivel ? (
              <div className="font-display font-bold text-corpo text-marca-texto pop">Você subiu para o nível {r.nivelDepois.numero} · {r.nivelDepois.nome}!</div>
            ) : (
              <div className="font-display font-bold text-corpo">Nível {r.nivelDepois.numero} <span className="text-texto-2 font-semibold">· {r.nivelDepois.nome}</span></div>
            )}
            <div className="mt-2"><BarraProgresso pct={r.nivelDepois.pct} rotulo="Progresso para o próximo nível" /></div>
            <div className="text-legenda text-texto-2 mt-1.5">{verboFaltar(r.nivelDepois.faltam)} {r.nivelDepois.faltam} XP para o próximo nível.</div>
          </div>
        )}
        {gam && r.aula && (
          <div className="mt-3 rounded-cartao border border-linha bg-superficie-2/70 p-3.5 flex items-center gap-3">
            {posicao ? <span key={posicao.posicao} data-testid="posicao-na-aula" className="pop inline-flex"><MedalhaPosicao posicao={posicao.posicao} size={40} /></span> : <IconTrophy size={22} color="rgb(var(--cor-texto-2))" />}
            <div className="text-apoio leading-snug">
              {posicao ? <><b>{posicao.posicao}º lugar</b> entre {posicao.participantes} {posicao.participantes === 1 ? "aluno" : "alunos"} da aula.</> : <span className="text-texto-2">Sua posição na aula aparece aqui quando a turma terminar de registrar.</span>}
            </div>
          </div>
        )}
        {gam && r.aula && posicao?.podio?.length > 0 && (
          <div data-testid="podio-da-turma" className="mt-3 rounded-cartao border border-linha bg-superficie-2/70 p-3.5">
            <div className="text-legenda font-extrabold tracking-wider uppercase text-texto-2 text-center mb-3">Pódio da turma</div>
            <Podio ranking={posicao.podio} />
          </div>
        )}
        <div className="grid grid-cols-3 gap-2 mt-4">
          <StatTile valor={s.avgBpm ?? "—"} rotulo="bpm médio" />
          <StatTile valor={s.maxBpm ?? "—"} rotulo="bpm máximo" />
          <StatTile valor={s.calories ?? 0} rotulo="kcal" />
        </div>
        <MetricasDaSessao sessao={s} />
        <div className="text-apoio text-texto-2 mt-2">{mmss(s.durationSec)} de treino</div>
        <div className="mt-3"><CurvaFC serie={s.serie} fcMax={s.fcMax} duracaoSeg={s.duracaoSeg} /></div>
        <div className="mt-3">
          <ZonasBarra zonasSeg={s.zonasSeg} altura={14} />
          <ul className="mt-2.5 space-y-1">
            {HR_ZONES.map((z, i) => (
              <li key={z.zone} className="flex items-center justify-between text-legenda">
                <span className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full" style={{ background: z.color }} />Z{z.zone} · {z.label}</span>
                <span className="font-bold">{mmss(s.zonasSeg[i])}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="flex items-center gap-1.5 mt-4 text-legenda text-texto-2"><IconCheck size={13} color="rgb(var(--cor-marca-texto))" /> Salvo no seu histórico e no do seu personal.</div>
        <div className="mt-3 space-y-2">
          <CompartilharImagem
            tipo="cardio"
            dados={{
              titulo: r.aula?.titulo || "Cardio individual",
              nome: String(t.aluno?.nome || "Eu"),
              quando: "Treino individual",
              posicao: gam && r.aula && posicao ? posicao.posicao : null,
              participantes: posicao?.participantes || null,
              xp: gam ? s.xp : null,
              gamificacao: gam,
              calorias: s.calories ?? 0,
              avgBpm: s.avgBpm ?? null,
              maxBpm: s.maxBpm ?? null,
              duracaoSeg: s.durationSec || 0,
              zonasSeg: s.zonasSeg,
              meta: s.meta ? `${s.meta.atingida ? "Meta batida" : "Meta"}: ${rotuloMeta(s.meta)}` : null,
              fotos: [t.aluno?.fotoUrl || null],
              identidade: identidadeDoAluno(t.aluno),
            }}
            nomeArquivo="meu-cardio"
            titulo={r.aula?.titulo || "Meu cardio"}
            rotulo="Gerar card do meu resultado"
            className="inline-flex items-center justify-center gap-2 w-full min-h-[48px] rounded-cartao bg-marca-fraca text-marca-texto font-extrabold text-corpo"
          />
          {gam && r.aula && posicao?.podio?.length > 0 && (
            <CompartilharImagem
              tipo="aula"
              dados={{
                titulo: r.aula.titulo,
                quando: "Pódio da turma",
                semTotais: true,
                duracaoSeg: 0,
                calorias: 0,
                xp: 0,
                gamificacao: true,
                ranking: posicao.podio.map((p) => ({ nome: p.nome, posicao: p.posicao, xp: p.xp })),
                fotos: posicao.podio.map((p) => p.fotoUrl || null),
                identidade: identidadeDoAluno(t.aluno),
              }}
              nomeArquivo="podio-da-aula"
              titulo={r.aula.titulo}
              rotulo="Gerar card do pódio"
              className="inline-flex items-center justify-center gap-2 w-full min-h-[48px] rounded-cartao bg-superficie-2 text-texto-2 font-extrabold text-corpo"
            />
          )}
        </div>
        <PrimaryButton onClick={t.fecharResultado}>Fechar</PrimaryButton>
      </Sheet>
    </>
  );
}

export function AulaGlobaisTreinador() {
  return (
    <>
      <BarraAulaTreinador />
      <ResultadoAulaGlobal />
    </>
  );
}

export function AulaGlobaisAluno({ topo = false }) {
  return (
    <>
      <BarraTreinoAluno topo={topo} />
      <ResultadoTreinoGlobal />
    </>
  );
}
