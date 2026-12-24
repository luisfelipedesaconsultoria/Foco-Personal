import React, { useState } from "react";
import { useOutletContext } from "react-router-dom";
import { Titulo, NoCampo } from "../../components/Campo";
import { useCorrida } from "../../hooks/useData";
import { useToast } from "../../components/Toast";
import { Spinner, EmptyState, ErrorState, PrimaryButton, OutlineButton, Recolhe, Card, TextoDestacado, frases, BotaoPequeno } from "../../components/ui";
import { CartaoDeSessao, SemanasDoPlano, BlocosDaSessao, NotaDoTreino } from "../../components/corrida/PlanoUi";
import RegistrarCorrida from "../../components/corrida/RegistrarCorrida";
import { km, minTexto, duracaoSeg, dataCurta, TIPO_SESSAO, DIAS_CURTOS, diaDaSemana } from "../../lib/corridaUi";
import { ritmoTexto } from "../../lib/zonasCorrida";
import { baixarTcx } from "../../lib/baixarTcx";
import { IconHeartbeat, IconArrowDown, IconChevronRight } from "../../icons";
import BlockedScreen from "./BlockedScreen";
import { faltaTexto } from "../../lib/format";

const MARCA = "rgb(var(--cor-marca))";
const ORIGEM = { manual: "digitada", fit: "arquivo FIT", gpx: "arquivo GPX", tcx: "arquivo TCX", strava: "Strava" };

// Os treinos da semana liberada: uma linha por dia; um toque abre os blocos, o ritmo e os batimentos de cada zona.
function TreinosDaSemana({ semana, hoje }) {
  const [aberta, setAberta] = useState(null);
  return (
    <ul className="p-2.5 space-y-1.5" aria-label={`Treinos da semana ${semana.n}`}>
      {semana.sessoes.map((s) => {
        const abre = aberta === s.data;
        const [a, b] = s.esforco || [];
        return (
          <li key={s.data} className={`rounded-cartao bg-superficie-2 ${s.data === hoje ? "border-[1.5px]" : "border border-linha"}`} style={s.data === hoje ? { borderColor: "rgb(var(--cor-marca))" } : undefined} data-testid={`treino-semana-${s.data}`}>
            <button type="button" onClick={() => setAberta(abre ? null : s.data)} aria-expanded={abre} className="w-full px-3 py-2 flex items-center gap-3 min-h-[56px] text-left toque">
              <span className="w-11 h-11 rounded-controle bg-superficie flex flex-col items-center justify-center flex-shrink-0 leading-tight"><span className="text-legenda font-extrabold uppercase text-marca-texto">{DIAS_CURTOS[diaDaSemana(s.data)]}</span><span className="font-num text-corpo">{dataCurta(s.data)}</span></span>
              <span className="flex-1 min-w-0 leading-snug"><b className="block text-corpo">{s.nome}</b><span className="block text-apoio text-texto-2">{TIPO_SESSAO[s.tipo]} · <b className="text-texto">{km(s.distanciaKm)}</b> · {minTexto(s.duracaoMin)}{s.data === hoje ? " · hoje" : ""}</span></span>
              {s.feita ? <span className="f-selo ok">Feito</span> : null}
              <span className="flex-shrink-0 flex" style={{ transform: abre ? "rotate(90deg)" : "none", transition: "transform .2s" }}><IconChevronRight size={16} color="rgb(var(--cor-texto-2))" /></span>
            </button>
            {abre && (
              <div className="px-3 pb-3 page-enter" data-testid="treino-semana-detalhe">
                {a ? <div className="text-apoio text-texto-2 mb-1.5">Esforço <b className="text-texto">{a === b ? a : `${a} a ${b}`}</b> de 10</div> : null}
                <BlocosDaSessao blocos={s.blocos} />
                <NotaDoTreino nota={s.nota} />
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
    <section className="mt-4 rounded-cartao bg-superficie px-3.5 py-3.5" aria-label={`Sobre a semana ${semana.n}`} data-testid="corrida-explicacao">
      <div className="flex items-center gap-2 mb-1.5">
        <div className="flex-1 min-w-0 text-legenda font-extrabold uppercase tracking-wider text-marca-texto">Seu personal sobre a semana {semana.n}</div>
        {frases(semana.explicacao).length > 2 && <BotaoPequeno type="button" onClick={() => setInteiro((v) => !v)} aria-expanded={inteiro} className="flex-shrink-0" data-testid="corrida-explicacao-mais">{inteiro ? "Mostrar menos" : "Ler tudo"}</BotaoPequeno>}
      </div>
      <TextoDestacado texto={semana.explicacao} ate={inteiro ? null : 2} />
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
      baixarTcx(r.nome, r.tcx);
    } catch (err) {
      toast(err.message || "Não foi possível gerar o arquivo agora.");
    }
  };

  return (
    <div className="px-[18px] pt-5 pb-4 page-enter">
      <Titulo>Corrida</Titulo>
      <NoCampo>
        <div className="text-apoio font-bold opacity-80" data-testid="corrida-subtitulo">{plano.provaNome.split(" (")[0]} · semana {semana ? semana.n : 1} de {plano.semanasTotal}</div>
        <div className="mt-1 text-apoio opacity-75">{plano.encerrado ? "Plano concluído." : plano.comecaEm ? `O plano começa em ${dataCurta(plano.comecaEm)}.` : plano.diasParaProva > 0 ? `${faltaTexto(plano.diasParaProva, "dia", "dias")} para a prova (${dataCurta(plano.dataProva)}).` : "Dia de prova!"}</div>
      </NoCampo>

      {plano.liberacao.aguardando && (
        <div className="mt-4 rounded-cartao px-3.5 py-3.5" role="status" data-testid="corrida-aguardando" style={{ background: "rgb(255 176 32 / 0.16)", color: "rgb(var(--cor-atencao-texto))" }}>
          <div className="text-corpo font-bold leading-snug">{plano.liberacao.texto}</div>
          <div className="text-apoio leading-snug mt-1">A <b>semana {plano.liberacao.proxima}</b> abre quando seu personal liberar. Enquanto isso, repita os treinos da semana {semana.n}.</div>
        </div>
      )}

      {semana && semana.explicacao && <TextoDaSemana semana={semana} />}

      {semana && sessao ? (
        <section className="mt-4" aria-label={eHoje ? "Treino de hoje" : "Próximo treino"}>
          <div className="f-secao"><h2 className="!text-secao">{eHoje ? "Hoje" : sessao.repetida ? "Para repetir" : "Próximo treino"}</h2></div>
          <CartaoDeSessao sessao={sessao} destaque comBlocos />
          <PrimaryButton onClick={() => setRegistrando(true)} data-testid="registrar-corrida-abrir">Registrar corrida</PrimaryButton>
          <OutlineButton className="!min-h-[46px]" onClick={enviarAoRelogio} data-testid="corrida-exportar"><IconArrowDown size={16} />Baixar este treino para o relógio (TCX)</OutlineButton>
        </section>
      ) : (
        <div className="mt-4">
          <Card className="!p-3.5"><TextoDestacado texto={plano.encerrado ? "Seu plano terminou. Seu personal vai montar o próximo." : "Sem treino marcado para esta semana."} /></Card>
          <PrimaryButton onClick={() => setRegistrando(true)} data-testid="registrar-corrida-abrir">Registrar corrida</PrimaryButton>
        </div>
      )}

      {semana && (
        <Recolhe titulo={`Treinos da semana ${semana.n}: ${semana.nome}`} resumo={`${km(semana.feitoKm || 0)} de ${km(semana.volumeKm)} · ${semana.sessoes.filter((s) => s.feita).length} de ${semana.sessoes.length} treinos`} defaultAberto semPadding data-testid="corrida-semana">
          <TreinosDaSemana semana={semana} hoje={plano.hoje ? plano.hoje.data : null} />
        </Recolhe>
      )}

      <Recolhe titulo="Todas as semanas" resumo={`${plano.semanasTotal} semanas até a prova`} semPadding data-testid="corrida-semanas">
        <div className="p-2.5"><SemanasDoPlano semanas={plano.semanas} /></div>
      </Recolhe>

      <Recolhe titulo="Suas corridas" resumo={plano.historico.length ? `${plano.historico.length} registradas` : "Nada registrado ainda"} semPadding data-testid="corrida-historico">
        {plano.historico.length === 0 ? (
          <div className="px-3.5 py-3 text-apoio text-texto-2">Registre sua primeira corrida e ela aparece aqui.</div>
        ) : (
          <ul className="p-2.5 space-y-2">
            {plano.historico.map((c) => (
              <li key={c.id} className="rounded-controle bg-superficie-2 px-3 py-2.5 min-h-[52px]" data-testid={`corrida-${c.id}`}>
                <div className="flex items-center gap-2">
                  <span className="flex-1 min-w-0 text-legenda font-extrabold uppercase tracking-wider text-marca-texto">{dataCurta(c.data)}</span>
                  {c.dor && <span className="f-selo risco">Com dor</span>}
                  {c.revisadaEm && <span className="f-selo ok" data-testid="corrida-visto">Visto pelo seu personal</span>}
                </div>
                <div className="text-corpo font-bold mt-0.5">{km(c.distanciaKm)} · {duracaoSeg(c.duracaoSeg)} · {ritmoTexto(c.duracaoSeg / c.distanciaKm)}/km</div>
                <div className="text-legenda text-texto-2">{[c.esforco ? `esforço ${c.esforco}` : null, c.fcMedia ? `${c.fcMedia} bpm` : null, ORIGEM[c.origem]].filter(Boolean).join(" · ")}</div>
              </li>
            ))}
          </ul>
        )}
      </Recolhe>

      {registrando && <RegistrarCorrida sessao={sessao || null} onSalvar={registrar} onFechar={() => setRegistrando(false)} />}
    </div>
  );
}
