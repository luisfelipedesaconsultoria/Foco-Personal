import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useCorrida } from "../../hooks/useData";
import { useToast } from "../Toast";
import { Card, Chip, Sheet, Recolhe, PrimaryButton, OutlineButton, Spinner, BarraProgresso } from "../ui";
import { CartaoDeSessao, SemanasDoPlano, BarrasDoPlano } from "./PlanoUi";
import { MODOS, AJUSTES, km, duracaoSeg, dataCurta } from "../../lib/corridaUi";
import { ritmoTexto } from "../../lib/zonasCorrida";
import { IconHeartbeat } from "../../icons";

const ORIGEM = { manual: "digitada", fit: "arquivo FIT", gpx: "arquivo GPX", tcx: "arquivo TCX", strava: "Strava" };

// O plano de corrida do aluno, visto pelo personal (aba Cardio da ficha): onde o aluno está, a semana que espera liberação,
// o reajuste que o plano sugere, as semanas com os treinos de cada uma e as corridas que ele já fez.
export default function PlanoDeCorrida({ alunoId }) {
  const navigate = useNavigate();
  const toast = useToast();
  const { data: v, loading, agir } = useCorrida(alunoId);
  const [semanaAberta, setSemanaAberta] = useState(null);
  const [encerrar, setEncerrar] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const montar = () => navigate(`/treinador/alunos/${alunoId}/gerar-corrida`);

  const acao = async (corpo, msg) => {
    if (ocupado) return;
    setOcupado(true);
    try {
      await agir(corpo);
      if (msg) toast(msg, "ok");
    } catch (err) {
      toast(err.message || "Não foi possível agora.");
    } finally {
      setOcupado(false);
    }
  };

  if (loading && !v) return <div className="py-6 flex justify-center"><Spinner size={20} color="rgb(var(--c-marca))" /></div>;

  if (!v || !v.ativo) {
    return (
      <section aria-label="Plano de corrida" data-testid="plano-corrida-vazio">
        <Card className="!p-4">
          <div className="flex items-center gap-2 font-display font-bold text-[1rem]"><IconHeartbeat size={18} color="rgb(var(--c-marca))" />Plano de corrida</div>
          <p className="text-[0.8125rem] text-muted leading-relaxed mt-1">Monte a periodização de uma prova (5 km a ultra) em poucos toques. O app calcula volume, fases e a zona de cada treino, e o aluno recebe no celular.</p>
          <PrimaryButton onClick={montar} data-testid="montar-plano-corrida">Montar plano de corrida</PrimaryButton>
        </Card>
      </section>
    );
  }

  const aguardando = v.liberacao.aguardando;
  const semana = v.semanaAtual;
  const semanaDoSheet = semanaAberta ? v.plano.semanas.find((s) => s.n === semanaAberta) : null;
  const a = v.alertas || [];

  return (
    <section aria-label="Plano de corrida" data-testid="plano-corrida">
      <Card className="!p-4">
        <div className="flex items-start gap-2">
          <div className="flex-1 min-w-0">
            <div className="text-[0.75rem] font-extrabold uppercase tracking-wider text-muted">Plano de corrida</div>
            <div className="font-display font-bold text-[1.125rem] leading-snug">{v.provaNome.split(" (")[0]} · semana {semana ? semana.n : 1} de {v.semanasTotal}</div>
            <div className="text-[0.8125rem] text-muted">{v.encerrado ? "Plano concluído." : v.comecaEm ? `Começa em ${dataCurta(v.comecaEm)}.` : v.diasParaProva > 0 ? `Prova em ${dataCurta(v.dataProva)} · faltam ${v.diasParaProva} dias` : "Dia de prova!"}</div>
          </div>
        </div>
        <div className="mt-2.5"><BarraProgresso pct={semana ? (semana.n / v.semanasTotal) * 100 : 0} altura={6} rotulo={`Semana ${semana ? semana.n : 0} de ${v.semanasTotal} do plano`} /></div>
      </Card>

      {aguardando && (
        <div className="mt-3 rounded-[14px] p-3.5" role="status" data-testid="plano-aguardando" style={{ background: "rgb(255 176 32 / 0.16)" }}>
          <div className="text-[0.875rem] font-bold leading-snug" style={{ color: "rgb(var(--c-atencao-texto))" }}>{v.liberacao.texto}</div>
          <PrimaryButton disabled={ocupado} onClick={() => acao({ acao: "liberar", semana: v.liberacao.proxima }, `Semana ${v.liberacao.proxima} liberada. O aluno foi avisado.`)} data-testid="liberar-proxima">Liberar semana {v.liberacao.proxima}</PrimaryButton>
        </div>
      )}

      {v.proposta && (
        <div className="mt-3 rounded-[14px] bg-surface p-3.5 border-[1.5px]" style={{ borderColor: "rgb(var(--c-marca))" }} data-testid="plano-proposta">
          <div className="text-[0.75rem] font-extrabold uppercase tracking-wider text-greenText">O plano sugere um reajuste</div>
          <p className="text-[0.875rem] leading-snug mt-1">{v.proposta.motivo}</p>
          <p className="text-[0.8125rem] text-muted mt-1">Semana {v.proposta.semanaDe}: de {km(v.proposta.deKm)} para {km(v.proposta.paraKm)}.</p>
          <div className="grid grid-cols-2 gap-2 mt-2">
            <PrimaryButton className="!mt-0" disabled={ocupado} onClick={() => acao({ acao: "proposta", decisao: "aprovar" }, "Reajuste aplicado.")} data-testid="proposta-aprovar">Aplicar</PrimaryButton>
            <OutlineButton className="!mt-0" disabled={ocupado} onClick={() => acao({ acao: "proposta", decisao: "dispensar" }, "Mantive o plano como estava.")} data-testid="proposta-dispensar">Manter</OutlineButton>
          </div>
        </div>
      )}

      {a.length > 0 && (
        <ul className="mt-3 space-y-1.5" aria-label="Alertas de carga">
          {a.map((x) => <li key={x.tipo} className="rounded-[12px] bg-surface2 px-3.5 py-2.5 text-[0.8125rem] leading-snug" data-testid={`alerta-${x.tipo}`}>{x.texto}</li>)}
        </ul>
      )}

      <Recolhe titulo="Semanas do plano" resumo={`${v.semanasTotal} semanas · volume, fases e os treinos de cada uma`} semPadding className="mt-3" data-testid="plano-semanas">
        <div className="px-3.5 pt-3"><BarrasDoPlano semanas={v.semanas} atual={semana ? semana.n : null} /></div>
        <div className="px-3.5"><SemanasDoPlano semanas={v.semanas} aoAbrir={setSemanaAberta} aoLiberar={(n) => acao({ acao: "liberar", semana: n }, `Semana ${n} liberada.`)} ocupado={ocupado} /></div>
      </Recolhe>

      <Recolhe titulo="Corridas do aluno" resumo={v.historico.length ? `${v.historico.length} registradas` : "Nada registrado ainda"} semPadding className="mt-3" data-testid="plano-historico">
        {v.historico.length === 0 ? (
          <div className="px-3.5 py-3 text-[0.8125rem] text-muted">Quando o aluno registrar uma corrida, ela aparece aqui.</div>
        ) : (
          <ul className="divide-y divide-line">
            {v.historico.map((c) => (
              <li key={c.id} className="px-3.5 py-2.5 min-h-[52px]">
                <div className="text-[0.875rem] font-bold">{dataCurta(c.data)} · {km(c.distanciaKm)} · {duracaoSeg(c.duracaoSeg)} · {ritmoTexto(c.duracaoSeg / c.distanciaKm)}/km</div>
                <div className="text-[0.75rem] text-muted">{[c.esforco ? `esforço ${c.esforco}` : null, c.fcMedia ? `${c.fcMedia} bpm` : null, ORIGEM[c.origem], c.dor ? "com dor" : null, c.revisadaEm ? "revisada" : null].filter(Boolean).join(" · ")}</div>
                {c.comentario && <div className="text-[0.8125rem] mt-0.5">“{c.comentario}”</div>}
              </li>
            ))}
          </ul>
        )}
      </Recolhe>

      <Recolhe titulo="Regras deste plano" resumo={`${MODOS.find(([id]) => id === v.modo)?.[1] || ""} · ajuste ${v.ajuste === "automatico" ? "automático" : "com a sua aprovação"}`} className="mt-3" data-testid="plano-regras">
        <div className="space-y-3">
          <div>
            <div className="text-[0.75rem] font-extrabold tracking-wider uppercase text-muted mb-1.5">Quem libera as semanas</div>
            <div className="space-y-1.5" role="radiogroup" aria-label="Quem libera as semanas">
              {MODOS.map(([id, rotulo, dica]) => (
                <Chip key={id} ativo={v.modo === id} disabled={ocupado} onClick={() => v.modo !== id && acao({ acao: "configurar", modo: id }, "Regra de liberação atualizada.")} className="w-full !justify-start text-left !h-auto py-2" data-testid={`modo-${id}`}>{rotulo}<span className="block text-[0.75rem] font-normal opacity-80">{dica}</span></Chip>
              ))}
            </div>
          </div>
          <div>
            <div className="text-[0.75rem] font-extrabold tracking-wider uppercase text-muted mb-1.5">Quando o plano pede ajuste</div>
            <div className="space-y-1.5" role="radiogroup" aria-label="Ajuste do plano">
              {AJUSTES.map(([id, rotulo, dica]) => (
                <Chip key={id} ativo={v.ajuste === id} disabled={ocupado} onClick={() => v.ajuste !== id && acao({ acao: "configurar", ajuste: id }, "Regra de ajuste atualizada.")} className="w-full !justify-start text-left !h-auto py-2" data-testid={`ajuste-${id}`}>{rotulo}<span className="block text-[0.75rem] font-normal opacity-80">{dica}</span></Chip>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <OutlineButton className="!mt-0" onClick={montar} data-testid="novo-plano-corrida">Novo plano</OutlineButton>
            <OutlineButton className="!mt-0" onClick={() => setEncerrar(true)} data-testid="encerrar-plano-corrida">Encerrar plano</OutlineButton>
          </div>
        </div>
      </Recolhe>

      {semanaDoSheet && (
        <Sheet title={`Semana ${semanaDoSheet.n}: ${semanaDoSheet.nome}`} onClose={() => setSemanaAberta(null)}>
          <div className="space-y-2.5" data-testid="semana-detalhe">
            {semanaDoSheet.nota && <p className="text-[0.8125rem] text-muted leading-relaxed">{semanaDoSheet.nota}</p>}
            {semanaDoSheet.sessoes.map((s) => <CartaoDeSessao key={s.data} sessao={s} />)}
          </div>
        </Sheet>
      )}

      {encerrar && (
        <Sheet title="Encerrar o plano?" onClose={() => setEncerrar(false)}>
          <p className="text-[0.875rem] leading-relaxed">O aluno deixa de ver o plano de corrida. As corridas que ele já registrou continuam salvas.</p>
          <PrimaryButton disabled={ocupado} onClick={async () => { await acao({ acao: "encerrar" }, "Plano encerrado."); setEncerrar(false); }} data-testid="confirmar-encerrar">Encerrar plano</PrimaryButton>
          <OutlineButton onClick={() => setEncerrar(false)}>Cancelar</OutlineButton>
        </Sheet>
      )}
    </section>
  );
}
