import React, { useCallback, useEffect, useRef, useState } from "react";
import { useAulaTreinador } from "../../context/AulaTreinador";
import { useAlunos } from "../../hooks/useData";
import { mmss } from "../../lib/aoVivo";
import { LIMITE_ALERTA } from "../../lib/aoVivo";
import { ResumoZonas, StatTile } from "../../components/aula/AulaUI";
import { CardParticipante, EnergiaTurma, PlacarMetas, FaixaCelebracao, CaloriasTotais } from "../../components/aula/CardsAula";
import { NIVEIS_ENERGIA, ENERGIA_MIN, ENERGIA_MAX, totalDaEnergia, marcosDaTurma } from "../../lib/gamificacao";
import { HistoricoAulasTreinador } from "../../components/aula/HistoricoAulas";
import { Card, Avatar, Chip, PrimaryButton, OutlineButton, Sheet, SectionLabel, Spinner, inputCls, Campo } from "../../components/ui";
import { useToast } from "../../components/Toast";
import { suave } from "../../lib/tema";
import { SeletorMeta } from "../../components/aula/MetaUI";
import { AvisoDaAula, AVISO_VAZIO, avisoParaEnvio, avisoInvalido } from "../../components/aula/AvisoAula";
import { rotuloMeta } from "../../lib/metas";
import { IconBluetooth, IconPeople, IconCopy, IconClose, IconPlay, IconStop, IconPlus, IconExpand, IconHeartbeat, IconBolt, IconFlame, IconCheck } from "../../icons";
import { alunoAtivo } from "../../lib/situacaoAluno";
import { manterTelaAcesa } from "../../lib/telaAcesa";

const tituloSugerido = () => {
  const d = new Date();
  const dia = d.toLocaleDateString("pt-BR", { weekday: "long" });
  return `Aula de ${dia} · ${d.getHours()}h`;
};

export default function Cardio() {
  const a = useAulaTreinador();
  if (!a || a.carregando) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <Spinner size={24} color="rgb(var(--c-marca))" />
      </div>
    );
  }
  return <div className="px-[18px] pt-6 pb-4 page-enter">{a.ativa ? <AulaAtiva a={a} /> : <SemAula a={a} />}</div>;
}

// ---------------- Sem aula: iniciar e histórico ----------------

function SemAula({ a }) {
  const [titulo, setTitulo] = useState(tituloSugerido);
  const [meta, setMeta] = useState(null); // a meta da aula, escolhida antes de começar
  const [aviso, setAviso] = useState(AVISO_VAZIO); // aviso no sininho dos alunos: só se o personal quiser
  const iniciar = (e) => {
    e.preventDefault();
    if (avisoInvalido(aviso)) return;
    a.iniciar(titulo, a.gamificacao ? meta : null, avisoParaEnvio(aviso));
  };
  return (
    <>
      <h1 className="font-display text-[1.625rem] font-bold mb-4">Monitor ao vivo</h1>
      <form onSubmit={iniciar} className="relative rounded-[26px] border overflow-hidden p-5" style={{ borderColor: suave("rgb(var(--c-marca))", 45), background: "linear-gradient(145deg, rgb(var(--c-marca) / 0.22), rgb(var(--c-surface)) 66%)", boxShadow: "0 18px 40px -24px rgb(var(--c-marca))" }}>
        <span className="absolute -right-6 -top-6 opacity-[0.10] text-greenText" aria-hidden="true"><IconHeartbeat size={170} /></span>
        <div className="relative">
          <div className="w-12 h-12 rounded-2xl bg-green text-onGreen flex items-center justify-center batida" style={{ animationDuration: "1.1s" }}>
            <IconHeartbeat size={24} />
          </div>
          <div className="font-display font-bold text-[1.375rem] mt-3 leading-tight">Vamos montar a sala?</div>
          <div className="text-[0.8125rem] text-muted mt-1.5 leading-relaxed">
            Os alunos entram pelo app com um toque, ou você conecta os braceletes aqui. Cada um ganha XP e a aula fica registrada para você e para eles. O relógio só começa quando você der o comando de iniciar: até lá dá para conferir quem está logado e se cada bracelete está lendo.
          </div>
          <label className="block text-[0.75rem] font-bold text-muted mt-4">
            Nome da aula
            <input className={`${inputCls} mt-1.5`} value={titulo} onChange={(e) => setTitulo(e.target.value)} maxLength={80} placeholder="Ex.: Funcional das 18h" aria-label="Nome da aula" />
          </label>
          {a.gamificacao && (
            <div className="mt-4 rounded-2xl border border-line/70 bg-surface/70 p-3.5">
              <SeletorMeta valor={meta} onChange={setMeta} titulo="Meta da aula (opcional)" />
              <div className="text-[0.6875rem] text-muted mt-2 leading-relaxed">Vale para todos os alunos. Cada um vê o próprio progresso e o resultado de cada um aparece no card dele depois da aula.</div>
            </div>
          )}
          <AvisoDaAula valor={aviso} onChange={setAviso} />
          <PrimaryButton type="submit" disabled={a.iniciando || avisoInvalido(aviso)} className="!mt-4">
            {a.iniciando ? <Spinner size={18} color="rgb(var(--c-on-marca))" /> : <><IconPlay size={18} /> Abrir sala da aula</>}
          </PrimaryButton>
          {!a.hr.supported && <div className="text-[0.75rem] text-muted mt-3 leading-relaxed">Este navegador não conecta braceletes. Os alunos ainda entram pelo app deles. Para ligar braceletes aqui use Chrome ou Edge (no iPhone, o app Bluefy).</div>}
        </div>
      </form>

      <SectionLabel>Histórico de aulas</SectionLabel>
      <HistoricoAulasTreinador versao={a.versao} />
    </>
  );
}

// ---------------- Aula em andamento ----------------

function AulaAtiva({ a }) {
  const toast = useToast();
  const { aula, elapsedSec, participantes, pendentes, totais, hr } = a;
  const [ordem, setOrdem] = useState("ranking");
  const [adicionando, setAdicionando] = useState(false);
  const [telao, setTelao] = useState(false);
  const [confirmando, setConfirmando] = useState(false);
  const [ajustandoEnergia, setAjustandoEnergia] = useState(false);

  const lista = ordem === "alerta" ? [...participantes].sort((x, y) => Number(y.alerta) - Number(x.alerta) || Number(x.semSinal) - Number(y.semSinal) || (y.pct || 0) - (x.pct || 0)) : participantes;
  const emAlerta = participantes.filter((p) => p.alerta);
  const copiar = () => {
    navigator.clipboard?.writeText(aula.roomCode);
    toast("Código copiado.", "ok");
  };

  return (
    <>
      {/* Cabeçalho ao vivo */}
      <div className="relative rounded-[26px] border overflow-hidden p-5" style={{ borderColor: "rgb(255 59 59 / 0.45)", background: "linear-gradient(145deg, rgb(255 59 59 / 0.16), rgb(var(--c-surface)) 62%)", boxShadow: "0 18px 40px -26px #FF3B3B" }}>
        <div className="flex items-center justify-between">
          {aula.comecouEm ? (
            <span className="inline-flex items-center gap-2 text-[0.6875rem] font-extrabold tracking-[0.16em] text-[#FF6B6B]">
              <span className="ponto-ao-vivo" /> AO VIVO
            </span>
          ) : (
            <span data-testid="sala-preparacao" className="inline-flex items-center gap-2 text-[0.6875rem] font-extrabold tracking-[0.16em] text-[#FFB020]">
              <span className="ponto-ao-vivo" style={{ background: "#FFB020", animation: "none" }} /> SALA DE PREPARAÇÃO
            </span>
          )}
          <span className="font-num text-[2.5rem] leading-none tabular-nums" aria-label={aula.comecouEm ? "Tempo de aula" : "A aula ainda não começou"} data-testid="relogio-aula">{aula.comecouEm ? mmss(elapsedSec) : "--:--"}</span>
        </div>
        <div className="font-display font-bold text-[1.375rem] mt-1 leading-tight">{aula.titulo}</div>
        {aula.meta && <div data-testid="meta-da-aula" className="inline-flex items-center gap-1.5 mt-1.5 rounded-full px-3 py-1 text-[0.75rem] font-extrabold" style={{ color: "#FFD23F", background: suave("#FFD23F", 16) }}>Meta da aula: {rotuloMeta(aula.meta)}</div>}
        {aula.roomCode && (
          <div className="mt-3 flex items-center justify-between rounded-2xl bg-surface/70 border border-line/70 px-3.5 py-2.5">
            <div>
              <div className="text-[0.625rem] font-extrabold uppercase tracking-wider text-muted">Código da sala</div>
              <div className="font-num text-[1.75rem] leading-none text-greenText tracking-wider">{aula.roomCode}</div>
            </div>
            <button onClick={copiar} aria-label="Copiar código da sala" className="w-11 h-11 rounded-full bg-greenDim flex items-center justify-center">
              <IconCopy size={18} color="rgb(var(--c-marca))" />
            </button>
          </div>
        )}
        <div className="text-[0.75rem] text-muted mt-2.5 leading-relaxed">Os alunos veem esta aula no app deles e entram com um toque. O código serve de apoio.</div>
        {!aula.comecouEm && <Preparacao a={a} onIncluir={() => setAdicionando(true)} />}
        {aula.comecouEm && (
          <button onClick={() => setConfirmando(true)} data-testid="finalizar-topo" className="mt-3 w-full min-h-[44px] rounded-xl border border-[#FF3B3B]/60 text-[#FF6B6B] font-extrabold text-[0.8125rem] inline-flex items-center justify-center gap-2">
            <IconStop size={14} /> Finalizar e salvar a aula completa
          </button>
        )}
        <div className="grid grid-cols-3 gap-2 mt-4">
          <StatTile icone={IconPeople} valor={totais.presentes} rotulo="na aula" />
          <StatTile icone={IconFlame} valor={totais.calorias} rotulo="kcal" cor="#FF7A45" />
          <StatTile icone={IconBolt} valor={totais.xp} rotulo="XP gerado" />
        </div>
      </div>

      <FaixaCelebracao eventos={a.celebracoes} />
      <div className="mt-3"><EnergiaTurma pontos={totais.pontos} presentes={totais.presentes} config={a.energiaTurma.config} onAjustar={() => setAjustandoEnergia(true)} /></div>
      {a.gamificacao && aula.meta && participantes.length > 0 && <div className="mt-3"><PlacarMetas participantes={participantes} meta={aula.meta} /></div>}

      {participantes.length > 0 && (
        <Card className="mt-3 !p-4">
          <ResumoZonas lista={participantes} />
        </Card>
      )}

      {emAlerta.length > 0 && (
        <div role="alert" className="mt-3 rounded-2xl border border-[#FF3B3B] bg-[#FF3B3B]/10 p-3 text-[0.78125rem] font-bold text-[#FF3B3B]">
          {emAlerta.length === 1 ? `${emAlerta[0].nome} está` : `${emAlerta.length} alunos estão`} acima de {Math.round(LIMITE_ALERTA * 100)}% da FC máxima.
        </div>
      )}
      {a.salaErro && <div role="alert" className="mt-3 rounded-2xl border border-coral/50 p-3 text-[0.75rem] text-coral font-semibold">{a.salaErro}</div>}

      {/* Ranking ao vivo */}
      <div className="flex items-center justify-between mt-6 mb-2.5">
        <div className="font-display font-bold text-[1.0625rem]">Ranking ao vivo</div>
        {participantes.length > 1 && (
          <div className="flex gap-1.5">
            <Chip ativo={ordem === "ranking"} onClick={() => setOrdem("ranking")} style={{ minHeight: 34, paddingInline: 12, fontSize: "0.75rem" }}>Ranking</Chip>
            <Chip ativo={ordem === "alerta"} onClick={() => setOrdem("alerta")} style={{ minHeight: 34, paddingInline: 12, fontSize: "0.75rem" }}>Alertas</Chip>
          </div>
        )}
      </div>
      {!aula.comecouEm && (
        <div data-testid="aviso-nao-comecou" className="mb-3 rounded-2xl border border-[#FFB020]/50 bg-[#FFB020]/10 p-3.5">
          <div className="text-[0.8125rem] leading-relaxed"><b>A aula ainda não começou.</b> Por isso os braceletes só mostram o batimento: pontos, calorias e tempo ficam em zero até o comando de iniciar.</div>
          <PrimaryButton onClick={() => a.comecar()} disabled={a.comecando} className="!mt-2.5 !min-h-[48px]">
            {a.comecando ? <Spinner size={16} color="rgb(var(--c-on-marca))" /> : <><IconPlay size={16} /> Iniciar aula agora</>}
          </PrimaryButton>
        </div>
      )}
      {participantes.length === 0 ? (
        <Card className="text-center !p-6 flex flex-col items-center gap-2.5">
          <div className="w-12 h-12 rounded-full bg-greenDim text-greenText flex items-center justify-center"><IconPeople size={22} /></div>
          <div className="font-bold text-[0.9375rem]">Aguardando alunos</div>
          <div className="text-[0.78125rem] text-muted leading-relaxed">Peça para entrarem pelo app (Treino, Cardio) ou conecte um bracelete aqui embaixo. Eles aparecem no ranking assim que houver leitura.</div>
        </Card>
      ) : (
        <div data-testid="grade-alunos" style={gradeDaTurma(lista.length)}>
          {lista.map((p) => (
            <CardParticipante
              key={p.id}
              p={p}
              denso={lista.length > 1}
              meta={a.gamificacao ? aula.meta : null}
              acao={
                p.origem === "local" ? (
                  <>
                    {p.status !== "connected" && (
                      <button onClick={() => hr.reconectarSlot(p.id)} className="text-[0.75rem] font-extrabold text-greenText min-h-[36px] inline-flex items-center gap-1">
                        <IconBluetooth size={12} /> {p.status === "reconnecting" ? "Reconectar agora" : "Reconectar"}
                      </button>
                    )}
                    {p.status === "idle" && (
                      <button onClick={() => hr.connectSlot(p.id)} className="text-[0.75rem] font-bold text-muted min-h-[36px]">Trocar bracelete</button>
                    )}
                    {(p.quedas > 0 || p.travou > 0) && (
                      <span data-testid="quedas-bracelete" className="text-[0.6875rem] text-muted">{p.quedas > 0 ? `caiu ${p.quedas}×` : ""}{p.quedas > 0 && p.travou > 0 ? " · " : ""}{p.travou > 0 ? `travou ${p.travou}× (refeito sozinho)` : ""}</span>
                    )}
                    <button onClick={() => a.liberarLocal(p.id)} className="text-[0.75rem] font-bold text-muted min-h-[36px]">Finalizar e salvar</button>
                  </>
                ) : (
                  <button onClick={() => a.removerRemoto(p.alunoId)} className="text-[0.75rem] font-bold text-muted min-h-[36px]">Remover da sala</button>
                )
              }
            />
          ))}
        </div>
      )}

      {/* Alunos chamados que ainda não entraram */}
      {a.esperando.length > 0 && (
        <div data-testid="alunos-chamados" className="mt-3 rounded-2xl border border-line/70 bg-surface2/60 px-3.5 py-3">
          <div className="text-[0.75rem] font-extrabold tracking-wider uppercase text-muted">Chamados, ainda não entraram</div>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {a.esperando.map((c) => (
              <span key={c.alunoId} className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1 text-[0.8125rem] font-bold">{String(c.nome).split(" ")[0]}</span>
            ))}
          </div>
          <button onClick={() => a.chamarAlunos(a.esperando.map((c) => ({ id: c.alunoId, nome: c.nome })))} className="mt-2 min-h-[40px] text-[0.8125rem] font-extrabold text-greenText">Chamar de novo</button>
        </div>
      )}

      {/* Braceletes à espera de conexão */}
      {pendentes.length > 0 && (
        <div className="space-y-2.5 mt-3">
          <div className="text-[0.75rem] font-extrabold tracking-wider uppercase text-muted mt-4">Braceletes para conectar</div>
          {pendentes.map((s) => (
            <SlotPendente key={s.id} slot={s} onConnect={() => hr.connectSlot(s.id)} onRemove={() => hr.removeSlot(s.id)} />
          ))}
        </div>
      )}

      <div className="grid grid-cols-2 gap-2.5 mt-4">
        <OutlineButton onClick={() => setAdicionando(true)} data-testid="incluir-alunos" className="!mt-0"><IconPlus size={16} /> Incluir alunos</OutlineButton>
        <OutlineButton onClick={() => setTelao(true)} className="!mt-0" disabled={!participantes.length}><IconExpand size={16} /> Telão</OutlineButton>
      </div>
      <button onClick={() => setConfirmando(true)} className="btn-3d w-full mt-3 min-h-[54px] rounded-2xl font-extrabold text-[0.9375rem] flex items-center justify-center gap-2 text-white" style={{ background: "#E0412F", ["--sombra-botao"]: "0 4px 0 #8c2417" }}>
        <IconStop size={17} /> Finalizar e salvar a aula completa
      </button>
      <div className="text-[0.75rem] text-muted mt-2 text-center leading-relaxed">A aula continua ligada se você abrir outras telas. Só termina quando você finalizar.</div>

      {adicionando && <IncluirAlunos a={a} onClose={() => setAdicionando(false)} />}
      {ajustandoEnergia && <AjustarEnergia a={a} onClose={() => setAjustandoEnergia(false)} />}
      {confirmando && <ConfirmarFim a={a} onClose={() => setConfirmando(false)} />}
      {telao && <Telao a={a} onSair={() => setTelao(false)} />}
    </>
  );
}

// ---------------- Peças ----------------

// Ajustar a energia da turma: o sistema calcula a régua pelo número de alunos na aula (automática, em três níveis), ou o
// personal digita o total de pontos do topo da régua. Os marcos intermediários seguem em proporção (10%, 30%, 60%).
function AjustarEnergia({ a, onClose }) {
  const { config, presentes } = a.energiaTurma;
  const n = Math.max(1, presentes);
  const [modo, setModo] = useState(config.modo === "manual" ? "manual" : "auto");
  const [nivel, setNivel] = useState(config.nivel || "normal");
  const [valor, setValor] = useState(String(config.modo === "manual" && config.total ? config.total : totalDaEnergia(n, { modo: "auto", nivel })));
  const total = Number(valor);
  const valido = modo === "auto" || (Number.isFinite(total) && total >= ENERGIA_MIN && total <= ENERGIA_MAX);
  const marcos = marcosDaTurma(n, { modo, nivel, total: valido ? total : null });
  const salvar = () => {
    a.ajustarEnergia({ modo, nivel, total: modo === "manual" ? Math.round(total) : null });
    onClose();
  };
  return (
    <Sheet title="Energia da turma" onClose={onClose}>
      <div data-testid="ajustar-energia-painel" className="text-[0.8125rem] text-muted leading-relaxed">
        A régua da energia acompanha o tamanho da aula: hoje são <b className="text-ink">{n} {n === 1 ? "aluno" : "alunos"}</b>. Quanto mais alunos, mais pontos para chegar ao topo.
      </div>
      <div className="flex gap-2 mt-3" role="group" aria-label="Como a régua é definida">
        <Chip ativo={modo === "auto"} onClick={() => setModo("auto")} className="flex-1" data-testid="energia-automatica">Automática</Chip>
        <Chip ativo={modo === "manual"} onClick={() => setModo("manual")} className="flex-1" data-testid="energia-manual">Eu defino</Chip>
      </div>
      {modo === "auto" ? (
        <div className="grid grid-cols-3 gap-2 mt-3" role="group" aria-label="Nível da aula">
          {Object.entries(NIVEIS_ENERGIA).map(([k, v]) => (
            <button key={k} type="button" aria-pressed={nivel === k} onClick={() => setNivel(k)} data-testid={`energia-nivel-${k}`} className="rounded-2xl border-2 px-2 py-2.5 text-center toque" style={{ borderColor: nivel === k ? "rgb(var(--c-marca))" : "rgb(var(--c-line))", background: nivel === k ? "rgb(var(--c-marca) / 0.12)" : undefined }}>
              <div className="font-bold text-[0.875rem]">{v.rotulo}</div>
              <div className="font-num text-[1.125rem] leading-tight mt-0.5">{n * v.porAluno}</div>
              <div className="text-[0.625rem] text-muted">{v.porAluno} por aluno</div>
            </button>
          ))}
        </div>
      ) : (
        <div className="mt-3">
          <label className="block text-[0.75rem] font-bold text-muted">
            Pontos para chegar ao topo
            <input data-testid="energia-total" className={`${inputCls} mt-1.5`} inputMode="numeric" value={valor} onChange={(e) => setValor(e.target.value.replace(/\D/g, "").slice(0, 5))} aria-label="Total de pontos da turma" />
          </label>
          <div className="flex flex-wrap gap-1.5 mt-2">
            {[0.5, 1, 1.5, 2].map((f) => (
              <button key={f} type="button" onClick={() => setValor(String(Math.max(ENERGIA_MIN, Math.round((n * 250 * f) / 5) * 5)))} className="min-h-[36px] px-3 rounded-full border border-line text-[0.75rem] font-bold text-muted">{Math.max(ENERGIA_MIN, Math.round((n * 250 * f) / 5) * 5)}</button>
            ))}
          </div>
          {!valido && <div role="alert" className="text-[0.75rem] text-coral mt-2">Digite entre {ENERGIA_MIN} e {ENERGIA_MAX} pontos.</div>}
        </div>
      )}
      <div className="mt-4 rounded-2xl bg-surface2 px-3.5 py-3" data-testid="energia-previa">
        <div className="text-[0.6875rem] font-extrabold tracking-wider uppercase text-muted">Marcos desta aula</div>
        <ul className="mt-1.5 space-y-1">
          {marcos.map((m) => (
            <li key={m.pts} className="flex items-center justify-between text-[0.8125rem]"><span className="font-semibold">{m.nome}</span><span className="font-num tabular-nums">{m.pts} pts</span></li>
          ))}
        </ul>
      </div>
      <PrimaryButton onClick={salvar} disabled={!valido} data-testid="salvar-energia">Salvar</PrimaryButton>
      <div className="text-[0.6875rem] text-muted mt-2 leading-relaxed text-center">Vale só para esta aula. Os pontos já feitos continuam; só a régua muda.</div>
    </Sheet>
  );
}

// Grade dos cards: um aluno ocupa a largura toda; de dois em diante ficam lado a lado, com a largura mínima se adaptando
// ao tamanho da turma (a tela ocupa o espaço, sem fila comprida para rolar).
export function gradeDaTurma(n, grande = false) {
  // No telão (grande) a largura mínima também é pequena: no celular os cards ficam lado a lado como na tela normal, e numa TV a
  // linha se enche sozinha (cada card cresce para ocupar o espaço).
  const minimo = grande ? (n <= 2 ? 150 : 160) : n <= 2 ? 150 : n <= 6 ? 156 : 140;
  return { display: "grid", gap: grande ? 12 : 10, gridTemplateColumns: n <= 1 ? "1fr" : `repeat(auto-fit, minmax(min(100%, ${minimo}px), 1fr))` };
}

// Sala de preparação: o que conferir antes do comando de iniciar. O relógio e a medição só começam no botão.
function Preparacao({ a, onIncluir }) {
  const { participantes, comecar, comecando } = a;
  const [aviso, setAviso] = useState(AVISO_VAZIO);
  const [mostrarAviso, setMostrarAviso] = useState(false);
  const lendo = participantes.filter((p) => !p.semSinal);
  const faltam = participantes.filter((p) => p.semSinal);
  return (
    <div data-testid="preparacao" className="mt-4 rounded-2xl border border-[#FFB020]/50 bg-[#FFB020]/10 p-3.5">
      <div className="font-bold text-[0.875rem]">Confira antes de começar</div>
      <div className="text-[0.75rem] text-muted mt-1 leading-relaxed">O tempo ainda não está correndo. Inclua os alunos que vão participar (ou peça para entrarem pelo app) e confira os braceletes; quando estiver tudo pronto, inicie.</div>
      <ul className="mt-2.5 space-y-1.5 text-[0.8125rem]">
        <li className="flex items-start gap-2"><IconCheck size={15} color="rgb(var(--c-marca-texto))" className="mt-0.5 flex-shrink-0" /> {participantes.length} na sala (logados no app ou com bracelete aqui)</li>
        <li className="flex items-start gap-2"><IconHeartbeat size={15} className="mt-0.5 flex-shrink-0" /> {lendo.length} com o bracelete lendo o batimento</li>
        {faltam.length > 0 && (
          <li className="flex items-start gap-2 text-[#FFB020]"><IconClose size={14} className="mt-0.5 flex-shrink-0" /> Ainda sem leitura: {faltam.slice(0, 4).map((p) => String(p.nome).split(" ")[0]).join(", ")}{faltam.length > 4 ? ` e mais ${faltam.length - 4}` : ""}</li>
        )}
      </ul>
      <OutlineButton onClick={onIncluir} data-testid="incluir-alunos-preparacao" className="!mt-3.5"><IconPlus size={16} /> Incluir alunos na aula</OutlineButton>
      {mostrarAviso ? (
        <AvisoDaAula valor={aviso} onChange={setAviso} rotulo="Avisar que a aula começou" ajuda="Desligado: só quem já está na sala vê o relógio começar." placeholder="Ex.: Começamos! Entre pelo app." />
      ) : (
        <button type="button" onClick={() => { setMostrarAviso(true); setAviso({ ...AVISO_VAZIO, ativo: true, alunoIds: a.aula?.avisoPara || null }); }} data-testid="avisar-que-comecou" className="mt-2.5 min-h-[40px] text-[0.8125rem] font-extrabold text-greenText">Avisar os alunos no sininho que a aula começou</button>
      )}
      <PrimaryButton onClick={() => !avisoInvalido(aviso) && comecar(avisoParaEnvio(aviso))} disabled={comecando || avisoInvalido(aviso)} data-testid="iniciar-aula" className="!mt-2.5">
        {comecando ? <Spinner size={18} color="rgb(var(--c-on-marca))" /> : <><IconPlay size={18} /> Iniciar aula agora</>}
      </PrimaryButton>
      <div className="text-[0.6875rem] text-muted mt-2 text-center leading-relaxed">Ao iniciar, o relógio começa para todos ao mesmo tempo e a medição de cada aluno vai do zero.</div>
    </div>
  );
}

// Incluir alunos na aula, antes do play ou com ela rolando. Cada aluno escolhido entra de um destes jeitos:
//  - "No meu celular": o bracelete dele conecta neste aparelho (precisa de Bluetooth no navegador);
//  - "Pelo app dele": ele recebe o aviso, toca e entra com o bracelete e o celular dele.
// Quem não tem Bluetooth neste aparelho (iPhone, por exemplo) usa só o segundo; "Só desta aula" (sem cadastro) é sempre neste celular.
function IncluirAlunos({ a, onClose }) {
  const { data: alunos, loading } = useAlunos();
  const { hr } = a;
  const [tab, setTab] = useState("alunos");
  const [modo, setModo] = useState(hr.supported ? "aqui" : "app");
  const [escolhidos, setEscolhidos] = useState([]);
  const [busca, setBusca] = useState("");
  const [nome, setNome] = useState("");
  const [genero, setGenero] = useState("masculino");
  const [enviando, setEnviando] = useState(false);
  const jaNaAula = new Set([
    ...a.participantes.map((p) => p.alunoId),
    ...hr.slots.map((s) => s.profile?.alunoId),
  ].filter(Boolean));
  const lista = (alunos || [])
    .filter((x) => alunoAtivo(x) && !jaNaAula.has(x.id))
    .filter((x) => !busca.trim() || String(x.nome).toLowerCase().includes(busca.trim().toLowerCase()));
  const alternar = (id) => setEscolhidos((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id]));
  const todos = lista.length > 0 && lista.every((x) => escolhidos.includes(x.id));

  const incluir = async () => {
    const sel = (alunos || []).filter((x) => escolhidos.includes(x.id));
    if (!sel.length) return;
    setEnviando(true);
    try {
      if (modo === "aqui") {
        sel.forEach((x) => hr.addSlot({ label: x.nome, initials: x.nome.slice(0, 2).toUpperCase(), fotoUrl: x.fotoUrl, profile: { alunoId: x.id, age: x.idade, weightKg: x.pesoKg, gender: x.genero, fcMax: x.fcMax } }));
        onClose();
      } else if (await a.chamarAlunos(sel.map((x) => ({ id: x.id, nome: x.nome })))) onClose();
    } finally {
      setEnviando(false);
    }
  };
  const incluirAvulso = () => {
    if (!nome.trim()) return;
    hr.addSlot({ label: nome.trim(), initials: nome.trim().slice(0, 2).toUpperCase(), profile: { age: 30, weightKg: 70, gender: genero } });
    onClose();
  };

  return (
    <Sheet title="Incluir alunos na aula" onClose={onClose}>
      <div className="flex gap-2 mb-3">
        <Chip ativo={tab === "alunos"} onClick={() => setTab("alunos")} className="flex-1">Meus alunos</Chip>
        <Chip ativo={tab === "avulso"} onClick={() => setTab("avulso")} className="flex-1">Só desta aula</Chip>
      </div>
      {tab === "alunos" ? (
        <>
          <div className="flex gap-2 mb-3" role="group" aria-label="Como os alunos entram">
            {hr.supported && <Chip ativo={modo === "aqui"} onClick={() => setModo("aqui")} className="flex-1" data-testid="modo-aqui">No meu celular</Chip>}
            <Chip ativo={modo === "app"} onClick={() => setModo("app")} className="flex-1" data-testid="modo-app">Pelo app dele</Chip>
          </div>
          <div className="text-[0.75rem] text-muted leading-relaxed mb-2.5">
            {modo === "aqui"
              ? "O bracelete de cada um conecta neste celular (toque em Conectar depois de incluir)."
              : "Cada aluno recebe o aviso, toca e entra com o bracelete e o celular dele."}
            {!hr.supported && " Este aparelho não conecta braceletes pelo navegador; por isso os alunos entram pelo app deles."}
          </div>
          <input className={`${inputCls} !mb-2`} placeholder="Buscar aluno" value={busca} onChange={(e) => setBusca(e.target.value)} aria-label="Buscar aluno" />
          {loading && !alunos ? (
            <div className="py-6 flex justify-center"><Spinner size={20} color="rgb(var(--c-marca))" /></div>
          ) : lista.length === 0 ? (
            <div className="text-[0.8125rem] text-muted py-4 text-center">{busca ? "Nenhum aluno com esse nome." : "Todos os seus alunos já estão na aula."}</div>
          ) : (
            <>
              <button onClick={() => setEscolhidos(todos ? [] : lista.map((x) => x.id))} className="min-h-[40px] text-[0.8125rem] font-extrabold text-greenText">{todos ? "Desmarcar todos" : `Marcar todos (${lista.length})`}</button>
              <div data-testid="lista-incluir" className="space-y-1.5 max-h-[38vh] overflow-y-auto">
                {lista.map((x) => {
                  const marcado = escolhidos.includes(x.id);
                  const chamado = a.esperando.some((c) => c.alunoId === x.id);
                  return (
                    <button key={x.id} onClick={() => alternar(x.id)} aria-pressed={marcado} className="w-full min-h-[48px] rounded-2xl border px-3 py-2 flex items-center gap-3 text-left toque" style={{ borderColor: marcado ? "rgb(var(--c-marca))" : undefined, background: marcado ? suave("rgb(var(--c-marca))", 12) : undefined }}>
                      <Avatar initials={String(x.nome).slice(0, 2).toUpperCase()} src={x.fotoUrl} color="rgb(var(--c-marca))" />
                      <span className="flex-1 min-w-0 font-bold text-[0.875rem] truncate">{x.nome}</span>
                      {chamado && <span className="text-[0.625rem] font-extrabold uppercase tracking-wider text-muted">chamado</span>}
                      <span className="w-6 h-6 rounded-full border flex items-center justify-center flex-shrink-0" style={{ borderColor: "rgb(var(--c-marca))", background: marcado ? "rgb(var(--c-marca))" : undefined }}>{marcado && <IconCheck size={14} color="rgb(var(--c-on-marca))" />}</span>
                    </button>
                  );
                })}
              </div>
            </>
          )}
          <PrimaryButton onClick={incluir} disabled={!escolhidos.length || enviando} data-testid="confirmar-incluir">
            {enviando ? <Spinner size={18} color="rgb(var(--c-on-marca))" /> : escolhidos.length ? `Incluir ${escolhidos.length} ${escolhidos.length === 1 ? "aluno" : "alunos"}` : "Escolha os alunos"}
          </PrimaryButton>
          {a.aula?.comecouEm && <div className="text-[0.75rem] text-muted mt-2 leading-relaxed">A aula já está rolando: quem entrar agora conta a partir do momento em que entrar.</div>}
        </>
      ) : (
        <div className="space-y-2.5">
          <Campo rotulo="Nome do participante">
            <input className={inputCls} placeholder="Ex.: Maria (visitante)" value={nome} onChange={(e) => setNome(e.target.value)} aria-label="Nome" />
          </Campo>
          <Campo rotulo="Gênero">
            <select className={inputCls} value={genero} onChange={(e) => setGenero(e.target.value)} aria-label="Gênero">
              <option value="masculino">Masculino</option>
              <option value="feminino">Feminino</option>
            </select>
          </Campo>
          <div className="text-[0.75rem] text-muted leading-relaxed">Perfil sem cadastro aparece no ranking, mas não fica no histórico de ninguém. O bracelete conecta neste celular.{!hr.supported ? " Este aparelho não conecta braceletes pelo navegador." : ""}</div>
          <PrimaryButton onClick={incluirAvulso} disabled={!nome.trim() || !hr.supported}>Incluir</PrimaryButton>
        </div>
      )}
    </Sheet>
  );
}

function SlotPendente({ slot, onConnect, onRemove }) {
  return (
    <Card className="!p-3.5">
      <div className="flex items-center gap-3">
        <Avatar initials={slot.initials} src={slot.fotoUrl} color="rgb(var(--c-marca))" />
        <div className="flex-1 min-w-0">
          <div className="font-bold text-[0.875rem] truncate">{slot.label}</div>
          <div className={`text-[0.75rem] mt-0.5 ${slot.error ? "text-coral" : "text-muted"}`}>{slot.status === "connecting" ? "Conectando…" : slot.error || "Bracelete ainda não conectado"}</div>
        </div>
        <button onClick={onConnect} disabled={slot.status === "connecting"} className="bg-green text-onGreen font-extrabold text-[0.75rem] px-3.5 min-h-[40px] rounded-full flex items-center gap-1.5 disabled:opacity-60">
          {slot.status === "connecting" ? <Spinner size={13} color="rgb(var(--c-on-marca))" /> : <IconBluetooth size={13} color="rgb(var(--c-on-marca))" />} Conectar
        </button>
        <button onClick={onRemove} aria-label={`Remover ${slot.label}`} className="w-10 h-10 flex items-center justify-center text-muted"><IconClose size={15} /></button>
      </div>
    </Card>
  );
}

export function AdicionarBracelete({ hr, onClose }) {
  const { data: alunos } = useAlunos();
  const [tab, setTab] = useState("aluno");
  const [alunoId, setAlunoId] = useState("");
  const [nome, setNome] = useState("");
  const [genero, setGenero] = useState("masculino");
  const existentes = hr.slots.map((s) => s.profile?.alunoId).filter(Boolean);
  const disponiveis = (alunos || []).filter((x) => !existentes.includes(x.id) && alunoAtivo(x));

  const confirmar = () => {
    if (tab === "aluno") {
      const x = disponiveis.find((y) => y.id === alunoId);
      if (!x) return;
      hr.addSlot({ label: x.nome, initials: x.nome.slice(0, 2).toUpperCase(), fotoUrl: x.fotoUrl, profile: { alunoId: x.id, age: x.idade, weightKg: x.pesoKg, gender: x.genero, fcMax: x.fcMax } });
    } else {
      if (!nome.trim()) return;
      hr.addSlot({ label: nome.trim(), initials: nome.trim().slice(0, 2).toUpperCase(), profile: { age: 30, weightKg: 70, gender: genero } });
    }
    onClose();
  };

  return (
    <Sheet title="Adicionar bracelete" onClose={onClose}>
      <div className="flex gap-2 mb-3">
        <Chip ativo={tab === "aluno"} onClick={() => setTab("aluno")} className="flex-1">Aluno cadastrado</Chip>
        <Chip ativo={tab === "avulso"} onClick={() => setTab("avulso")} className="flex-1">Só desta aula</Chip>
      </div>
      {tab === "aluno" ? (
        <Campo rotulo="Aluno">
          <select className={inputCls} value={alunoId} onChange={(e) => setAlunoId(e.target.value)} aria-label="Aluno">
            <option value="">Selecione o aluno</option>
            {disponiveis.map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}
          </select>
        </Campo>
      ) : (
        <div className="space-y-2.5">
          <Campo rotulo="Nome do participante">
            <input className={inputCls} placeholder="Ex.: Maria (visitante)" value={nome} onChange={(e) => setNome(e.target.value)} aria-label="Nome" />
          </Campo>
          <Campo rotulo="Gênero">
            <select className={inputCls} value={genero} onChange={(e) => setGenero(e.target.value)} aria-label="Gênero">
              <option value="masculino">Masculino</option>
              <option value="feminino">Feminino</option>
            </select>
          </Campo>
          <div className="text-[0.75rem] text-muted leading-relaxed">Perfil sem cadastro aparece no ranking, mas não fica no histórico de ninguém.</div>
        </div>
      )}
      <PrimaryButton onClick={confirmar} disabled={tab === "aluno" ? !alunoId : !nome.trim()}>Adicionar</PrimaryButton>
      <div className="text-[0.75rem] text-muted mt-2 leading-relaxed">Depois toque em Conectar e escolha o bracelete na lista do Bluetooth.</div>
    </Sheet>
  );
}

function ConfirmarFim({ a, onClose }) {
  const locais = a.participantes.filter((p) => p.origem === "local");
  const comCadastro = locais.filter((p) => p.alunoId).length;
  const remotos = a.participantes.filter((p) => p.origem === "remoto").length;
  const avulsos = locais.length - comCadastro;
  const concluir = async () => {
    const r = await a.finalizar();
    if (r) onClose();
  };
  // Sem registrar: pede um segundo toque, para o próprio descarte também não acontecer sem querer.
  const [confirmaDescarte, setConfirmaDescarte] = useState(false);
  const descartar = async () => {
    if (!confirmaDescarte) return setConfirmaDescarte(true);
    const r = await a.descartar();
    if (r) onClose();
  };
  return (
    <Sheet title="Finalizar a aula?" onClose={a.finalizando ? () => {} : onClose}>
      <div className="text-[0.875rem] leading-relaxed">
        <b>{a.aula.titulo}</b> · {a.aula.comecouEm ? mmss(a.elapsedSec) : "nem chegou a começar"}
        <div className="text-muted text-[0.8125rem] mt-1">Grava os dados de todos de uma vez e mostra o ranking da aula.</div>
      </div>
      <ul className="mt-3 space-y-2 text-[0.8125rem]">
        <li className="flex items-start gap-2"><IconCheck size={15} color="rgb(var(--c-marca-texto))" className="mt-0.5 flex-shrink-0" /> {comCadastro} {comCadastro === 1 ? "aluno com bracelete aqui será registrado" : "alunos com bracelete aqui serão registrados"} no histórico, com XP e posição.</li>
        {remotos > 0 && <li className="flex items-start gap-2"><IconCheck size={15} color="rgb(var(--c-marca-texto))" className="mt-0.5 flex-shrink-0" /> {remotos} {remotos === 1 ? "aluno no celular registra" : "alunos no celular registram"} a própria sessão sozinhos, em alguns segundos.</li>}
        {avulsos > 0 && <li className="flex items-start gap-2 text-muted"><IconClose size={14} className="mt-0.5 flex-shrink-0" /> {avulsos} {avulsos === 1 ? "perfil só desta aula não entra" : "perfis só desta aula não entram"} no histórico (sem cadastro).</li>}
        {!a.participantes.length && <li className="text-muted">Ninguém mediu nada nesta aula. Ela será encerrada sem registros.</li>}
      </ul>
      <button onClick={concluir} disabled={a.finalizando} className="btn-3d w-full mt-5 min-h-[54px] rounded-2xl font-extrabold text-[0.9375rem] flex items-center justify-center gap-2 text-white disabled:opacity-60" style={{ background: "#E0412F", ["--sombra-botao"]: "0 4px 0 #8c2417" }}>
        {a.finalizando ? <Spinner size={18} /> : <><IconStop size={16} /> Sim, finalizar e salvar tudo</>}
      </button>
      <OutlineButton onClick={onClose} disabled={a.finalizando}>Continuar a aula</OutlineButton>
      <button onClick={descartar} disabled={a.finalizando} className={`w-full min-h-[44px] mt-1 text-[0.8125rem] font-bold underline disabled:opacity-50 ${confirmaDescarte ? "text-coral" : "text-muted"}`}>
        {confirmaDescarte ? "Toque de novo: apagar a aula e não registrar nada" : "Foi sem querer? Finalizar sem registrar"}
      </button>
    </Sheet>
  );
}

// Formato da tela, pelo tamanho real: celular em pé, celular deitado (largo, mas baixo) ou tela grande (TV, notebook).
// Só a largura não basta: um celular deitado tem mais de 768 px de largura e menos de 400 de altura.
export function formatoDaTela(largura, altura) {
  const deitadoCurto = largura > altura && altura < 520;
  const tv = !deitadoCurto && largura >= 1024 && altura >= 560;
  const estreito = !deitadoCurto && largura < 768;
  return { deitadoCurto, tv, estreito };
}

function useFormatoDaTela() {
  const ler = () => (typeof window === "undefined" ? formatoDaTela(390, 800) : formatoDaTela(window.innerWidth, window.innerHeight));
  const [formato, setFormato] = useState(ler);
  useEffect(() => {
    let tempo;
    const atualizar = () => setFormato(ler());
    // O iPhone informa o tamanho antigo logo ao girar: lê de novo um instante depois.
    const aoGirar = () => {
      atualizar();
      clearTimeout(tempo);
      tempo = setTimeout(atualizar, 350);
    };
    window.addEventListener("resize", atualizar);
    window.addEventListener("orientationchange", aoGirar);
    return () => {
      clearTimeout(tempo);
      window.removeEventListener("resize", atualizar);
      window.removeEventListener("orientationchange", aoGirar);
    };
  }, []);
  return formato;
}

// Telão: tela cheia para projetar no estúdio. Mantém a tela acesa quando o navegador permite.
// Três jeitos de montar, conforme o formato: em pé (empilhado), deitado (placar à esquerda, alunos à direita) e tela grande.
function Telao({ a, onSair: aoSair }) {
  // A função de sair é recriada a cada atualização da tela; sem isto, o pedido de tela cheia e de tela acesa era refeito a cada segundo.
  const sairRef = useRef(aoSair);
  sairRef.current = aoSair;
  const onSair = useCallback(() => sairRef.current(), []);
  const { deitadoCurto, tv, estreito } = useFormatoDaTela();
  useEffect(() => {
    const soltarTela = manterTelaAcesa();
    document.documentElement.requestFullscreen?.().catch(() => {});
    const aoTecla = (e) => e.key === "Escape" && onSair();
    document.addEventListener("keydown", aoTecla);
    return () => {
      document.removeEventListener("keydown", aoTecla);
      soltarTela();
      if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    };
  }, [onSair]);

  const n = a.participantes.length;
  const comecou = !!a.aula.comecouEm;
  // O tamanho do cartão acompanha a tela e quantos alunos há: poucos alunos ocupam a altura toda (números grandes), muitos ficam
  // lado a lado, e no celular deitado (pouca altura) tudo fica compacto e rola.
  const tamCard = deitadoCurto ? "p" : tv ? (n <= 2 ? "g" : n <= 4 ? "m" : "p") : n <= 3 ? "m" : "p";
  const preencher = !deitadoCurto && n <= (tv ? 4 : 3);
  const cards = a.participantes.map((p) => <CardParticipante key={p.id} p={p} tamanho={tamCard} preencher={preencher} meta={a.gamificacao ? a.aula?.meta : null} />);
  const colunasEmPe = !tv && !deitadoCurto && n <= 3; // celular em pé com poucos alunos: um cartão por linha, cada um com bastante altura
  const aviso = !comecou && (
    <div className={`rounded-2xl border border-[#FFB020]/50 bg-[#FFB020]/10 font-semibold ${deitadoCurto ? "mb-2 px-3 py-1.5 text-[0.75rem]" : "mb-3 px-4 py-2.5 text-[0.875rem]"}`}>
      A aula ainda não começou: os braceletes só mostram o batimento. Pontos, calorias e tempo contam depois do comando de iniciar.
    </div>
  );
  const selo = comecou ? (
    <span className="inline-flex items-center gap-2 text-[0.6875rem] md:text-[0.8125rem] font-extrabold tracking-[0.18em] text-[#FF6B6B]"><span className="ponto-ao-vivo" /> AO VIVO</span>
  ) : (
    <span data-testid="telao-preparacao" className="inline-flex items-center gap-2 text-[0.6875rem] md:text-[0.8125rem] font-extrabold tracking-[0.18em] text-[#FFB020]"><span className="ponto-ao-vivo" style={{ background: "#FFB020", animation: "none" }} /> SALA DE PREPARAÇÃO</span>
  );
  const cabecalho = (
    <div className={`flex items-start justify-between gap-3 ${deitadoCurto ? "mb-2" : "mb-4"}`}>
      <div className="min-w-0">
        {selo}
        <div className="font-display font-bold leading-tight truncate" style={{ fontSize: tv ? "clamp(1.75rem, 3vw, 2.5rem)" : deitadoCurto ? "1.125rem" : "1.5rem" }}>{a.aula.titulo}</div>
      </div>
      <div className="flex items-center gap-3 flex-shrink-0">
        <div className="text-right">
          <div className="font-num leading-none tabular-nums" style={{ fontSize: tv ? "clamp(3.5rem, 6vw, 5rem)" : deitadoCurto ? "2.25rem" : "3rem" }}>{comecou ? mmss(a.elapsedSec) : "--:--"}</div>
          {a.aula.roomCode && <div className={`text-muted font-semibold ${deitadoCurto ? "text-[0.6875rem]" : "text-[0.8125rem]"}`}>Código <b className="text-ink tracking-widest">{a.aula.roomCode}</b></div>}
        </div>
        <button onClick={onSair} aria-label="Sair do telão" className={`rounded-full border border-line text-muted flex-shrink-0 ${deitadoCurto ? "p-2" : "p-3"}`}>
          <IconClose size={deitadoCurto ? 18 : 22} />
        </button>
      </div>
    </div>
  );
  const metaDaAula = a.gamificacao ? a.aula?.meta : null;
  const energia = <EnergiaTurma pontos={a.totais.pontos} presentes={a.totais.presentes} config={a.energiaTurma.config} grande={tv} compacto={!tv} />;
  const metas = metaDaAula && n > 0 ? <div className={tv ? "" : "mt-2"}><PlacarMetas participantes={a.participantes} meta={metaDaAula} grande={tv} compacto={!tv} /></div> : null;
  const kcal = n > 0 ? <div className={tv ? "" : "mt-2"}><CaloriasTotais lista={a.participantes} rotulo="Calorias da turma" grande={tv} compacto={!tv} /></div> : null;
  const zonas = <div className={`rounded-[22px] border border-line bg-surface ${tv ? "p-5 flex flex-col justify-center flex-1" : "px-3 py-2.5 mt-2"}`}><ResumoZonas lista={a.participantes} grande={tv} /></div>;
  // Tela grande: energia à esquerda; meta da turma e zonas empilhadas à direita, sem deixar buraco na grade.
  const placar = tv ? (
    <>
      <div className="flex flex-col gap-4">{energia}</div>
      <div className="flex flex-col gap-4">{kcal}{metas}{zonas}</div>
    </>
  ) : (
    <>
      {energia}
      {kcal}
      {metas}
      {zonas}
    </>
  );

  // Deitado: o placar (energia e zonas) fica à esquerda e os alunos, à direita, rolando sozinhos. Nada empurra nada para baixo.
  if (deitadoCurto) {
    return (
      <div data-testid="telao" data-formato="deitado" className="fixed inset-0 z-[70] flex flex-col p-3 text-ink overflow-hidden" style={{ background: "rgb(var(--c-bg))" }} role="dialog" aria-modal="true" aria-label="Telão da aula">
        {cabecalho}
        {aviso}
        <FaixaCelebracao eventos={a.celebracoes} />
        <div className="flex-1 min-h-0 grid gap-3" style={{ gridTemplateColumns: "minmax(0, 40%) minmax(0, 1fr)" }}>
          <div className="min-w-0 overflow-y-auto">{placar}</div>
          <div data-testid="grade-telao" className="min-w-0 overflow-y-auto content-start" style={gradeDaTurma(n, true)}>{cards}</div>
        </div>
      </div>
    );
  }

  // Em pé ou tela grande: o cabeçalho e o placar ficam no alto e a grade de alunos ocupa TODO o resto da altura (cada cartão
  // cresce para preencher), em vez de deixar um vazio embaixo quando há poucos alunos. Com muitos alunos, rola.
  return (
    <div data-testid="telao" data-formato={tv ? "grande" : "em-pe"} className="fixed inset-0 z-[70] overflow-y-auto text-ink" style={{ background: "rgb(var(--c-bg))" }} role="dialog" aria-modal="true" aria-label="Telão da aula">
      <FaixaCelebracao eventos={a.celebracoes} />
      <div className={`min-h-full flex flex-col ${tv ? "p-8" : "p-4"}`}>
        {cabecalho}
        {tv ? (
          <div className="grid gap-4 lg:grid-cols-[1fr_1.4fr] mb-5">{placar}</div>
        ) : (
          <div className="mb-3">{placar}</div>
        )}
        {aviso}
        <div data-testid="grade-telao" className="flex-1" style={{ ...gradeDaTurma(n, true), ...(colunasEmPe ? { gridTemplateColumns: "1fr" } : {}), gridAutoRows: preencher ? "minmax(min-content, 1fr)" : undefined, minHeight: preencher ? 0 : undefined }}>{cards}</div>
      </div>
    </div>
  );
}
