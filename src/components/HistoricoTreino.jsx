import React, { useEffect, useState } from "react";
import { useTreinoSessoes, useDetalheSessao, useMarcarRevisao } from "../hooks/useData";
import { Card, Sheet, ListaSkeleton, EmptyState, ErrorState, Badge, Recolhe, TextoDestacado } from "./ui";
import { Numero } from "./treino/TreinoUI";
import { nomeLimpo, METODOS, agruparBlocos, resumoDosExtras } from "../lib/metodos";
import { suave } from "../lib/tema";
import { ChipMeta } from "./aula/MetaUI";
import { ZonasBarra } from "./HistoricoCardio";
import ResumoCheckin from "./ResumoCheckin";
import { IconDumbbell, IconFlame, IconHeartbeat, IconBolt, IconChevronRight, IconCheck } from "../icons";

const quando = (iso) => new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
const hora = (iso) => new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
const duracao = (s) => (s >= 3600 ? `${Math.floor(s / 3600)} h ${String(Math.round((s % 3600) / 60)).padStart(2, "0")} min` : `${Math.max(1, Math.round((s || 0) / 60))} min`);
const volume = (kg) => (kg >= 1000 ? `${String(Math.round(kg / 100) / 10).replace(".", ",")} t` : `${Math.round(kg)} kg`);
const DIFICULDADE = ["", "Fácil", "Tranquilo", "Na medida", "Pesado", "No limite"];
const MOTIVO = { cansaco: "cansaço", dor: "dor", equipamento: "aparelho ocupado", tempo: "pouco tempo", tecnica: "dificuldade na técnica", outro: "outro motivo" };
const STATUS = { concluida: ["Completo", "rgb(var(--c-marca-texto))", "rgb(var(--c-marca) / 0.14)"], parcial: ["Parcial", "rgb(var(--c-atencao-texto))", "rgb(255 176 32 / 0.16)"], em_andamento: ["Em andamento", "rgb(var(--c-muted))", "rgb(var(--c-surface2))"] };

// Sessões por semana nas últimas 12 semanas.
function BarrasSemanas({ semanas }) {
  const max = Math.max(1, ...semanas.map((s) => s.sessoes));
  return (
    <div className="flex items-end gap-1.5 h-24" role="img" aria-label="Treinos por semana nas últimas 12 semanas">
      {semanas.map((s, i) => (
        <div key={s.inicio} className="flex-1 flex flex-col items-center justify-end h-full">
          <div className="w-full rounded-t-md" style={{ height: `${Math.max(s.sessoes ? 8 : 3, (s.sessoes / max) * 100)}%`, background: i === semanas.length - 1 ? "rgb(var(--c-marca))" : "rgb(var(--c-marca) / 0.35)" }} title={`${quando(s.inicio)}: ${s.sessoes} treino(s)`} />
        </div>
      ))}
    </div>
  );
}

// Detalhe de uma sessão: cada exercício com o método, o feedback e as séries feitas.
function DetalheSessao({ id, alunoId, onClose }) {
  const buscar = useDetalheSessao();
  const [dados, setDados] = useState(null);
  const [erro, setErro] = useState(null);
  React.useEffect(() => {
    let vivo = true;
    buscar(id, alunoId).then((d) => vivo && setDados(d)).catch((e) => vivo && setErro(e.message || "Não foi possível abrir."));
    return () => {
      vivo = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  const s = dados?.sessao;
  return (
    <Sheet title={s ? `${s.titulo} · ${quando(s.iniciadaEm)}` : "Treino"} onClose={onClose}>
      {erro ? (
        <div className="text-[0.875rem] text-muted">{erro}</div>
      ) : !dados ? (
        <ListaSkeleton linhas={3} />
      ) : (
        <>
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-[14px] bg-surface2 py-3"><div className="font-num text-[1.25rem]">{s.seriesFeitas}/{s.seriesPrevistas}</div><div className="text-[0.75rem] text-muted">séries</div></div>
            <div className="rounded-[14px] bg-surface2 py-3"><div className="font-num text-[1.25rem]">{s.volumeKg ? volume(s.volumeKg) : "—"}</div><div className="text-[0.75rem] text-muted">volume</div></div>
            <div className="rounded-[14px] bg-surface2 py-3"><div className="font-num text-[1.25rem]">{duracao(s.duracaoSeg)}</div><div className="text-[0.75rem] text-muted">duração</div></div>
          </div>
          <div className="text-[0.8125rem] text-muted mt-2">
            {STATUS[s.status]?.[0] || ""}{s.esforco ? ` · esforço ${s.esforco}/10` : ""}{s.xp ? ` · +${s.xp} XP` : ""}
          </div>
          {s.cardio && (
            <div data-testid="cardio-da-sessao" className="mt-3 rounded-[14px] border border-line bg-surface2/60 px-3.5 py-3">
              <div className="flex items-center gap-2 font-extrabold text-[0.8125rem]"><IconHeartbeat size={15} color="#FF6B6B" /> Medido pelo bracelete neste treino</div>
              <div className="grid grid-cols-3 gap-2 mt-2 text-center">
                <div><div className="font-num text-[1.25rem]" style={{ color: "#FF7A45" }}>{s.cardio.calorias ?? 0}</div><div className="text-[0.6875rem] text-muted">kcal</div></div>
                <div><div className="font-num text-[1.25rem]">{s.cardio.avgBpm ?? "—"}</div><div className="text-[0.6875rem] text-muted">bpm médio</div></div>
                <div><div className="font-num text-[1.25rem]">{s.cardio.maxBpm ?? "—"}</div><div className="text-[0.6875rem] text-muted">bpm máximo</div></div>
              </div>
              {s.cardio.zonasSeg && <div className="mt-2.5"><ZonasBarra zonasSeg={s.cardio.zonasSeg} altura={8} /></div>}
              <div className="text-[0.75rem] text-muted mt-2">{duracao(s.cardio.duracaoSeg || 0)} medidos{s.cardio.xp ? " · " + s.cardio.xp + " XP do cardio" : ""}</div>
              {s.cardio.meta && <div className="mt-2"><ChipMeta meta={s.cardio.meta} /></div>}
            </div>
          )}
          {s.registradaPor === "treinador" && <div className="mt-2 text-[0.75rem] font-extrabold text-greenText">Lançado pelo personal (atendimento presencial)</div>}
          {s.checkin && (
            <div className="mt-2 rounded-[14px] bg-surface2 px-3.5 py-2.5 text-[0.8125rem] leading-relaxed">
              <div className="font-extrabold mb-0.5">Check-in de chegada</div>
              <ResumoCheckin checkin={s.checkin} />
            </div>
          )}
          {s.comentario && <div className="mt-2 rounded-[14px] bg-surface2 px-3.5 py-2.5 text-[0.8125rem] leading-relaxed">"{s.comentario}"</div>}
          <div className="space-y-2 mt-4">
            {dados.exercicios.map((e) => {
              const bl = agruparBlocos(dados.exercicios).find((b) => b.bloco && b.itens.some((i) => i.id === e.id));
              return (
              <div key={e.id} className="rounded-[14px] border border-line px-3.5 py-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="font-bold text-[0.875rem] min-w-0">{nomeLimpo(e.nome)}</div>
                  {e.parcial && <Badge color="rgb(var(--c-atencao-texto))" bg="rgb(255 176 32 / 0.16)">Encerrado antes</Badge>}
                </div>
                <div className="text-[0.8125rem] text-muted mt-1">
                  {e.series.map((x) => `${x.reps ?? "—"}${x.carga != null ? `×${x.carga}kg` : ""}`).join(" · ") || "Nenhuma série"}
                </div>
                {e.series.some((x) => x.extras) && (
                  <div className="text-[0.75rem] mt-1 space-y-0.5" data-testid="extras-do-metodo">
                    {e.series.map((x, i) => (x.extras ? <div key={i}><span className="font-extrabold">Série {i + 1}:</span> <span className="text-muted">{resumoDosExtras(x.extras).join(" · ")}</span></div> : null))}
                  </div>
                )}
                <div className="flex flex-wrap gap-x-3 gap-y-1 text-[0.75rem] text-muted mt-1.5">
                  {e.metodo && METODOS[e.metodo] && <span>Método: {METODOS[e.metodo].nome}</span>}
                  {bl && <span className="font-bold">Bloco: {bl.itens.map((i) => nomeLimpo(i.nome)).join(" + ")}</span>}
                  {e.dificuldade && <span>Sensação: {DIFICULDADE[e.dificuldade]}</span>}
                  {e.parcial && e.motivo && <span>Parou por {MOTIVO[e.motivo]}</span>}
                  {e.videos > 0 && <span className="text-greenText font-bold">{e.videos} vídeo(s) de técnica</span>}
                </div>
                {e.dor && <div className="mt-1.5 text-[0.8125rem] font-bold text-[rgb(var(--c-vermelho-texto))]">Dor{e.dorLocal ? `: ${e.dorLocal}` : ""}{e.comentario ? ` · "${e.comentario}"` : ""}</div>}
                {!e.dor && e.comentario && <div className="mt-1.5 text-[0.8125rem]">"{e.comentario}"</div>}
              </div>
              );
            })}
            {!dados.exercicios.length && <div className="text-[0.8125rem] text-muted">Esta sessão não tem feedback por exercício.</div>}
          </div>
        </>
      )}
    </Sheet>
  );
}

// Estatísticas e histórico dos treinos de musculação. Serve ao aluno (os dele) e ao treinador (`alunoId`).
export default function HistoricoTreino({ alunoId, versao = 0, treinador = false, abrirId = null }) {
  const { data, loading, error, reload } = useTreinoSessoes(alunoId, versao);
  const [aberta, setAberta] = useState(null);
  const [todas, setTodas] = useState(false);
  const marcarRevisao = useMarcarRevisao();
  // Vindo do "Para revisar" (?sessao=): a sessão já abre sozinha, uma vez.
  const [abriuSozinha, setAbriuSozinha] = useState(false);
  useEffect(() => {
    if (abrirId && !abriuSozinha && data?.sessoes?.some((s) => s.id === abrirId)) {
      setAbriuSozinha(true);
      setAberta(abrirId);
    }
  }, [abrirId, abriuSozinha, data]);
  // O personal que abre a sessão já a revisou: sai da fila "Para revisar".
  const abrir = (s) => {
    setAberta(s.id);
    if (treinador && !s.revisadaEm) marcarRevisao("treino", s.id, "aberto");
  };
  if (loading) return <ListaSkeleton />;
  if (error && !data) return <ErrorState message={error} onRetry={reload} />;
  if (!data || !data.sessoes?.length) {
    return <EmptyState icon={IconDumbbell} title="Seus treinos aparecem aqui" description={alunoId ? "Quando o aluno terminar um treino, você vê as séries, o esforço e o feedback de cada exercício." : "Comece uma sessão e termine o treino: cada série, o esforço e o feedback ficam guardados para você acompanhar a evolução."} />;
  }
  const { resumo, semanas, sessoes, maisPesados, maisParciais, alertasDor } = data;
  const delta = resumo.volumeAnterior30Kg > 0 ? Math.round(((resumo.volume30Kg - resumo.volumeAnterior30Kg) / resumo.volumeAnterior30Kg) * 100) : null;

  return (
    <div>
      <div className="grid grid-cols-2 gap-2.5">
        <Numero icone={IconDumbbell} valor={resumo.sessoes30} rotulo={resumo.sessoesAnteriores30 ? `treinos em 30 dias (antes: ${resumo.sessoesAnteriores30})` : "treinos em 30 dias"} />
        <Numero icone={IconFlame} valor={volume(resumo.volume30Kg)} rotulo={delta === null ? "volume em 30 dias" : `volume em 30 dias (${delta > 0 ? "+" : ""}${delta}%)`} cor="#FF7A45" />
        <Numero icone={IconHeartbeat} valor={duracao(resumo.duracaoMediaSeg)} rotulo="duração média" cor="#FF6B6B" />
        <Numero icone={IconBolt} valor={resumo.esforcoMedio != null ? `${String(resumo.esforcoMedio).replace(".", ",")}/10` : "—"} rotulo={resumo.concluidasPct != null ? `esforço médio · ${resumo.concluidasPct}% completos` : "esforço médio"} cor="#FFB020" />
      </div>

      {alertasDor?.length > 0 && (
        <Card className="mt-3 !p-3.5" style={{ borderColor: suave("#FF6B6B", 50) }}>
          <div className="font-bold text-[0.875rem] text-[rgb(var(--c-vermelho-texto))]">{treinador ? "Dor relatada nos últimos 30 dias" : "Você relatou dor"}</div>
          <ul className="mt-2 space-y-1.5">
            {alertasDor.map((a, i) => (
              <li key={i} className="text-[0.8125rem] leading-relaxed">
                <span className="font-bold">{nomeLimpo(a.exercicio)}</span>
                {a.local ? ` · ${a.local}` : ""} <span className="text-muted">({quando(a.quando)})</span>
                {a.comentario && <span className="text-muted"> — "{a.comentario}"</span>}
              </li>
            ))}
          </ul>
          {!treinador && <TextoDestacado compacto className="mt-2" texto={"Seu treinador foi avisado. Se a dor persistir, procure um profissional de saúde."} />}
        </Card>
      )}

      <Recolhe titulo="Treinos por semana" resumo={resumo.sequenciaDias > 1 ? `${resumo.sequenciaDias} dias seguidos` : "Ritmo das últimas semanas e exercícios mais pesados"} className="!mt-5" data-testid="historico-semanas">
      <BarrasSemanas semanas={semanas} />
      <div className="flex justify-between text-[0.75rem] text-muted mt-1.5">
        <span>{quando(semanas[0].inicio)}</span>
        <span>{resumo.sequenciaDias > 1 ? `${resumo.sequenciaDias} dias seguidos` : "semana atual"}</span>
      </div>

      {(maisPesados?.length > 0 || maisParciais?.length > 0) && (
        <div className="mt-4 pt-3 border-t border-line">
          {maisPesados?.length > 0 && (
            <>
              <div className="font-bold text-[0.8125rem]">Exercícios que {treinador ? "ele sente" : "você sente"} mais pesados</div>
              <div className="text-[0.8125rem] text-muted mt-1">{maisPesados.map((e) => `${nomeLimpo(e.nome)} (${String(e.dificuldade).replace(".", ",")}/5)`).join(" · ")}</div>
            </>
          )}
          {maisParciais?.length > 0 && (
            <>
              <div className="font-bold text-[0.8125rem] mt-3">Costuma parar antes do fim</div>
              <div className="text-[0.8125rem] text-muted mt-1">{maisParciais.map((e) => `${nomeLimpo(e.nome)} (${e.parciais}x)`).join(" · ")}</div>
            </>
          )}
        </div>
      )}
      </Recolhe>

      <div className="f-secao mt-5 mb-2"><h2>Últimos treinos</h2></div>
      <div className="space-y-2">
        {(todas ? sessoes : sessoes.slice(0, 3)).map((s) => {
          const [rotulo, cor, bg] = STATUS[s.status] || STATUS.parcial;
          return (
            <button key={s.id} onClick={() => abrir(s)} className="w-full text-left">
              <Card className="!p-3.5">
                <div className="flex items-center gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="font-bold text-[0.8125rem] break-words">{quando(s.iniciadaEm)} · {s.titulo}</div>
                    <div className="text-[0.75rem] text-muted mt-0.5">
                      {s.seriesFeitas}/{s.seriesPrevistas} séries · {duracao(s.duracaoSeg)}{s.volumeKg ? ` · ${volume(s.volumeKg)}` : ""}{s.esforco ? ` · esforço ${s.esforco}` : ""}{s.cardio ? " · " + (s.cardio.calorias ?? 0) + " kcal medidos" : ""}
                    </div>
                    {s.revisadaEm && <div className="text-[0.75rem] font-bold text-greenText mt-0.5 flex items-center gap-1" data-testid="sessao-visto"><IconCheck size={11} />{treinador ? "Revisado" : "Visto pelo seu personal"}</div>}
                  </div>
                  <span className="text-[0.6875rem] font-extrabold rounded-[7px] px-2.5 py-1 flex-shrink-0 flex items-center gap-1" style={{ color: cor, background: bg }}>
                    {s.status === "concluida" && <IconCheck size={10} />} {rotulo}
                  </span>
                  <IconChevronRight size={14} color="rgb(var(--c-muted))" />
                </div>
              </Card>
            </button>
          );
        })}
      </div>
      {sessoes.length > 3 && (
        <button type="button" onClick={() => setTodas((v) => !v)} aria-expanded={todas} data-testid="historico-ver-todos" className="mt-2 w-full min-h-[48px] rounded-[14px] bg-surface text-[0.8125rem] font-extrabold toque">
          {todas ? "Mostrar só os 3 mais recentes" : `Ver todos os ${sessoes.length} treinos`}
        </button>
      )}
      {aberta && <DetalheSessao id={aberta} alunoId={alunoId} onClose={() => setAberta(null)} />}
    </div>
  );
}
