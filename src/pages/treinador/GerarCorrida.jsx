import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { NoCampo } from "../../components/Campo";
import { useAlunos, useCorrida, useSugestaoCorrida } from "../../hooks/useData";
import { useToast } from "../../components/Toast";
import { Card, Chip, PrimaryButton, OutlineButton, Recolhe, Spinner } from "../../components/ui";
import BotaoVoltar from "../../components/BotaoVoltar";
import { BarrasDoPlano, CartaoDeSessao, RotuloCampo as Rotulo, TextoDestacado } from "../../components/corrida/PlanoUi";
import FiltrosManuais, { PorQue, Sugerido } from "../../components/corrida/FiltrosManuais";
import { ORIGENS, FILTROS } from "../../lib/corridaCatalogo";
import { PROVAS_BOTOES, NIVEIS, ENTRADAS, AMBICOES, ETAPAS_CAMINHADA, MODOS, AJUSTES, DIAS_CURTOS, km, minTexto, dataCurta } from "../../lib/corridaUi";
import { IconHeartbeat } from "../../icons";

const MARCA = "rgb(var(--c-marca))";
// Duração que o motor recomenda por prova (o personal muda de 8 a 30 semanas, para qualquer objetivo).
const IDEAL = { "5k": 10, "10k": 12, "15k": 12, "21k": 14, "30k": 16, "42k": 18, "55k": 20, ultra: 24 };
const DIAS_DEFAULT = [2, 4, 6, 7];
const MIN_SEMANAS = 8;
const MAX_SEMANAS = 30;
const AVISO = { viavel: null, apertado: ["Apertado", "rgb(var(--c-atencao-texto))"], nao_recomendado: ["Não recomendado", "rgb(var(--c-vermelho-texto))"] };

const num = (s) => (s === "" || s == null ? undefined : Number(String(s).replace(",", ".")));

// Assistente de plano de corrida: poucos toques (prova, semanas, dias, nível) e o motor monta a periodização inteira:
// volume, fases, longões, intensidade por zona e o polimento. Antes de atribuir o personal vê a prévia e pode ajustar.
export default function GerarCorrida() {
  const { alunoId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { data: alunos, loading: carregando } = useAlunos();
  const { data: atual, gerar, agir } = useCorrida(alunoId);
  const { data: sugestao } = useSugestaoCorrida(alunoId);
  const aluno = (alunos || []).find((a) => a.id === alunoId);

  const [prova, setProva] = useState("10k");
  const [semanas, setSemanas] = useState(null); // null = a duração recomendada para a prova
  const [nivel, setNivel] = useState(null); // null = o sistema usa o nível sugerido para o aluno
  const [entrada, setEntrada] = useState(null); // null = o sistema lê o aluno (já corre, do zero ou voltando de lesão)
  const [estagio, setEstagio] = useState(null); // etapa da corrida e caminhada (0 a 7); null = pelo teste e pelo relato do aluno
  const [ambicao, setAmbicao] = useState(null);
  const [longaoKm, setLongaoKm] = useState("");
  const [picoKm, setPicoKm] = useState("");
  const [dias, setDias] = useState(DIAS_DEFAULT);
  const [kmAtuais, setKmAtuais] = useState("");
  const [dataProva, setDataProva] = useState("");
  const [ultraKm, setUltraKm] = useState("80");
  const [progressao, setProgressao] = useState(null);
  const [distribuicao, setDistribuicao] = useState(null);
  const [diaLongao, setDiaLongao] = useState(null);
  const [tempoAlvo, setTempoAlvo] = useState("");
  const [modo, setModo] = useState(null);
  const [ajuste, setAjuste] = useState(null);
  const [previa, setPrevia] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const [semanaVista, setSemanaVista] = useState(null); // semana da prévia cujos treinos aparecem (aquecimento, principal e volta à calma)
  const [origem, setOrigem] = useState("automatico"); // sugerido (pela anamnese) | automatico | manual
  const [manual, setManual] = useState({ modelo: "classica", estimulos: {}, qualidades: null, aliviar: null, taper: null });
  const preencheu = useRef(false);

  // km por semana: começa pelo que o aluno corre de verdade (o servidor lê dos registros).
  useEffect(() => {
    if (preencheu.current || !atual || atual.sugestaoKm == null) return;
    preencheu.current = true;
    setKmAtuais(String(Math.round(atual.sugestaoKm)));
  }, [atual]);

  // Aplica a sugestão do sistema (da anamnese de corrida) nos campos; o personal ainda pode mexer em tudo.
  const usarSugestao = () => {
    const c = sugestao && sugestao.corpo;
    if (!c) return;
    setProva(c.prova); setSemanas(null); setNivel(c.nivel); setDias(c.dias); setDiaLongao(c.diaLongao ?? null);
    setEntrada(c.entrada ?? null); setEstagio(c.estagio ?? null); setAmbicao(c.ambicao ?? null); setLongaoKm(""); setPicoKm("");
    if (c.kmAtuais != null) setKmAtuais(String(Math.round(c.kmAtuais)));
    setDataProva(c.dataProva || ""); setProgressao(null); setDistribuicao(c.distribuicao ?? null);
    setManual({ modelo: c.modelo || "classica", estimulos: c.estimulos || {}, qualidades: null, aliviar: c.aliviar ?? null, taper: null });
  };
  const escolherOrigem = (id) => { setOrigem(id); if (id === "sugerido") usarSugestao(); };
  const efetivas = semanas ?? IDEAL[prova];
  // O que o sistema sugere para este aluno em cada filtro (da anamnese, dos testes e das corridas); o personal escolhe qualquer opção.
  const sug = sugestao && sugestao.corpo ? sugestao.corpo : null;
  const motivoDe = (id) => (sugestao && sugestao.motivos.find((m) => m.id === id) || {}).texto || null;
  const textoDias = (l) => l.map((d) => DIAS_CURTOS[d]).join(", ");
  const mesmosDias = (a, b) => a.length === b.length && a.every((d, i) => d === b[i]);
  const nomeDe = (lista, id) => (lista.find(([v]) => v === id) || [])[1];
  const corpo = useMemo(
    () => ({
      prova,
      nivel: nivel ?? (origem === "manual" ? sug?.nivel || aluno?.nivel || "intermediario" : undefined),
      entrada: entrada ?? undefined,
      estagio: estagio ?? undefined,
      ambicao: ambicao ?? undefined,
      longaoKm: num(longaoKm),
      picoKm: num(picoKm),
      dias,
      semanas: semanas ?? undefined,
      dataProva: dataProva || undefined,
      kmAtuais: num(kmAtuais),
      ultraKm: prova === "ultra" ? num(ultraKm) : undefined,
      progressao: progressao ?? undefined,
      distribuicao: distribuicao ?? undefined,
      diaLongao: diaLongao ?? undefined,
      tempoAlvoMin: num(tempoAlvo),
      modo: modo ?? undefined,
      ajuste: ajuste ?? undefined,
      origem,
      modelo: manual.modelo,
      estimulos: manual.estimulos,
      qualidades: manual.qualidades ?? undefined,
      aliviar: manual.aliviar ?? undefined,
      taper: manual.taper ?? undefined,
    }),
    [prova, nivel, entrada, estagio, ambicao, longaoKm, picoKm, dias, semanas, dataProva, kmAtuais, ultraKm, progressao, distribuicao, diaLongao, tempoAlvo, modo, ajuste, origem, manual, sug, aluno]
  );

  // Mudou algo: a prévia antiga deixa de valer.
  useEffect(() => setPrevia(null), [corpo]);

  const alternaDia = (d) => {
    setDias((x) => (x.includes(d) ? x.filter((v) => v !== d) : [...x, d].sort((a, b) => a - b)));
    setDiaLongao((l) => (l === d ? null : l));
  };
  const passo = (delta) => setSemanas(Math.min(MAX_SEMANAS, Math.max(MIN_SEMANAS, efetivas + delta)));

  const montar = async () => {
    setOcupado(true);
    try {
      const r = await gerar(corpo);
      setPrevia(r);
      setSemanaVista(null);
    } catch (err) {
      toast(err.message || "Não foi possível montar o plano agora.");
    } finally {
      setOcupado(false);
    }
  };
  const atribuir = async (rascunho = false) => {
    setOcupado(true);
    try {
      await agir({ ...corpo, acao: "atribuir", rascunho: rascunho || undefined });
      toast(rascunho ? "Rascunho guardado. O aluno só vê quando você publicar." : `Plano atribuído${aluno ? ` a ${aluno.nome}` : ""}. Ele já aparece no app do aluno.`, "ok");
      navigate(`/treinador/alunos/${alunoId}?aba=cardio`);
    } catch (err) {
      toast(err.message || "Não foi possível atribuir agora.");
      setOcupado(false);
    }
  };

  if (carregando) return <div className="min-h-screen flex items-center justify-center"><Spinner size={24} color={MARCA} /></div>;
  if (!aluno) return <div className="px-[18px] pt-6 text-sm text-muted">Aluno não encontrado.</div>;

  const plano = previa && previa.plano;
  const v = plano && plano.viabilidade;
  const sinal = v && AVISO[v.nivel];
  const diasLongao = dias;
  const primeiraComTreino = plano ? (plano.semanas.find((s) => s.sessoes && s.sessoes.length) || {}).n : null;

  return (
    <div className="px-[18px] pt-6 pb-8 page-enter">
      <NoCampo><BotaoVoltar onClick={() => navigate(-1)} sobreCampo>Voltar</BotaoVoltar></NoCampo>
      <div className="flex items-center gap-2">
        <IconHeartbeat size={18} color={MARCA} />
        <div className="font-display text-[1.125rem] font-bold">Plano de corrida · {aluno.nome}</div>
      </div>
      <TextoDestacado className="mt-2 mb-4" texto="Escolha como montar. O app calcula volume, fases, longões e a zona de cada treino. Você confere a prévia e pode guardar como rascunho antes de o aluno ver." />

      <section aria-label="Como montar o plano">
        <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Como montar o plano">
          {ORIGENS.map((o) => (
            <Chip key={o.id} ativo={origem === o.id} onClick={() => escolherOrigem(o.id)} className="!px-1 !h-auto py-2 flex-col" data-testid={`origem-${o.id}`}>{o.nome}</Chip>
          ))}
        </div>
        <div className="rounded-[12px] bg-surface2 px-3 py-2.5 mt-2 text-[0.8125rem] leading-snug" data-testid="origem-resumo"><b className="text-greenText">{ORIGENS.find((o) => o.id === origem).nome}:</b> {ORIGENS.find((o) => o.id === origem).resumo}</div>
        {sugestao && (
          <Recolhe titulo="O que o sistema vê neste aluno" resumo={sugestao.respondeu ? `${sugestao.motivos.length} pontos da anamnese, dos testes e das corridas` : "O aluno ainda não respondeu a anamnese de corrida"} defaultAberto={origem === "sugerido" && !sugestao.respondeu} className="mt-2" data-testid="sugestao-motivos">
            {sugestao.avisos.map((a) => <div key={a} className="rounded-[12px] px-3 py-2.5 mb-2" style={{ background: "rgb(255 176 32 / 0.16)", boxShadow: "inset 4px 0 0 rgb(var(--c-atencao-texto))" }}><div className="text-[0.75rem] font-extrabold uppercase tracking-wider mb-1" style={{ color: "rgb(var(--c-atencao-texto))" }}>Atenção</div><TextoDestacado texto={a} titulo={false} /></div>)}
            <ul className="space-y-2">{sugestao.motivos.map((m) => <li key={m.id} className="rounded-[12px] bg-surface2 px-3 py-2.5"><TextoDestacado texto={m.texto} titulo={false} /></li>)}</ul>
          </Recolhe>
        )}
      </section>

      {atual && atual.ativo && (
        <div className="mt-3 mb-1 rounded-[12px] bg-surface2 px-3.5 py-2.5" role="note"><TextoDestacado texto={`Este aluno já tem um plano de ${atual.provaNome.split(" (")[0]}. Ao atribuir um novo, o atual é encerrado.`} /></div>
      )}

      <section className="mt-5" aria-label="Prova">
        <Rotulo>Prova</Rotulo>
        <div className="grid grid-cols-4 gap-1.5" role="group" aria-label="Prova">
          {PROVAS_BOTOES.map(([id, rotulo]) => (
            <Chip key={id} ativo={prova === id} onClick={() => { setProva(id); setSemanas(null); }} className="!px-0" data-testid={`prova-${id}`}>{rotulo}</Chip>
          ))}
        </div>
        {sug && <Sugerido texto={nomeDe(PROVAS_BOTOES, sug.prova)} igual={prova === sug.prova} motivo={motivoDe("prova")} onUsar={() => { setProva(sug.prova); setSemanas(null); }} className="mt-1" />}
        {prova === "ultra" && (
          <label className="flex items-center gap-2 mt-2 text-[0.8125rem] font-bold">Distância (km)
            <input className="w-24 min-h-[44px] rounded-[12px] border-[1.5px] border-line bg-surface px-3 text-[0.9375rem]" inputMode="decimal" value={ultraKm} onChange={(e) => setUltraKm(e.target.value)} aria-label="Distância da ultra em quilômetros" />
          </label>
        )}
      </section>

      <section className="mt-4" aria-label="Duração do plano">
        <Rotulo>Duração do plano</Rotulo>
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => passo(-1)} disabled={efetivas <= MIN_SEMANAS} aria-label="Uma semana a menos" data-testid="semanas-menos" className="btn-3d w-12 h-12 rounded-[12px] bg-surface2 text-ink text-[1.25rem] font-extrabold disabled:opacity-40">−</button>
          <div className="min-w-[88px] text-center" data-testid="semanas-valor" aria-live="polite">
            <b className="font-num text-[1.5rem]">{efetivas}</b> <span className="text-[0.8125rem] text-muted">semanas</span>
          </div>
          <button type="button" onClick={() => passo(1)} disabled={efetivas >= MAX_SEMANAS} aria-label="Uma semana a mais" data-testid="semanas-mais" className="btn-3d w-12 h-12 rounded-[12px] bg-surface2 text-ink text-[1.25rem] font-extrabold disabled:opacity-40">+</button>
          <span className="text-[0.8125rem] text-muted leading-snug flex-1">{semanas == null || semanas === IDEAL[prova] ? "Recomendado para a prova." : (
            <button type="button" onClick={() => setSemanas(null)} className="f-btn-sm f-btn-s btn-3d min-h-[44px] justify-center text-center leading-tight py-1 !h-auto">Voltar ao recomendado ({IDEAL[prova]})</button>
          )}</span>
        </div>
        <div className="text-[0.8125rem] text-muted mt-1.5">De <b className="text-ink">{MIN_SEMANAS} a {MAX_SEMANAS} semanas</b>, para qualquer prova.</div>
        <PorQue porque={FILTROS.semanas.porque} fonte={FILTROS.semanas.fonte} />
      </section>

      <section className="mt-4" aria-label="Dias de corrida">
        <Rotulo>Dias de corrida ({dias.length} por semana)</Rotulo>
        <div className="grid grid-cols-7 gap-1" role="group" aria-label="Dias da semana">
          {[1, 2, 3, 4, 5, 6, 7].map((d) => (
            <Chip key={d} ativo={dias.includes(d)} onClick={() => alternaDia(d)} className="!px-0 !rounded-[10px] capitalize" aria-label={`Correr ${DIAS_CURTOS[d]}`} data-testid={`dia-${d}`}>{DIAS_CURTOS[d]}</Chip>
          ))}
        </div>
        {sug && <Sugerido texto={textoDias(sug.dias)} igual={mesmosDias(dias, sug.dias)} motivo={motivoDe("dias")} onUsar={() => { setDias(sug.dias); setDiaLongao(sug.diaLongao ?? null); }} className="mt-1" />}
      </section>

      <section className="mt-4" aria-label="Nível">
        <Rotulo>Nível do aluno</Rotulo>
        <div className="grid grid-cols-4 gap-1.5" role="group" aria-label="Nível">
          <Chip ativo={nivel == null} onClick={() => setNivel(null)} className="!px-1" data-testid="nivel-auto">Auto</Chip>
          {NIVEIS.map(([id, rotulo]) => <Chip key={id} ativo={nivel === id} onClick={() => setNivel(id)} className="!px-0.5 text-[0.8125rem]" data-testid={`nivel-${id}`}>{rotulo}</Chip>)}
        </div>
        {sug && <Sugerido texto={nomeDe(NIVEIS, sug.nivel)} igual={nivel == null || nivel === sug.nivel} motivo={motivoDe("nivel")} onUsar={() => setNivel(sug.nivel)} className="mt-1" />}
        <label className="flex items-center gap-2 mt-3 text-[0.8125rem] font-bold">Corre hoje, em média (km/semana)
          <input className="w-20 min-h-[44px] rounded-[12px] border-[1.5px] border-line bg-surface px-3 text-[0.9375rem]" inputMode="decimal" value={kmAtuais} onChange={(e) => setKmAtuais(e.target.value)} aria-label="Quilômetros por semana hoje" data-testid="km-atuais" />
        </label>
        {sug && sug.kmAtuais != null && <Sugerido texto={km(sug.kmAtuais)} igual={num(kmAtuais) === Math.round(sug.kmAtuais)} motivo={motivoDe("kmAtuais")} onUsar={() => setKmAtuais(String(Math.round(sug.kmAtuais)))} className="mt-1" />}
      </section>

      <section className="mt-4" aria-label="Como o aluno começa">
        <Rotulo>Como o aluno começa</Rotulo>
        <div className="grid grid-cols-4 gap-1.5" role="group" aria-label="Como o aluno começa">
          <Chip ativo={entrada == null} onClick={() => { setEntrada(null); setEstagio(null); }} className="!px-1" data-testid="entrada-auto">Auto</Chip>
          {ENTRADAS.map(([id, rotulo]) => <Chip key={id} ativo={entrada === id} onClick={() => setEntrada(id)} className="!px-0.5 !h-auto py-2 text-[0.8125rem] leading-tight" data-testid={`entrada-${id}`}>{rotulo}</Chip>)}
        </div>
        {sug && sug.entrada && <Sugerido texto={nomeDe(ENTRADAS, sug.entrada)} igual={entrada == null || entrada === sug.entrada} motivo={motivoDe("entrada")} onUsar={() => setEntrada(sug.entrada)} className="mt-1" />}
        <PorQue porque={FILTROS.entrada.porque} fonte={FILTROS.entrada.fonte} rotulo="O que a literatura diz" />
        {(entrada === "zero" || entrada === "retorno" || (entrada == null && sug && sug.entrada !== "regular")) && (
          <div className="flex items-center gap-3 mt-2" data-testid="etapa-caminhada">
            <button type="button" onClick={() => setEstagio((e) => Math.max(0, (e ?? sug?.estagio ?? 0) - 1))} aria-label="Etapa anterior da corrida e caminhada" className="btn-3d w-12 h-12 rounded-[12px] bg-surface2 text-ink text-[1.25rem] font-extrabold">−</button>
            <div className="flex-1 text-center text-[0.8125rem] leading-snug" aria-live="polite">
              {estagio == null ? <b>Etapa automática</b> : <><b>Etapa {estagio + 1} de {ETAPAS_CAMINHADA.length}</b>: corre {ETAPAS_CAMINHADA[estagio][0]} min e caminha {ETAPAS_CAMINHADA[estagio][1]} min</>}
              <div className="text-muted text-[0.75rem]">{estagio == null ? "Vem do teste de Cooper e do que o aluno corre sem parar." : <button type="button" onClick={() => setEstagio(null)} className="f-btn-sm f-btn-s btn-3d mt-1 min-h-[44px] justify-center">Voltar ao automático</button>}</div>
            </div>
            <button type="button" onClick={() => setEstagio((e) => Math.min(ETAPAS_CAMINHADA.length - 1, (e ?? sug?.estagio ?? 0) + 1))} aria-label="Próxima etapa da corrida e caminhada" className="btn-3d w-12 h-12 rounded-[12px] bg-surface2 text-ink text-[1.25rem] font-extrabold">+</button>
          </div>
        )}
      </section>

      <Recolhe titulo="Mais opções" resumo="Volume e longão, data da prova, tempo-alvo, quem libera as semanas" className="mt-4" data-testid="corrida-opcoes">
        <div className="space-y-4">
          <div>
            <Rotulo>Ambição do plano</Rotulo>
            <div className="grid grid-cols-4 gap-1.5" role="group" aria-label="Ambição do plano">
              <Chip ativo={ambicao == null} onClick={() => setAmbicao(null)} className="!px-1">Auto</Chip>
              {AMBICOES.map(([id, rotulo]) => <Chip key={id} ativo={ambicao === id} onClick={() => setAmbicao(id)} className="!px-0.5 text-[0.8125rem]" data-testid={`ambicao-${id}`}>{rotulo}</Chip>)}
            </div>
            {sug && sug.ambicao && <Sugerido texto={nomeDe(AMBICOES, sug.ambicao)} igual={ambicao == null || ambicao === sug.ambicao} motivo={motivoDe("ambicao")} onUsar={() => setAmbicao(sug.ambicao)} className="mt-1" />}
            <PorQue porque={FILTROS.ambicao.porque} fonte={FILTROS.ambicao.fonte} rotulo="O que a literatura diz" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-[0.8125rem] font-bold">Maior longão (km)
              <input className="mt-1 w-full min-h-[44px] rounded-[12px] border-[1.5px] border-line bg-surface px-3 text-[0.9375rem]" inputMode="decimal" placeholder={plano?.parametros?.longaoAlvoKm != null ? String(plano.parametros.longaoAlvoKm) : "Automático"} value={longaoKm} onChange={(e) => setLongaoKm(e.target.value)} aria-label="Maior longão do plano em quilômetros" data-testid="longao-km" />
            </label>
            <label className="block text-[0.8125rem] font-bold">Volume de pico (km/sem)
              <input className="mt-1 w-full min-h-[44px] rounded-[12px] border-[1.5px] border-line bg-surface px-3 text-[0.9375rem]" inputMode="decimal" placeholder={plano?.parametros?.picoAlvoKm != null ? String(plano.parametros.picoAlvoKm) : "Automático"} value={picoKm} onChange={(e) => setPicoKm(e.target.value)} aria-label="Volume de pico por semana em quilômetros" data-testid="pico-km" />
            </label>
          </div>
          <div className="-mt-2">
            <TextoDestacado texto="Vazio: o sistema calcula pelo perfil do aluno e pelas semanas. Se você escolher, o plano chega lá, e o aviso de viabilidade diz se é arriscado." titulo={false} />
            <PorQue porque={FILTROS.longao.porque} fonte={FILTROS.longao.fonte} rotulo="O que a literatura diz" />
          </div>
          <label className="block text-[0.8125rem] font-bold">Data da prova (opcional)
            <input type="date" className="mt-1 w-full min-h-[44px] rounded-[12px] border-[1.5px] border-line bg-surface px-3 text-[0.9375rem]" value={dataProva} onChange={(e) => setDataProva(e.target.value)} aria-label="Data da prova" />
            <span className="block text-[0.8125rem] text-muted font-normal mt-1">Com a data, o plano <b className="text-ink">se encaixa no calendário</b> e termina na semana da prova.</span>
          </label>
          <div>
            <Rotulo>Dia do longão</Rotulo>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Dia do longão">
              <Chip ativo={diaLongao == null} onClick={() => setDiaLongao(null)}>Automático</Chip>
              {diasLongao.map((d) => <Chip key={d} ativo={diaLongao === d} onClick={() => setDiaLongao(d)} className="capitalize">{DIAS_CURTOS[d]}</Chip>)}
            </div>
          </div>
          <div>
            <Rotulo>Progressão do volume</Rotulo>
            <div className="flex gap-1.5" role="group" aria-label="Progressão do volume">
              <Chip ativo={progressao == null} onClick={() => setProgressao(null)}>Padrão</Chip>
              {[5, 8, 10].map((p) => <Chip key={p} ativo={progressao === p} onClick={() => setProgressao(p)}>{p}%</Chip>)}
            </div>
            <PorQue porque={FILTROS.progressao.porque} fonte={FILTROS.progressao.fonte} />
          </div>
          <div>
            <Rotulo>Distribuição da intensidade</Rotulo>
            <div className="flex gap-1.5" role="group" aria-label="Distribuição da intensidade">
              <Chip ativo={distribuicao == null} onClick={() => setDistribuicao(null)}>Padrão</Chip>
              <Chip ativo={distribuicao === "polarizado"} onClick={() => setDistribuicao("polarizado")}>Polarizado</Chip>
              <Chip ativo={distribuicao === "piramidal"} onClick={() => setDistribuicao("piramidal")}>Piramidal</Chip>
            </div>
            <PorQue porque={FILTROS.distribuicao.porque} fonte={FILTROS.distribuicao.fonte} />
          </div>
          <label className="flex items-center gap-2 text-[0.8125rem] font-bold">Tempo-alvo da prova (min)
            <input className="w-24 min-h-[44px] rounded-[12px] border-[1.5px] border-line bg-surface px-3 text-[0.9375rem]" inputMode="decimal" value={tempoAlvo} onChange={(e) => setTempoAlvo(e.target.value)} aria-label="Tempo alvo em minutos" />
          </label>
          <div>
            <Rotulo>Quem libera as semanas</Rotulo>
            <div className="space-y-1.5" role="radiogroup" aria-label="Quem libera as semanas">
              <Chip ativo={modo == null} onClick={() => setModo(null)} className="w-full text-left">Padrão das suas regras</Chip>
              {MODOS.map(([id, rotulo, dica]) => (
                <Chip key={id} ativo={modo === id} onClick={() => setModo(id)} className="w-full !justify-start text-left !h-auto py-2">{rotulo}<span className="block text-[0.75rem] font-normal opacity-80">{dica}</span></Chip>
              ))}
            </div>
          </div>
          <div>
            <Rotulo>Quando o plano pede ajuste</Rotulo>
            <div className="flex gap-1.5" role="group" aria-label="Ajuste do plano">
              <Chip ativo={ajuste == null} onClick={() => setAjuste(null)}>Padrão</Chip>
              {AJUSTES.map(([id, rotulo]) => <Chip key={id} ativo={ajuste === id} onClick={() => setAjuste(id)}>{rotulo}</Chip>)}
            </div>
          </div>
        </div>
      </Recolhe>

      {origem === "manual" && <FiltrosManuais valores={manual} mudar={(p) => setManual((m) => ({ ...m, ...p }))} prova={prova} sugerido={sug} motivoDe={motivoDe} />}

      {!plano ? (
        <PrimaryButton onClick={montar} disabled={ocupado || dias.length < 3} data-testid="montar-corrida">{ocupado ? "Montando…" : "Montar plano"}</PrimaryButton>
      ) : (
        <section className="mt-5" aria-label="Prévia do plano" data-testid="previa-corrida">
          <div className="f-secao"><h2 className="!text-[1.1875rem]">{plano.provaNome.split(" (")[0]} · {plano.semanasTotal} semanas</h2></div>
          <Card className="!p-3.5 mt-2">
            <div className="text-[0.8125rem] text-muted">Começa em <b className="text-ink">{dataCurta(plano.inicio)}</b> · prova em <b className="text-ink">{dataCurta(plano.dataProva)}</b></div>
            {sinal && <div className="text-[1rem] font-extrabold mt-2" style={{ color: sinal[1] }} data-testid="viabilidade">{sinal[0]}</div>}
            {v.motivos.map((m) => <TextoDestacado key={m} className="mt-1.5" texto={m} titulo={false} />)}
            {plano.avisos.map((m) => <div key={m} className="rounded-[12px] bg-surface2 px-3 py-2 mt-2"><TextoDestacado texto={m} titulo={false} /></div>)}
            {v.alternativas.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                {v.alternativas.map((a) => (
                  <OutlineButton key={a.texto} className="!w-auto !mt-0 !min-h-[44px] px-3 text-[0.8125rem]" onClick={() => (a.tipo === "semanas" ? setSemanas(a.semanas) : setProva(a.prova))}>{a.texto}</OutlineButton>
                ))}
              </div>
            )}
            <div className="grid grid-cols-3 gap-2 mt-3 text-center">
              <div className="rounded-[12px] bg-surface2 py-2"><b className="font-num text-[1.125rem]">{km(plano.resumo.picoKm)}</b><div className="text-[0.75rem] text-muted">semana de pico</div></div>
              <div className="rounded-[12px] bg-surface2 py-2"><b className="font-num text-[1.125rem]">{km(plano.resumo.longaoMaxKm)}</b><div className="text-[0.75rem] text-muted">maior longão</div></div>
              <div className="rounded-[12px] bg-surface2 py-2"><b className="font-num text-[1.125rem]">{minTexto(v.previsaoMin)}</b><div className="text-[0.75rem] text-muted">previsão de prova</div></div>
            </div>
            <div className="mt-3"><BarrasDoPlano semanas={plano.semanas} /></div>
            <Recolhe titulo="Treinos de cada semana" resumo="Aquecimento, principal e volta à calma, com a zona de cada bloco" className="mt-3" data-testid="previa-treinos">
              <div className="flex gap-1.5 overflow-x-auto pb-2" role="group" aria-label="Semana a mostrar">
                {plano.semanas.filter((s) => s.sessoes && s.sessoes.length).map((s) => (
                  <Chip key={s.n} ativo={(semanaVista ?? primeiraComTreino) === s.n} onClick={() => setSemanaVista(s.n)} className="!px-3" data-testid={`previa-semana-${s.n}`}>Sem. {s.n}</Chip>
                ))}
              </div>
              <div className="space-y-2">
                {(plano.semanas.find((s) => s.n === (semanaVista ?? primeiraComTreino)) || { sessoes: [] }).sessoes.map((s) => <CartaoDeSessao key={s.data} sessao={s} />)}
              </div>
              <div className="mt-3 rounded-[12px] bg-surface2 px-3 py-2.5"><TextoDestacado texto="Depois de atribuir ou guardar o rascunho, você edita blocos, zonas e distâncias de cada treino e envia o treino ao relógio do aluno com um toque (arquivo TCX)." titulo={false} /></div>
            </Recolhe>
            <div className="text-[0.8125rem] text-muted mt-3"><b className="text-ink">{plano.resumo.distribuicaoMedia.leve}%</b> leve · <b className="text-ink">{plano.resumo.distribuicaoMedia.moderado}%</b> moderado · <b className="text-ink">{plano.resumo.distribuicaoMedia.forte}%</b> forte</div>
          </Card>
          <PrimaryButton onClick={() => atribuir(false)} disabled={ocupado} data-testid="atribuir-corrida">{ocupado ? "Atribuindo…" : `Atribuir a ${aluno.nome}`}</PrimaryButton>
          <OutlineButton onClick={() => atribuir(true)} disabled={ocupado} data-testid="rascunho-corrida">Guardar como rascunho</OutlineButton>
          <p className="text-[0.8125rem] text-muted text-center mt-2 leading-snug">No rascunho <b className="text-ink">o aluno não vê nada</b>. Você edita semanas e treinos e publica quando quiser.</p>
        </section>
      )}
    </div>
  );
}
