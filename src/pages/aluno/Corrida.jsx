import React, { useState } from "react";
import { useOutletContext } from "react-router-dom";
import { Titulo, NoCampo } from "../../components/Campo";
import { useCorrida } from "../../hooks/useData";
import { useToast } from "../../components/Toast";
import { Spinner, EmptyState, ErrorState, PrimaryButton, Recolhe, Card } from "../../components/ui";
import { CartaoDeSessao, SemanasDoPlano, BlocosDaSessao } from "../../components/corrida/PlanoUi";
import RegistrarCorrida from "../../components/corrida/RegistrarCorrida";
import { km, minTexto, duracaoSeg, dataCurta, TIPO_SESSAO, DIAS_CURTOS, diaDaSemana } from "../../lib/corridaUi";
import { ritmoTexto } from "../../lib/zonasCorrida";
import { IconHeartbeat, IconCheck, IconArrowDown, IconChevronRight } from "../../icons";
import BlockedScreen from "./BlockedScreen";

const MARCA = "rgb(var(--c-marca))";
const ORIGEM = { manual: "digitada", fit: "arquivo FIT", gpx: "arquivo GPX", tcx: "arquivo TCX", strava: "Strava" };

function baixar(nome, texto) {
  const url = URL.createObjectURL(new Blob([texto], { type: "application/vnd.garmin.tcx+xml" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `${String(nome || "treino").replace(/[^\p{L}\p{N}]+/gu, "-").slice(0, 40)}.tcx`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Os treinos da semana liberada: uma linha por dia; um toque abre os blocos, o ritmo e os batimentos de cada zona.
function TreinosDaSemana({ semana, hoje }) {
  const [aberta, setAberta] = useState(null);
  return (
    <ul className="divide-y divide-line" aria-label={`Treinos da semana ${semana.n}`}>
      {semana.sessoes.map((s) => {
        const abre = aberta === s.data;
        const [a, b] = s.esforco || [];
        return (
          <li key={s.data} data-testid={`treino-semana-${s.data}`}>
            <button type="button" onClick={() => setAberta(abre ? null : s.data)} aria-expanded={abre} className="w-full px-3.5 py-2.5 flex items-center gap-3 min-h-[56px] text-left toque">
              <span className="w-11 text-[0.75rem] font-extrabold uppercase text-muted flex-shrink-0">{DIAS_CURTOS[diaDaSemana(s.data)]} {dataCurta(s.data)}</span>
              <span className="flex-1 min-w-0 text-[0.875rem] leading-snug"><b>{s.nome}</b><span className="block text-[0.75rem] text-muted">{TIPO_SESSAO[s.tipo]} · {km(s.distanciaKm)} · {minTexto(s.duracaoMin)}{s.data === hoje ? " · hoje" : ""}</span></span>
              {s.feita ? <IconCheck size={16} color="rgb(var(--c-marca-texto))" /> : null}
              <span className="flex-shrink-0 flex" style={{ transform: abre ? "rotate(90deg)" : "none", transition: "transform .2s" }}><IconChevronRight size={16} color="rgb(var(--c-muted))" /></span>
            </button>
            {abre && (
              <div className="px-3.5 pb-3 page-enter" data-testid="treino-semana-detalhe">
                {a ? <div className="text-[0.75rem] text-muted mb-1">Esforço {a === b ? a : `${a} a ${b}`} de 10</div> : null}
                <BlocosDaSessao blocos={s.blocos} />
                {s.nota && <p className="text-[0.8125rem] text-muted leading-relaxed mt-1.5">{s.nota}</p>}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

// O que o personal escreveu sobre a semana, em primeira pessoa. Quatro linhas; um toque abre o texto inteiro.
function TextoDaSemana({ semana }) {
  const [inteiro, setInteiro] = useState(false);
  return (
    <section className="mt-4 rounded-[14px] bg-surface px-3.5 py-3" aria-label={`Sobre a semana ${semana.n}`} data-testid="corrida-explicacao">
      <div className="text-[0.75rem] font-extrabold uppercase tracking-wider text-muted">Seu personal sobre a semana {semana.n}</div>
      <p className={`text-[0.875rem] leading-relaxed mt-1 ${inteiro ? "" : "line-clamp-4"}`}>{semana.explicacao}</p>
      <button type="button" onClick={() => setInteiro((v) => !v)} aria-expanded={inteiro} className="min-h-[44px] px-1 text-[0.8125rem] font-bold text-greenText underline underline-offset-2 toque" data-testid="corrida-explicacao-mais">{inteiro ? "Mostrar menos" : "Ler tudo"}</button>
    </section>
  );
}

// O plano de corrida do aluno: o treino de hoje com o ritmo e os batimentos de cada zona, a semana liberada, as corridas dele e,
// em um toque, registrar uma corrida (digitada ou o arquivo do relógio). O personal vê o que ele corre e pode revisar.
export default function CorridaAluno() {
  const { isBlocked } = useOutletContext();
  const { data: plano, loading, error, reload, registrar, exportar } = useCorrida();
  const toast = useToast();
  const [registrando, setRegistrando] = useState(false);
  if (isBlocked) return <BlockedScreen />;
  if (loading) return <div className="min-h-screen flex items-center justify-center"><Spinner size={24} color={MARCA} /></div>;
  if (error && !plano) return <div className="px-[18px] pt-6"><ErrorState message={error} onRetry={reload} /></div>;

  if (!plano || !plano.ativo) {
    return (
      <div className="px-[18px] pt-5 pb-4 page-enter">
        <Titulo>Corrida</Titulo>
        <EmptyState icon={IconHeartbeat} title="Nenhum plano de corrida ainda" description="Quando seu personal montar o plano da sua prova, ele aparece aqui com os treinos de cada semana, o ritmo e os batimentos de cada zona." />
      </div>
    );
  }

  const sessao = plano.hoje || plano.proxima;
  const eHoje = !!plano.hoje;
  const semana = plano.semanaAtual;
  const enviarAoRelogio = async () => {
    try {
      const r = await exportar(sessao.data);
      baixar(r.nome, r.tcx);
    } catch (err) {
      toast(err.message || "Não foi possível gerar o arquivo agora.");
    }
  };

  return (
    <div className="px-[18px] pt-5 pb-4 page-enter">
      <Titulo>Corrida</Titulo>
      <NoCampo>
        <div className="text-[0.8125rem] font-bold opacity-80" data-testid="corrida-subtitulo">{plano.provaNome.split(" (")[0]} · semana {semana ? semana.n : 1} de {plano.semanasTotal}</div>
        <div className="mt-1 text-[0.8125rem] opacity-75">{plano.encerrado ? "Plano concluído." : plano.comecaEm ? `O plano começa em ${dataCurta(plano.comecaEm)}.` : plano.diasParaProva > 0 ? `Faltam ${plano.diasParaProva} ${plano.diasParaProva === 1 ? "dia" : "dias"} para a prova (${dataCurta(plano.dataProva)}).` : "Dia de prova!"}</div>
      </NoCampo>

      {plano.liberacao.aguardando && (
        <div className="mt-4 rounded-[14px] px-3.5 py-3 text-[0.8125rem] font-bold leading-relaxed" role="status" data-testid="corrida-aguardando" style={{ background: "rgb(255 176 32 / 0.16)", color: "rgb(var(--c-atencao-texto))" }}>
          {plano.liberacao.texto} A semana {plano.liberacao.proxima} abre quando ele liberar; enquanto isso, repita os treinos da semana {semana.n}.
        </div>
      )}

      {semana && semana.explicacao && <TextoDaSemana semana={semana} />}

      {semana && sessao ? (
        <section className="mt-4" aria-label={eHoje ? "Treino de hoje" : "Próximo treino"}>
          <div className="f-secao"><h2>{eHoje ? "Hoje" : sessao.repetida ? "Para repetir" : "Próximo treino"}</h2></div>
          <CartaoDeSessao sessao={sessao} destaque comBlocos />
          <PrimaryButton onClick={() => setRegistrando(true)} data-testid="registrar-corrida-abrir">Registrar corrida</PrimaryButton>
          <button type="button" onClick={enviarAoRelogio} data-testid="corrida-exportar" className="w-full min-h-[44px] mt-1 flex items-center justify-center gap-2 text-[0.8125rem] font-bold text-muted toque"><IconArrowDown size={16} />Baixar este treino para o relógio (TCX)</button>
        </section>
      ) : (
        <div className="mt-4">
          <Card className="!p-3.5 text-[0.875rem] text-muted">{plano.encerrado ? "Seu plano terminou. Seu personal vai montar o próximo." : "Sem treino marcado para esta semana."}</Card>
          <PrimaryButton onClick={() => setRegistrando(true)} data-testid="registrar-corrida-abrir">Registrar corrida</PrimaryButton>
        </div>
      )}

      {semana && (
        <Recolhe titulo={`Treinos da semana ${semana.n}: ${semana.nome}`} resumo={`${km(semana.feitoKm || 0)} de ${km(semana.volumeKm)} · ${semana.sessoes.filter((s) => s.feita).length} de ${semana.sessoes.length} treinos`} defaultAberto semPadding data-testid="corrida-semana">
          <TreinosDaSemana semana={semana} hoje={plano.hoje ? plano.hoje.data : null} />
        </Recolhe>
      )}

      <Recolhe titulo="Todas as semanas" resumo={`${plano.semanasTotal} semanas até a prova`} semPadding data-testid="corrida-semanas">
        <div className="px-3.5"><SemanasDoPlano semanas={plano.semanas} /></div>
      </Recolhe>

      <Recolhe titulo="Suas corridas" resumo={plano.historico.length ? `${plano.historico.length} registradas` : "Nada registrado ainda"} semPadding data-testid="corrida-historico">
        {plano.historico.length === 0 ? (
          <div className="px-3.5 py-3 text-[0.8125rem] text-muted">Registre sua primeira corrida e ela aparece aqui.</div>
        ) : (
          <ul className="divide-y divide-line">
            {plano.historico.map((c) => (
              <li key={c.id} className="px-3.5 py-2.5 min-h-[52px]" data-testid={`corrida-${c.id}`}>
                <div className="flex items-center gap-2">
                  <span className="flex-1 min-w-0 text-[0.875rem] font-bold">{dataCurta(c.data)} · {km(c.distanciaKm)} · {duracaoSeg(c.duracaoSeg)} · {ritmoTexto(c.duracaoSeg / c.distanciaKm)}/km</span>
                  {c.revisadaEm && <span className="f-selo ok" data-testid="corrida-visto">Visto pelo seu personal</span>}
                </div>
                <div className="text-[0.75rem] text-muted">{[c.esforco ? `esforço ${c.esforco}` : null, c.fcMedia ? `${c.fcMedia} bpm` : null, ORIGEM[c.origem], c.dor ? "com dor" : null].filter(Boolean).join(" · ")}</div>
              </li>
            ))}
          </ul>
        )}
      </Recolhe>

      {registrando && <RegistrarCorrida sessao={sessao || null} onSalvar={registrar} onFechar={() => setRegistrando(false)} />}
    </div>
  );
}
