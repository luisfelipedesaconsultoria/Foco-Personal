import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useCorrida } from "../../hooks/useData";
import { useToast } from "../Toast";
import { Card, Chip, Sheet, Recolhe, PrimaryButton, OutlineButton, Spinner, BarraProgresso, TextoDestacado, RotuloCampo } from "../ui";
import { CartaoDeSessao, SemanasDoPlano, BarrasDoPlano } from "./PlanoUi";
import { EditarSemana, EditarSessao } from "./EditarCorrida";
import { MODOS, AJUSTES, km, duracaoSeg, dataCurta } from "../../lib/corridaUi";
import { ritmoTexto } from "../../lib/zonasCorrida";
import { baixarTcx } from "../../lib/baixarTcx";
import { IconHeartbeat, IconArrowDown } from "../../icons";

const ORIGEM = { manual: "digitada", fit: "arquivo FIT", gpx: "arquivo GPX", tcx: "arquivo TCX", strava: "Strava" };

// Uma semana do plano para o personal: o texto que o aluno lê, os treinos com blocos e zonas, e a edição de cada coisa.
// `editar(corpo)` grava no servidor e devolve o plano novo; `plano` é o plano completo (do plano ativo ou do rascunho).
function SemanaDoPlano({ plano, n, editar, exportar = null, onClose }) {
  const toast = useToast();
  // Um toque: baixa o treino estruturado (TCX) para o aluno importar no relógio. Só do plano ativo (o rascunho ainda não é do aluno).
  const enviarAoRelogio = async (data) => {
    try {
      const r = await exportar(data);
      baixarTcx(r.nome, r.tcx);
    } catch (err) {
      toast(err.message || "Não foi possível gerar o arquivo agora.");
    }
  };
  const [textoAberto, setTextoAberto] = useState(false);
  const [sessaoId, setSessaoId] = useState(null);
  const semana = plano.semanas.find((s) => s.n === n);
  if (!semana) return null;
  const sessao = sessaoId ? semana.sessoes.find((x) => x.id === sessaoId) : null;
  const salvar = async (corpo) => {
    try {
      await editar(corpo);
      toast("Salvo. O aluno já vê a mudança.", "ok");
      return true;
    } catch (err) {
      toast(err.message || "Não foi possível salvar agora.");
      return false;
    }
  };
  return (
    <>
      <Sheet title={`Semana ${semana.n}: ${semana.nome}`} onClose={onClose}>
        <div className="space-y-2.5" data-testid="semana-detalhe">
          {semana.explicacao && (
            <div className="rounded-cartao bg-superficie-2 px-3.5 py-3" data-testid="semana-explicacao">
              <div className="text-legenda font-extrabold uppercase tracking-wider text-marca-texto mb-1.5">O que o aluno lê{semana.explicacaoEditada ? " (escrito por você)" : ""}</div>
              <TextoDestacado texto={semana.explicacao} />
              <OutlineButton className="!mt-3 !bg-superficie" onClick={() => setTextoAberto(true)} data-testid="editar-texto-semana">Editar o texto</OutlineButton>
            </div>
          )}
          {semana.nota && (
            <div className="rounded-cartao bg-superficie-2 px-3.5 py-3" data-testid="semana-nota">
              <div className="text-legenda font-extrabold uppercase tracking-wider text-marca-texto mb-1.5">Objetivo da fase</div>
              <TextoDestacado texto={semana.nota} titulo={false} />
            </div>
          )}
          {semana.sessoes.map((s) => (
            <CartaoDeSessao key={s.data} sessao={s} rodape={(
              <div className={`grid gap-2 mt-3 ${exportar ? "grid-cols-2" : "grid-cols-1"}`}>
                <OutlineButton className="!mt-0 !min-h-[44px] !bg-superficie" onClick={() => setSessaoId(s.id)} data-testid={`editar-sessao-${s.id}`}>Editar treino{s.editada ? " (editado)" : ""}</OutlineButton>
                {exportar && <OutlineButton className="!mt-0 !min-h-[44px] !bg-superficie" onClick={() => enviarAoRelogio(s.data)} data-testid={`relogio-sessao-${s.id}`}><IconArrowDown size={16} />Enviar ao relógio</OutlineButton>}
              </div>
            )} />
          ))}
        </div>
      </Sheet>
      {textoAberto && <EditarSemana semana={semana} salvar={salvar} onClose={() => setTextoAberto(false)} />}
      {sessao && <EditarSessao semana={semana} sessao={sessao} salvar={salvar} onClose={() => setSessaoId(null)} />}
    </>
  );
}

// O rascunho do plano: o aluno não vê nada até o personal publicar. Aqui ele revisa as semanas, edita e publica.
function RascunhoDoPlano({ alunoId, onPublicar, onClose, ocupado }) {
  const { data: r, editar } = useCorrida(alunoId, { rascunho: true });
  const [semanaAberta, setSemanaAberta] = useState(null);
  return (
    <>
      <Sheet title="Rascunho do plano" onClose={onClose}>
        {!r || !r.plano ? (
          <div className="py-6 flex justify-center"><Spinner size={20} color="rgb(var(--cor-marca))" /></div>
        ) : (
          <div data-testid="rascunho-detalhe">
            <div className="font-display font-bold text-numero-medio leading-snug">{r.provaNome.split(" (")[0]} · {r.semanasTotal} semanas</div>
            <div className="text-apoio text-texto-2">Começa em <b className="text-texto">{dataCurta(r.inicio)}</b> · prova em <b className="text-texto">{dataCurta(r.dataProva)}</b> · o aluno ainda não vê</div>
            <div className="mt-3"><BarrasDoPlano semanas={r.semanas} /></div>
            <SemanasDoPlano semanas={r.semanas} aoAbrir={setSemanaAberta} />
            <PrimaryButton disabled={ocupado} onClick={onPublicar} data-testid="rascunho-publicar-sheet">Publicar para o aluno</PrimaryButton>
          </div>
        )}
      </Sheet>
      {semanaAberta && r && r.plano && <SemanaDoPlano plano={r.plano} n={semanaAberta} editar={editar} onClose={() => setSemanaAberta(null)} />}
    </>
  );
}

// Aviso de que existe um rascunho esperando: revisar, publicar ou descartar.
function AvisoDeRascunho({ rascunho, ocupado, onRevisar, onPublicar, onDescartar }) {
  return (
    <div className="mt-3 rounded-cartao bg-superficie p-3.5 border-[1.5px] border-dashed" style={{ borderColor: "rgb(var(--cor-marca))" }} data-testid="plano-rascunho">
      <div className="text-legenda font-extrabold uppercase tracking-wider text-marca-texto">Rascunho guardado</div>
      <div className="font-display font-bold text-secao leading-snug mt-0.5">{rascunho.provaNome.split(" (")[0]} · {rascunho.semanasTotal} semanas</div>
      <TextoDestacado className="mt-1" texto="O aluno ainda não vê este plano. Revise, edite o que quiser e publique quando estiver pronto." />
      <div className="grid grid-cols-2 gap-2 mt-2">
        <PrimaryButton className="!mt-0" disabled={ocupado} onClick={onPublicar} data-testid="rascunho-publicar">Publicar</PrimaryButton>
        <OutlineButton className="!mt-0" onClick={onRevisar} data-testid="rascunho-revisar">Revisar e editar</OutlineButton>
      </div>
      <OutlineButton className="!mt-2 !min-h-[44px]" disabled={ocupado} onClick={onDescartar} data-testid="rascunho-descartar">Descartar rascunho</OutlineButton>
    </div>
  );
}

// O plano de corrida do aluno, visto pelo personal (aba Cardio da ficha): onde o aluno está, a semana que espera liberação,
// o reajuste que o plano sugere, as semanas com os treinos de cada uma e as corridas que ele já fez.
export default function PlanoDeCorrida({ alunoId }) {
  const navigate = useNavigate();
  const toast = useToast();
  const { data: v, loading, agir, editar, exportar } = useCorrida(alunoId);
  const [semanaAberta, setSemanaAberta] = useState(null);
  const [revisando, setRevisando] = useState(false);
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

  if (loading && !v) return <div className="py-6 flex justify-center"><Spinner size={20} color="rgb(var(--cor-marca))" /></div>;

  const rascunho = v && v.rascunho;
  const aviso = rascunho ? (
    <AvisoDeRascunho rascunho={rascunho} ocupado={ocupado} onRevisar={() => setRevisando(true)} onPublicar={() => acao({ acao: "publicar" }, "Plano publicado. O aluno foi avisado.")} onDescartar={() => acao({ acao: "descartar" }, "Rascunho descartado.")} />
  ) : null;
  const sheetRascunho = revisando && rascunho ? <RascunhoDoPlano alunoId={alunoId} ocupado={ocupado} onClose={() => setRevisando(false)} onPublicar={async () => { await acao({ acao: "publicar" }, "Plano publicado. O aluno foi avisado."); setRevisando(false); }} /> : null;

  if (!v || !v.ativo) {
    return (
      <section aria-label="Plano de corrida" data-testid="plano-corrida-vazio">
        {aviso}
        {sheetRascunho}
        <Card className="!p-4 mt-3">
          <div className="flex items-center gap-2 font-display font-bold text-corpo"><IconHeartbeat size={18} color="rgb(var(--cor-marca))" />Plano de corrida</div>
          <TextoDestacado className="mt-2" texto="Monte a periodização de uma prova (5 km a ultra) em poucos toques. O app calcula volume, fases e a zona de cada treino, e o aluno recebe no celular." />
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
      {aviso}
      {sheetRascunho}
      <Card className={`!p-4 ${aviso ? "mt-3" : ""}`}>
        <div className="flex items-start gap-2">
          <div className="flex-1 min-w-0">
            <div className="text-legenda font-extrabold uppercase tracking-wider text-texto-2">Plano de corrida</div>
            <div className="font-display font-bold text-numero-medio leading-snug">{v.provaNome.split(" (")[0]} · semana {semana ? semana.n : 1} de {v.semanasTotal}</div>
            <div className="text-apoio text-texto-2 mt-0.5">{v.encerrado ? "Plano concluído." : v.comecaEm ? `Começa em ${dataCurta(v.comecaEm)}.` : v.diasParaProva > 0 ? `Prova em ${dataCurta(v.dataProva)} · faltam ${v.diasParaProva} dias` : "Dia de prova!"}</div>
          </div>
        </div>
        <div className="mt-2.5"><BarraProgresso pct={semana ? (semana.n / v.semanasTotal) * 100 : 0} altura={6} rotulo={`Semana ${semana ? semana.n : 0} de ${v.semanasTotal} do plano`} /></div>
      </Card>

      {aguardando && (
        <div className="mt-3 rounded-cartao p-3.5" role="status" data-testid="plano-aguardando" style={{ background: "rgb(255 176 32 / 0.16)" }}>
          <div className="text-legenda font-extrabold uppercase tracking-wider mb-1" style={{ color: "rgb(var(--cor-atencao-texto))" }}>Semana {v.liberacao.proxima} espera você</div>
          <div className="text-corpo font-bold leading-snug" style={{ color: "rgb(var(--cor-atencao-texto))" }}>{v.liberacao.texto}</div>
          <PrimaryButton disabled={ocupado} onClick={() => acao({ acao: "liberar", semana: v.liberacao.proxima }, `Semana ${v.liberacao.proxima} liberada. O aluno foi avisado.`)} data-testid="liberar-proxima">Liberar semana {v.liberacao.proxima}</PrimaryButton>
        </div>
      )}

      {v.proposta && (
        <div className="mt-3 rounded-cartao bg-superficie p-3.5 border-[1.5px]" style={{ borderColor: "rgb(var(--cor-marca))" }} data-testid="plano-proposta">
          <div className="text-legenda font-extrabold uppercase tracking-wider text-marca-texto">O plano sugere um reajuste</div>
          <p className="text-corpo font-bold leading-snug mt-1">{v.proposta.motivo}</p>
          <div className="mt-2 rounded-controle bg-superficie-2 px-3 py-2 flex items-center gap-2 flex-wrap">
            <span className="text-legenda font-extrabold uppercase tracking-wider text-texto-2">Semana {v.proposta.semanaDe}</span>
            <span className="font-num text-secao">{km(v.proposta.deKm)} → {km(v.proposta.paraKm)}</span>
          </div>
          <div className="grid grid-cols-2 gap-2 mt-2">
            <PrimaryButton className="!mt-0" disabled={ocupado} onClick={() => acao({ acao: "proposta", decisao: "aprovar" }, "Reajuste aplicado.")} data-testid="proposta-aprovar">Aplicar</PrimaryButton>
            <OutlineButton className="!mt-0" disabled={ocupado} onClick={() => acao({ acao: "proposta", decisao: "dispensar" }, "Mantive o plano como estava.")} data-testid="proposta-dispensar">Manter</OutlineButton>
          </div>
        </div>
      )}

      {a.length > 0 && (
        <ul className="mt-3 space-y-2" aria-label="Alertas de carga">
          {a.map((x) => (
            <li key={x.tipo} className="rounded-cartao bg-superficie-2 px-3.5 py-3" style={{ boxShadow: "inset 4px 0 0 rgb(var(--cor-atencao-texto))" }} data-testid={`alerta-${x.tipo}`}>
              <div className="text-legenda font-extrabold uppercase tracking-wider mb-1" style={{ color: "rgb(var(--cor-atencao-texto))" }}>Alerta de carga</div>
              <TextoDestacado texto={x.texto} />
            </li>
          ))}
        </ul>
      )}

      <Recolhe titulo="Semanas do plano" resumo={`${v.semanasTotal} semanas · volume, fases e os treinos de cada uma`} semPadding className="mt-3" data-testid="plano-semanas">
        <div className="px-3.5 pt-3"><BarrasDoPlano semanas={v.semanas} atual={semana ? semana.n : null} /></div>
        <div className="p-2.5"><SemanasDoPlano semanas={v.semanas} aoAbrir={setSemanaAberta} aoLiberar={(n) => acao({ acao: "liberar", semana: n }, `Semana ${n} liberada.`)} ocupado={ocupado} /></div>
      </Recolhe>

      <Recolhe titulo="Corridas do aluno" resumo={v.historico.length ? `${v.historico.length} registradas` : "Nada registrado ainda"} semPadding className="mt-3" data-testid="plano-historico">
        {v.historico.length === 0 ? (
          <div className="px-3.5 py-3 text-apoio text-texto-2">Quando o aluno registrar uma corrida, ela aparece aqui.</div>
        ) : (
          <ul className="p-2.5 space-y-2">
            {v.historico.map((c) => (
              <li key={c.id} className="rounded-controle bg-superficie-2 px-3 py-2.5 min-h-[52px]">
                <div className="flex items-center gap-2">
                  <span className="text-legenda font-extrabold uppercase tracking-wider text-marca-texto flex-1">{dataCurta(c.data)}</span>
                  {c.dor && <span className="f-selo risco">Com dor</span>}
                  {c.revisadaEm && <span className="f-selo ok">Revisada</span>}
                </div>
                <div className="text-corpo font-bold mt-0.5">{km(c.distanciaKm)} · {duracaoSeg(c.duracaoSeg)} · {ritmoTexto(c.duracaoSeg / c.distanciaKm)}/km</div>
                <div className="text-legenda text-texto-2">{[c.esforco ? `esforço ${c.esforco}` : null, c.fcMedia ? `${c.fcMedia} bpm` : null, ORIGEM[c.origem]].filter(Boolean).join(" · ")}</div>
                {c.comentario && <div className="text-apoio mt-1 rounded-selo bg-superficie px-2.5 py-1.5">“{c.comentario}”</div>}
              </li>
            ))}
          </ul>
        )}
      </Recolhe>

      <Recolhe titulo="Regras deste plano" resumo={`${MODOS.find(([id]) => id === v.modo)?.[1] || ""} · ajuste ${v.ajuste === "automatico" ? "automático" : "com a sua aprovação"}`} className="mt-3" data-testid="plano-regras">
        <div className="space-y-3">
          <div>
            <RotuloCampo>Quem libera as semanas</RotuloCampo>
            <div className="space-y-1.5" role="radiogroup" aria-label="Quem libera as semanas">
              {MODOS.map(([id, rotulo, dica]) => (
                <Chip key={id} ativo={v.modo === id} disabled={ocupado} onClick={() => v.modo !== id && acao({ acao: "configurar", modo: id }, "Regra de liberação atualizada.")} className="w-full !justify-start text-left !h-auto py-2" data-testid={`modo-${id}`}>{rotulo}<span className="block text-legenda font-normal opacity-80">{dica}</span></Chip>
              ))}
            </div>
          </div>
          <div>
            <RotuloCampo>Quando o plano pede ajuste</RotuloCampo>
            <div className="space-y-1.5" role="radiogroup" aria-label="Ajuste do plano">
              {AJUSTES.map(([id, rotulo, dica]) => (
                <Chip key={id} ativo={v.ajuste === id} disabled={ocupado} onClick={() => v.ajuste !== id && acao({ acao: "configurar", ajuste: id }, "Regra de ajuste atualizada.")} className="w-full !justify-start text-left !h-auto py-2" data-testid={`ajuste-${id}`}>{rotulo}<span className="block text-legenda font-normal opacity-80">{dica}</span></Chip>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <OutlineButton className="!mt-0" onClick={montar} data-testid="novo-plano-corrida">Novo plano</OutlineButton>
            <OutlineButton className="!mt-0" onClick={() => setEncerrar(true)} data-testid="encerrar-plano-corrida">Encerrar plano</OutlineButton>
          </div>
        </div>
      </Recolhe>

      {semanaDoSheet && <SemanaDoPlano plano={v.plano} n={semanaDoSheet.n} editar={editar} exportar={exportar} onClose={() => setSemanaAberta(null)} />}

      {encerrar && (
        <Sheet title="Encerrar o plano?" onClose={() => setEncerrar(false)}>
          <TextoDestacado texto="O aluno deixa de ver o plano de corrida. As corridas que ele já registrou continuam salvas." />
          <PrimaryButton disabled={ocupado} onClick={async () => { await acao({ acao: "encerrar" }, "Plano encerrado."); setEncerrar(false); }} data-testid="confirmar-encerrar">Encerrar plano</PrimaryButton>
          <OutlineButton onClick={() => setEncerrar(false)}>Cancelar</OutlineButton>
        </Sheet>
      )}
    </section>
  );
}
