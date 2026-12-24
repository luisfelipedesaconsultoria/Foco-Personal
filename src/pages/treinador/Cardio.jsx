import { useSempreEscuro } from "../../hooks/useSempreEscuro";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Titulo } from "../../components/Campo";
import { useAulaTreinador } from "../../context/AulaTreinador";
import { useAlunos } from "../../hooks/useData";
import { mmss } from "../../lib/aoVivo";
import { LIMITE_ALERTA } from "../../lib/aoVivo";
import { ResumoZonas, StatTile } from "../../components/aula/AulaUI";
import { CardParticipante, EnergiaTurma, PlacarMetas, FaixaCelebracao, CaloriasTotais } from "../../components/aula/CardsAula";
import { NIVEIS_ENERGIA, ENERGIA_MIN, ENERGIA_MAX, totalDaEnergia, marcosDaTurma } from "../../lib/gamificacao";
import { HistoricoAulasTreinador } from "../../components/aula/HistoricoAulas";
import { Card, Avatar, Chip, PrimaryButton, OutlineButton, Sheet, SectionLabel, Spinner, inputCls, Campo, TextoDestacado, BotaoPequeno } from "../../components/ui";
import { useToast } from "../../components/Toast";
import { suave } from "../../lib/tema";
import { SeletorMeta } from "../../components/aula/MetaUI";
import TelaoCompacto from "../../components/aula/TelaoCompacto";
import { AvisoDaAula, AVISO_VAZIO, AVISO_AO_ABRIR, avisoParaEnvio, avisoInvalido } from "../../components/aula/AvisoAula";
import PassoBluefy from "../../components/PassoBluefy";
import { rotuloMeta } from "../../lib/metas";
import { IconBluetooth, IconPeople, IconCopy, IconClose, IconPlay, IconStop, IconPlus, IconExpand, IconHeartbeat, IconBolt, IconFlame, IconCheck } from "../../icons";
import { alunoAtivo } from "../../lib/situacaoAluno";
import FormAvulso, { AVULSO_VAZIO, validarAvulso } from "../../components/ParticipanteAvulso";
import { manterTelaAcesa } from "../../lib/telaAcesa";
import { CORES } from "../../lib/cores";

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
        <Spinner size={24} color="rgb(var(--cor-marca))" />
      </div>
    );
  }
  return <div className="px-[18px] pt-6 pb-4 page-enter">{a.ativa ? <AulaAtiva a={a} /> : <SemAula a={a} />}</div>;
}

// ---------------- Sem aula: iniciar e histórico ----------------

function SemAula({ a }) {
  const [titulo, setTitulo] = useState(tituloSugerido);
  const [meta, setMeta] = useState(null); // a meta da aula, escolhida antes de começar
  const [aviso, setAviso] = useState(AVISO_AO_ABRIR); // abrir a sala avisa os alunos, salvo recusa explícita do personal
  const iniciar = (e) => {
    e.preventDefault();
    if (avisoInvalido(aviso)) return;
    a.iniciar(titulo, a.gamificacao ? meta : null, avisoParaEnvio(aviso));
  };
  return (
    <>
      <Titulo>Aula ao vivo</Titulo>
      <form onSubmit={iniciar} className="relative rounded-folha border overflow-hidden p-5" style={{ borderColor: suave("rgb(var(--cor-marca))", 45), background: "rgb(var(--cor-marca) / 0.22)" }}>
        <span className="absolute -right-6 -top-6 opacity-[0.10] text-marca-texto" aria-hidden="true"><IconHeartbeat size={170} /></span>
        <div className="relative">
          <div className="w-12 h-12 rounded-cartao bg-marca text-sobre-marca flex items-center justify-center batida" style={{ animationDuration: "1.1s" }}>
            <IconHeartbeat size={24} />
          </div>
          <div className="font-display font-bold text-titulo mt-3 leading-tight">Vamos montar a sala?</div>
          <div className="text-apoio text-texto-2 mt-1.5 leading-relaxed">
            Os alunos entram pelo app com um toque, ou você conecta os braceletes aqui. Cada um ganha XP e a aula fica registrada para você e para eles. O relógio só começa quando você der o comando de iniciar: até lá dá para conferir quem está logado e se cada bracelete está lendo.
          </div>
          <label className="block text-legenda font-bold text-texto-2 mt-4">
            Nome da aula
            <input className={`${inputCls} mt-1.5`} value={titulo} onChange={(e) => setTitulo(e.target.value)} maxLength={80} placeholder="Ex.: Funcional das 18h" aria-label="Nome da aula" />
          </label>
          {a.gamificacao && (
            <div className="mt-4 rounded-cartao border border-linha/70 bg-superficie/70 p-3.5">
              <SeletorMeta valor={meta} onChange={setMeta} titulo="Meta da aula (opcional)" />
              <TextoDestacado compacto className="mt-2" texto={"Vale para todos os alunos. Cada um vê o próprio progresso e o resultado de cada um aparece no card dele depois da aula."} />
            </div>
          )}
          <AvisoDaAula valor={aviso} onChange={setAviso} rotulo="Avisar os alunos agora?" ajuda="Desligado: ninguém é avisado e a sala abre em silêncio, bom para testar." />
          <PrimaryButton type="submit" disabled={a.iniciando || avisoInvalido(aviso)} className="!mt-4">
            {a.iniciando ? <Spinner size={18} color="rgb(var(--cor-on-marca))" /> : <><IconPlay size={18} /> Abrir sala da aula</>}
          </PrimaryButton>
          <PassoBluefy supported={a.hr.supported} compacto className="mt-3" />
        </div>
      </form>

      <SectionLabel>Histórico de aulas</SectionLabel>
      <HistoricoAulasTreinador versao={a.versao} />
    </>
  );
}

// ---------------- Aula em andamento ----------------

function AulaAtiva({ a }) {
  useSempreEscuro();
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
      <div className="relative rounded-folha border overflow-hidden p-5" style={{ borderColor: "rgb(255 59 59 / 0.45)", background: "rgb(255 59 59 / 0.16) 62%)" }}>
        <div className="flex items-center justify-between">
          {aula.comecouEm ? (
            <span className="inline-flex items-center gap-2 text-selo font-extrabold tracking-[0.16em] text-erro">
              <span className="ponto-ao-vivo" /> AO VIVO
            </span>
          ) : (
            <span data-testid="sala-preparacao" className="inline-flex items-center gap-2 text-selo font-extrabold tracking-[0.16em] text-alerta">
              <span className="ponto-ao-vivo" style={{ background: CORES.alerta, animation: "none" }} /> SALA DE PREPARAÇÃO
            </span>
          )}
          <span className="font-num text-[2.5rem] leading-none tabular-nums" aria-label={aula.comecouEm ? "Tempo de aula" : "A aula ainda não começou"} data-testid="relogio-aula">{aula.comecouEm ? mmss(elapsedSec) : "--:--"}</span>
        </div>
        <div className="font-display font-bold text-titulo mt-1 leading-tight">{aula.titulo}</div>
        {aula.meta && <div data-testid="meta-da-aula" className="inline-flex items-center gap-1.5 mt-1.5 rounded-selo px-3 py-1 text-legenda font-extrabold" style={{ color: CORES.marcaTexto, background: suave(CORES.marcaTexto, 16) }}>Meta da aula: {rotuloMeta(aula.meta)}</div>}
        {aula.roomCode && (
          <div className="mt-3 flex items-center justify-between rounded-cartao bg-superficie/70 border border-linha/70 px-3.5 py-2.5">
            <div>
              <div className="text-selo font-extrabold uppercase tracking-wider text-texto-2">Código da sala</div>
              <div className="font-num text-numero-grande leading-none text-marca-texto tracking-wider">{aula.roomCode}</div>
            </div>
            <button onClick={copiar} aria-label="Copiar código da sala" className="w-11 h-11 rounded-controle bg-marca-fraca flex items-center justify-center">
              <IconCopy size={18} color="rgb(var(--cor-marca))" />
            </button>
          </div>
        )}
        <TextoDestacado compacto className="mt-2.5" texto={"Os alunos veem esta aula no app deles e entram com um toque. O código serve de apoio."} />
        {!aula.comecouEm && <Preparacao a={a} onIncluir={() => setAdicionando(true)} />}
        {aula.comecouEm && (
          <button onClick={() => setConfirmando(true)} data-testid="finalizar-topo" className="mt-3 w-full min-h-[44px] rounded-controle border border-erro/60 text-erro font-extrabold text-apoio inline-flex items-center justify-center gap-2">
            <IconStop size={14} /> Finalizar e salvar a aula completa
          </button>
        )}
        <div className="grid grid-cols-3 gap-2 mt-4">
          <StatTile icone={IconPeople} valor={totais.presentes} rotulo="na aula" />
          <StatTile icone={IconFlame} valor={totais.calorias} rotulo="kcal" cor={CORES.alerta} />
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
        <div role="alert" className="mt-3 rounded-cartao border border-erro bg-erro/10 p-3 text-legenda font-bold text-erro">
          {emAlerta.length === 1 ? `${emAlerta[0].nome} está` : `${emAlerta.length} alunos estão`} acima de {Math.round(LIMITE_ALERTA * 100)}% da FC máxima.
        </div>
      )}
      {a.salaErro && <div role="alert" className="mt-3 rounded-cartao border border-erro/50 p-3 text-legenda text-erro font-semibold">{a.salaErro}</div>}

      {/* Ranking ao vivo */}
      <div className="flex items-center justify-between mt-6 mb-2.5">
        <div className="font-display font-bold text-secao">Ranking ao vivo</div>
        {participantes.length > 1 && (
          <div className="flex gap-1.5">
            <Chip ativo={ordem === "ranking"} onClick={() => setOrdem("ranking")} style={{ minHeight: 34, paddingInline: 12, fontSize: "0.75rem" }}>Ranking</Chip>
            <Chip ativo={ordem === "alerta"} onClick={() => setOrdem("alerta")} style={{ minHeight: 34, paddingInline: 12, fontSize: "0.75rem" }}>Alertas</Chip>
          </div>
        )}
      </div>
      {!aula.comecouEm && (
        <div data-testid="aviso-nao-comecou" className="mb-3 rounded-cartao border border-alerta/50 bg-alerta/10 p-3.5">
          <div className="text-apoio leading-relaxed"><b>A aula ainda não começou.</b> Por isso os braceletes só mostram o batimento: pontos, calorias e tempo ficam em zero até o comando de iniciar.</div>
          <PrimaryButton onClick={() => a.comecar()} disabled={a.comecando} className="!mt-2.5 !min-h-[48px]">
            {a.comecando ? <Spinner size={16} color="rgb(var(--cor-on-marca))" /> : <><IconPlay size={16} /> Iniciar aula agora</>}
          </PrimaryButton>
        </div>
      )}
      {participantes.length === 0 ? (
        <Card className="text-center !p-6 flex flex-col items-center gap-2.5">
          <div className="w-12 h-12 rounded-controle bg-marca-fraca text-marca-texto flex items-center justify-center"><IconPeople size={22} /></div>
          <div className="font-bold text-corpo">Aguardando alunos</div>
          <TextoDestacado compacto texto={"Peça para entrarem pelo app (Treino, Cardio) ou conecte um bracelete aqui embaixo. Eles aparecem no ranking assim que houver leitura."} />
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
                      <BotaoPequeno onClick={() => hr.reconectarSlot(p.id)} className="gap-1">
                        <IconBluetooth size={12} /> {p.status === "reconnecting" ? "Reconectar agora" : "Reconectar"}
                      </BotaoPequeno>
                    )}
                    {p.status === "idle" && (
                      <BotaoPequeno onClick={() => hr.connectSlot(p.id)}>Trocar bracelete</BotaoPequeno>
                    )}
                    {(p.quedas > 0 || p.travou > 0) && (
                      <span data-testid="quedas-bracelete" className="text-selo text-texto-2">{p.quedas > 0 ? `caiu ${p.quedas}×` : ""}{p.quedas > 0 && p.travou > 0 ? " · " : ""}{p.travou > 0 ? `travou ${p.travou}× (refeito sozinho)` : ""}</span>
                    )}
                    <BotaoPequeno onClick={() => a.liberarLocal(p.id)}>Finalizar e salvar</BotaoPequeno>
                  </>
                ) : (
                  <BotaoPequeno onClick={() => a.removerRemoto(p.alunoId)}>Remover da sala</BotaoPequeno>
                )
              }
            />
          ))}
        </div>
      )}

      {/* Alunos chamados que ainda não entraram */}
      {a.esperando.length > 0 && (
        <div data-testid="alunos-chamados" className="mt-3 rounded-cartao border border-linha/70 bg-superficie-2/60 px-3.5 py-3">
          <div className="text-legenda font-extrabold tracking-wider uppercase text-texto-2">Chamados, ainda não entraram</div>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {a.esperando.map((c) => (
              <span key={c.alunoId} className="inline-flex items-center gap-1.5 rounded-selo bg-superficie px-3 py-1 text-apoio font-bold">{String(c.nome).split(" ")[0]}</span>
            ))}
          </div>
          <BotaoPequeno onClick={() => a.chamarAlunos(a.esperando.map((c) => ({ id: c.alunoId, nome: c.nome })))} className="mt-2">Chamar de novo</BotaoPequeno>
        </div>
      )}

      {/* Braceletes à espera de conexão */}
      {pendentes.length > 0 && (
        <div className="space-y-2.5 mt-3">
          <div className="f-secao mt-4"><h2>Braceletes para conectar</h2></div>
          {pendentes.map((s) => (
            <SlotPendente key={s.id} slot={s} onConnect={() => hr.connectSlot(s.id)} onRemove={() => hr.removeSlot(s.id)} />
          ))}
        </div>
      )}

      <div className="grid grid-cols-2 gap-2.5 mt-4">
        <OutlineButton onClick={() => setAdicionando(true)} data-testid="incluir-alunos" className="!mt-0"><IconPlus size={16} /> Incluir alunos</OutlineButton>
        <OutlineButton onClick={() => setTelao(true)} className="!mt-0" disabled={!participantes.length}><IconExpand size={16} /> Telão</OutlineButton>
      </div>
      {/* Uma ação principal por estado: antes de começar ela é "Iniciar aula"; depois de começar, "Finalizar". Fora do seu momento, finalizar fica discreto. */}
      {aula.comecouEm ? (
        <button onClick={() => setConfirmando(true)} className="btn-3d w-full mt-3 min-h-[54px] rounded-cartao font-extrabold text-corpo flex items-center justify-center gap-2 text-white" style={{ background: CORES.erroFill, ["--sombra-botao"]: "0 4px 0 #8c2417" }}>
          <IconStop size={17} /> Finalizar e salvar a aula completa
        </button>
      ) : (
        <button onClick={() => setConfirmando(true)} className="mt-3 w-full min-h-[44px] rounded-controle border border-erro/60 text-erro font-extrabold text-apoio inline-flex items-center justify-center gap-2">
          <IconStop size={14} /> Finalizar e salvar a aula completa
        </button>
      )}
      <TextoDestacado compacto className="mt-2 text-center" texto={"A aula continua ligada se você abrir outras telas. Só termina quando você finalizar."} />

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
      <div data-testid="ajustar-energia-painel" className="text-apoio text-texto-2 leading-relaxed">
        A régua da energia acompanha o tamanho da aula: hoje são <b className="text-texto">{n} {n === 1 ? "aluno" : "alunos"}</b>. Quanto mais alunos, mais pontos para chegar ao topo.
      </div>
      <div className="flex gap-2 mt-3" role="group" aria-label="Como a régua é definida">
        <Chip ativo={modo === "auto"} onClick={() => setModo("auto")} className="flex-1" data-testid="energia-automatica">Automática</Chip>
        <Chip ativo={modo === "manual"} onClick={() => setModo("manual")} className="flex-1" data-testid="energia-manual">Eu defino</Chip>
      </div>
      {modo === "auto" ? (
        <div className="grid grid-cols-3 gap-2 mt-3" role="group" aria-label="Nível da aula">
          {Object.entries(NIVEIS_ENERGIA).map(([k, v]) => (
            <button key={k} type="button" aria-pressed={nivel === k} onClick={() => setNivel(k)} data-testid={`energia-nivel-${k}`} className="rounded-cartao border-2 px-2 py-2.5 text-center toque" style={{ borderColor: nivel === k ? "rgb(var(--cor-marca))" : "rgb(var(--cor-linha))", background: nivel === k ? "rgb(var(--cor-marca) / 0.12)" : undefined }}>
              <div className="font-bold text-corpo">{v.rotulo}</div>
              <div className="font-num text-secao leading-tight mt-0.5">{n * v.porAluno}</div>
              <div className="text-selo text-texto-2">{v.porAluno} por aluno</div>
            </button>
          ))}
        </div>
      ) : (
        <div className="mt-3">
          <label className="block text-legenda font-bold text-texto-2">
            Pontos para chegar ao topo
            <input data-testid="energia-total" className={`${inputCls} mt-1.5`} inputMode="numeric" value={valor} onChange={(e) => setValor(e.target.value.replace(/\D/g, "").slice(0, 5))} aria-label="Total de pontos da turma" />
          </label>
          <div className="flex flex-wrap gap-1.5 mt-2">
            {[0.5, 1, 1.5, 2].map((f) => (
              <button key={f} type="button" onClick={() => setValor(String(Math.max(ENERGIA_MIN, Math.round((n * 250 * f) / 5) * 5)))} className="min-h-[36px] px-3 rounded-controle border border-linha text-legenda font-bold text-texto-2">{Math.max(ENERGIA_MIN, Math.round((n * 250 * f) / 5) * 5)}</button>
            ))}
          </div>
          {!valido && <div role="alert" className="text-legenda text-erro mt-2">Digite entre {ENERGIA_MIN} e {ENERGIA_MAX} pontos.</div>}
        </div>
      )}
      <div className="mt-4 rounded-cartao bg-superficie-2 px-3.5 py-3" data-testid="energia-previa">
        <div className="text-selo font-extrabold tracking-wider uppercase text-texto-2">Marcos desta aula</div>
        <ul className="mt-1.5 space-y-1">
          {marcos.map((m) => (
            <li key={m.pts} className="flex items-center justify-between text-apoio"><span className="font-semibold">{m.nome}</span><span className="font-num tabular-nums">{m.pts} pts</span></li>
          ))}
        </ul>
      </div>
      <PrimaryButton onClick={salvar} disabled={!valido} data-testid="salvar-energia">Salvar</PrimaryButton>
      <TextoDestacado compacto className="mt-2 text-center" texto={"Vale só para esta aula. Os pontos já feitos continuam; só a régua muda."} />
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
    <div data-testid="preparacao" className="mt-4 rounded-cartao border border-alerta/50 bg-alerta/10 p-3.5">
      <div className="font-bold text-corpo">Confira antes de começar</div>
      <TextoDestacado compacto className="mt-1" texto={"O tempo ainda não está correndo. Inclua os alunos que vão participar (ou peça para entrarem pelo app) e confira os braceletes; quando estiver tudo pronto, inicie."} />
      <ul className="mt-2.5 space-y-1.5 text-apoio">
        <li className="flex items-start gap-2"><IconCheck size={15} color="rgb(var(--cor-marca-texto))" className="mt-0.5 flex-shrink-0" /> {participantes.length} na sala (logados no app ou com bracelete aqui)</li>
        <li className="flex items-start gap-2"><IconHeartbeat size={15} className="mt-0.5 flex-shrink-0" /> {lendo.length} com o bracelete lendo o batimento</li>
        {faltam.length > 0 && (
          <li className="flex items-start gap-2 text-alerta"><IconClose size={14} className="mt-0.5 flex-shrink-0" /> Ainda sem leitura: {faltam.slice(0, 4).map((p) => String(p.nome).split(" ")[0]).join(", ")}{faltam.length > 4 ? ` e mais ${faltam.length - 4}` : ""}</li>
        )}
      </ul>
      <OutlineButton onClick={onIncluir} data-testid="incluir-alunos-preparacao" className="!mt-3.5"><IconPlus size={16} /> Incluir alunos na aula</OutlineButton>
      {mostrarAviso ? (
        <AvisoDaAula valor={aviso} onChange={setAviso} rotulo="Avisar que a aula começou" ajuda="Desligado: só quem já está na sala vê o relógio começar." placeholder="Ex.: Começamos! Entre pelo app." />
      ) : (
        <BotaoPequeno type="button" onClick={() => { setMostrarAviso(true); setAviso({ ...AVISO_VAZIO, ativo: true, alunoIds: a.aula?.avisoPara || null }); }} data-testid="avisar-que-comecou" className="mt-2.5">Avisar os alunos no sininho que a aula começou</BotaoPequeno>
      )}
      <PrimaryButton onClick={() => !avisoInvalido(aviso) && comecar(avisoParaEnvio(aviso))} disabled={comecando || avisoInvalido(aviso)} data-testid="iniciar-aula" className="!mt-2.5">
        {comecando ? <Spinner size={18} color="rgb(var(--cor-on-marca))" /> : <><IconPlay size={18} /> Iniciar aula agora</>}
      </PrimaryButton>
      <div className="text-selo text-texto-2 mt-2 text-center leading-relaxed">Ao iniciar, o relógio começa para todos ao mesmo tempo e a medição de cada aluno vai do zero.</div>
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
  const [avulso, setAvulso] = useState(AVULSO_VAZIO);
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
    const v = validarAvulso(avulso);
    if (!v.ok) return;
    hr.addSlot(v.slot);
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
          <div className="text-legenda text-texto-2 leading-relaxed mb-2.5">
            {modo === "aqui"
              ? "O bracelete de cada um conecta neste celular (toque em Conectar depois de incluir)."
              : "Cada aluno recebe o aviso, toca e entra com o bracelete e o celular dele."}
            {!hr.supported && " Este aparelho não conecta braceletes pelo navegador; por isso os alunos entram pelo app deles."}
          </div>
          <input className={`${inputCls} !mb-2`} placeholder="Buscar aluno" value={busca} onChange={(e) => setBusca(e.target.value)} aria-label="Buscar aluno" />
          {loading && !alunos ? (
            <div className="py-6 flex justify-center"><Spinner size={20} color="rgb(var(--cor-marca))" /></div>
          ) : lista.length === 0 ? (
            <div className="text-apoio text-texto-2 py-4 text-center">{busca ? "Nenhum aluno com esse nome." : "Todos os seus alunos já estão na aula."}</div>
          ) : (
            <>
              <BotaoPequeno onClick={() => setEscolhidos(todos ? [] : lista.map((x) => x.id))}>{todos ? "Desmarcar todos" : `Marcar todos (${lista.length})`}</BotaoPequeno>
              <div data-testid="lista-incluir" className="space-y-1.5 max-h-[38vh] overflow-y-auto">
                {lista.map((x) => {
                  const marcado = escolhidos.includes(x.id);
                  const chamado = a.esperando.some((c) => c.alunoId === x.id);
                  return (
                    <button key={x.id} onClick={() => alternar(x.id)} aria-pressed={marcado} className="w-full min-h-[48px] rounded-cartao border px-3 py-2 flex items-center gap-3 text-left toque" style={{ borderColor: marcado ? "rgb(var(--cor-marca))" : undefined, background: marcado ? suave("rgb(var(--cor-marca))", 12) : undefined }}>
                      <Avatar initials={String(x.nome).slice(0, 2).toUpperCase()} src={x.fotoUrl} color="rgb(var(--cor-marca))" />
                      <span className="flex-1 min-w-0 font-bold text-corpo break-words">{x.nome}</span>
                      {chamado && <span className="text-selo font-extrabold uppercase tracking-wider text-texto-2">chamado</span>}
                      <span className="w-6 h-6 rounded-controle border flex items-center justify-center flex-shrink-0" style={{ borderColor: "rgb(var(--cor-marca))", background: marcado ? "rgb(var(--cor-marca))" : undefined }}>{marcado && <IconCheck size={14} color="rgb(var(--cor-on-marca))" />}</span>
                    </button>
                  );
                })}
              </div>
            </>
          )}
          <PrimaryButton onClick={incluir} disabled={!escolhidos.length || enviando} data-testid="confirmar-incluir">
            {enviando ? <Spinner size={18} color="rgb(var(--cor-on-marca))" /> : escolhidos.length ? `Incluir ${escolhidos.length} ${escolhidos.length === 1 ? "aluno" : "alunos"}` : "Escolha os alunos"}
          </PrimaryButton>
          {a.aula?.comecouEm && <div className="text-legenda text-texto-2 mt-2 leading-relaxed">A aula já está rolando: quem entrar agora conta a partir do momento em que entrar.</div>}
        </>
      ) : (
        <div className="space-y-2.5">
          <FormAvulso valor={avulso} onChange={setAvulso} />
          <div className="text-legenda text-texto-2 leading-relaxed">O bracelete conecta neste celular.{!hr.supported ? " Este aparelho não conecta braceletes pelo navegador." : ""}</div>
          <PrimaryButton onClick={incluirAvulso} disabled={!validarAvulso(avulso).ok || !hr.supported}>Incluir</PrimaryButton>
        </div>
      )}
    </Sheet>
  );
}

function SlotPendente({ slot, onConnect, onRemove }) {
  return (
    <Card className="!p-3.5">
      <div className="flex items-center gap-3">
        <Avatar initials={slot.initials} src={slot.fotoUrl} color="rgb(var(--cor-marca))" />
        <div className="flex-1 min-w-0">
          <div className="font-bold text-corpo break-words">{slot.label}</div>
          <div className={`text-legenda mt-0.5 ${slot.error ? "text-erro" : "text-texto-2"}`}>{slot.status === "connecting" ? "Conectando…" : slot.error || "Bracelete ainda não conectado"}</div>
        </div>
        <button onClick={onConnect} disabled={slot.status === "connecting"} className="bg-marca text-sobre-marca font-extrabold text-legenda px-3.5 min-h-[40px] rounded-controle flex items-center gap-1.5 disabled:opacity-60">
          {slot.status === "connecting" ? <Spinner size={13} color="rgb(var(--cor-on-marca))" /> : <IconBluetooth size={13} color="rgb(var(--cor-on-marca))" />} Conectar
        </button>
        <button onClick={onRemove} aria-label={`Remover ${slot.label}`} className="w-10 h-10 flex items-center justify-center text-texto-2"><IconClose size={15} /></button>
      </div>
    </Card>
  );
}

export function AdicionarBracelete({ hr, onClose }) {
  const { data: alunos } = useAlunos();
  const [tab, setTab] = useState("aluno");
  const [alunoId, setAlunoId] = useState("");
  const [avulso, setAvulso] = useState(AVULSO_VAZIO);
  const avulsoV = validarAvulso(avulso);
  const existentes = hr.slots.map((s) => s.profile?.alunoId).filter(Boolean);
  const disponiveis = (alunos || []).filter((x) => !existentes.includes(x.id) && alunoAtivo(x));

  const confirmar = () => {
    if (tab === "aluno") {
      const x = disponiveis.find((y) => y.id === alunoId);
      if (!x) return;
      hr.addSlot({ label: x.nome, initials: x.nome.slice(0, 2).toUpperCase(), fotoUrl: x.fotoUrl, profile: { alunoId: x.id, age: x.idade, weightKg: x.pesoKg, gender: x.genero, fcMax: x.fcMax } });
    } else {
      if (!avulsoV.ok) return;
      hr.addSlot(avulsoV.slot);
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
        <FormAvulso valor={avulso} onChange={setAvulso} />
      )}
      <PrimaryButton onClick={confirmar} disabled={tab === "aluno" ? !alunoId : !avulsoV.ok}>Adicionar</PrimaryButton>
      <div className="text-legenda text-texto-2 mt-2 leading-relaxed">Depois toque em Conectar e escolha o bracelete na lista do Bluetooth.</div>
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
      <div className="text-corpo leading-relaxed">
        <b>{a.aula.titulo}</b> · {a.aula.comecouEm ? mmss(a.elapsedSec) : "nem chegou a começar"}
        <div className="text-texto-2 text-apoio mt-1">Grava os dados de todos de uma vez e mostra o ranking da aula.</div>
      </div>
      <ul className="mt-3 space-y-2 text-apoio">
        <li className="flex items-start gap-2"><IconCheck size={15} color="rgb(var(--cor-marca-texto))" className="mt-0.5 flex-shrink-0" /> {comCadastro} {comCadastro === 1 ? "aluno com bracelete aqui será registrado" : "alunos com bracelete aqui serão registrados"} no histórico, com XP e posição.</li>
        {remotos > 0 && <li className="flex items-start gap-2"><IconCheck size={15} color="rgb(var(--cor-marca-texto))" className="mt-0.5 flex-shrink-0" /> {remotos} {remotos === 1 ? "aluno no celular registra" : "alunos no celular registram"} a própria sessão sozinhos, em alguns segundos.</li>}
        {avulsos > 0 && <li className="flex items-start gap-2 text-texto-2"><IconClose size={14} className="mt-0.5 flex-shrink-0" /> {avulsos} {avulsos === 1 ? "perfil só desta aula não entra" : "perfis só desta aula não entram"} no histórico (sem cadastro).</li>}
        {!a.participantes.length && <li className="text-texto-2">Ninguém mediu nada nesta aula. Ela será encerrada sem registros.</li>}
      </ul>
      <button onClick={concluir} disabled={a.finalizando} className="btn-3d w-full mt-5 min-h-[54px] rounded-cartao font-extrabold text-corpo flex items-center justify-center gap-2 text-white disabled:opacity-60" style={{ background: CORES.erroFill, ["--sombra-botao"]: "0 4px 0 #8c2417" }}>
        {a.finalizando ? <Spinner size={18} /> : <><IconStop size={16} /> Sim, finalizar e salvar tudo</>}
      </button>
      <OutlineButton onClick={onClose} disabled={a.finalizando}>Continuar a aula</OutlineButton>
      <button onClick={descartar} disabled={a.finalizando} className={`w-full min-h-[44px] mt-1 text-apoio font-bold underline disabled:opacity-50 ${confirmaDescarte ? "text-erro" : "text-texto-2"}`}>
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
  return { deitadoCurto, tv, estreito, paisagem: largura > altura };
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
  useSempreEscuro();
  // A função de sair é recriada a cada atualização da tela; sem isto, o pedido de tela cheia e de tela acesa era refeito a cada segundo.
  const sairRef = useRef(aoSair);
  sairRef.current = aoSair;
  const onSair = useCallback(() => sairRef.current(), []);
  const { tv, paisagem } = useFormatoDaTela();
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

  // Celular (em pé ou deitado) e telas pequenas: layout compacto, tudo na tela, sem rolagem (ver TelaoCompacto).
  if (!tv) return <TelaoCompacto a={a} onSair={onSair} deitado={paisagem} />;

  const n = a.participantes.length;
  const comecou = !!a.aula.comecouEm;
  // TV e notebook: o tamanho do cartão acompanha quantos alunos há; poucos ocupam a altura toda (números grandes).
  const tamCard = n <= 2 ? "g" : n <= 4 ? "m" : "p";
  const preencher = n <= 4;
  const cards = a.participantes.map((p) => <CardParticipante key={p.id} p={p} tamanho={tamCard} preencher={preencher} meta={a.gamificacao ? a.aula?.meta : null} />);
  const aviso = !comecou && (
    <div className="mb-3 rounded-cartao border border-alerta/50 bg-alerta/10 font-semibold px-4 py-2.5 text-corpo">
      A aula ainda não começou: os braceletes só mostram o batimento. Pontos, calorias e tempo contam depois do comando de iniciar.
    </div>
  );
  const selo = comecou ? (
    <span className="inline-flex items-center gap-2 text-apoio font-extrabold tracking-[0.18em] text-erro"><span className="ponto-ao-vivo" /> AO VIVO</span>
  ) : (
    <span data-testid="telao-preparacao" className="inline-flex items-center gap-2 text-apoio font-extrabold tracking-[0.18em] text-alerta"><span className="ponto-ao-vivo" style={{ background: CORES.alerta, animation: "none" }} /> SALA DE PREPARAÇÃO</span>
  );
  const cabecalho = (
    <div className="flex items-start justify-between gap-3 mb-4">
      <div className="min-w-0">
        {selo}
        <div className="font-display font-bold leading-tight break-words" style={{ fontSize: "clamp(1.75rem, 3vw, 2.5rem)" }}>{a.aula.titulo}</div>
      </div>
      <div className="flex items-center gap-3 flex-shrink-0">
        <div className="text-right">
          <div className="font-num leading-none tabular-nums" style={{ fontSize: "clamp(3.5rem, 6vw, 5rem)" }}>{comecou ? mmss(a.elapsedSec) : "--:--"}</div>
          {a.aula.roomCode && <div className="text-texto-2 font-semibold text-apoio">Código <b className="text-texto tracking-widest">{a.aula.roomCode}</b></div>}
        </div>
        <button onClick={onSair} aria-label="Sair do telão" className="rounded-controle border border-linha text-texto-2 flex-shrink-0 p-3">
          <IconClose size={22} />
        </button>
      </div>
    </div>
  );
  const metaDaAula = a.gamificacao ? a.aula?.meta : null;
  const energia = <EnergiaTurma pontos={a.totais.pontos} presentes={a.totais.presentes} config={a.energiaTurma.config} grande />;
  const metas = metaDaAula && n > 0 ? <PlacarMetas participantes={a.participantes} meta={metaDaAula} grande /> : null;
  const kcal = n > 0 ? <CaloriasTotais lista={a.participantes} rotulo="Calorias da turma" grande /> : null;
  const zonas = <div className="rounded-cartao border border-linha bg-superficie p-5 flex flex-col justify-center flex-1"><ResumoZonas lista={a.participantes} grande /></div>;

  // Tela grande: energia à esquerda; meta da turma e zonas empilhadas à direita, sem deixar buraco na grade. Com muitos alunos, rola.
  return (
    <div data-testid="telao" data-formato="grande" className="fixed inset-0 z-[70] overflow-y-auto text-texto" style={{ background: "rgb(var(--cor-fundo))" }} role="dialog" aria-modal="true" aria-label="Telão da aula">
      <FaixaCelebracao eventos={a.celebracoes} />
      <div className="min-h-full flex flex-col p-8">
        {cabecalho}
        <div className="grid gap-4 lg:grid-cols-[1fr_1.4fr] mb-5">
          <div className="flex flex-col gap-4">{energia}</div>
          <div className="flex flex-col gap-4">{kcal}{metas}{zonas}</div>
        </div>
        {aviso}
        <div data-testid="grade-telao" className="flex-1" style={{ ...gradeDaTurma(n, true), gridAutoRows: preencher ? "minmax(min-content, 1fr)" : undefined, minHeight: preencher ? 0 : undefined }}>{cards}</div>
      </div>
    </div>
  );
}
