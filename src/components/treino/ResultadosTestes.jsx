import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useReferenciasTestes, useTestesDoAluno } from "../../hooks/useData";
import ReferenciaTeste, { SemReferencia } from "./ReferenciaTeste";
import { Card, EmptyState, ErrorState, ListaSkeleton, OutlineButton, PrimaryButton } from "../ui";
import { nomeLimpo } from "../../lib/metodos";
import { GRUPOS, comparar, dicaDeMelhora, fmt, leituras, protocolo, resultadoDoPonto, textoResultado } from "../../lib/testes";
import { ComparadorExecucao } from "./ExecucaoDoTeste";
import { IconTrend, IconInfo, IconArrowRight, IconVideo } from "../../icons";
import ZonasDeCorrida from "../ZonasDeCorrida";

// Resultados dos testes físicos: o aluno e o personal veem os mesmos gráficos, cada teste comparado com ele mesmo.
// Seta verde = melhorou desde o teste anterior (para "menor é melhor", como tempo de prova, descer é melhorar).

const dia = (iso, ano = false) => new Date(iso).toLocaleDateString("pt-BR", ano ? { day: "2-digit", month: "2-digit", year: "2-digit" } : { day: "2-digit", month: "2-digit" });

// Pontos (data + resultado) de um teste, do mais antigo ao mais novo.
export function serieDoTeste(def, pontos) {
  return (pontos || []).map((p) => ({ data: p.data, v: resultadoDoPonto(def, p), p })).filter((x) => x.v != null);
}

// Quanto mudou do penúltimo para o último ponto.
export function mudancaDoTeste(def, serie) {
  if (serie.length < 2) return { pct: null, melhorou: null, texto: null };
  return comparar(def, serie[serie.length - 2].v, serie[serie.length - 1].v);
}

export function Variacao({ mudanca, className = "" }) {
  if (!mudanca || mudanca.melhorou === null && mudanca.pct === null) return null;
  const cor = mudanca.melhorou === true ? "rgb(var(--c-marca-texto))" : mudanca.melhorou === false ? "rgb(var(--c-coral))" : "rgb(var(--c-muted))";
  const fundo = mudanca.melhorou === true ? "rgb(var(--c-marca) / 0.16)" : mudanca.melhorou === false ? "rgb(var(--c-coral) / 0.14)" : "rgb(var(--c-ink) / 0.08)";
  const seta = mudanca.melhorou === true ? "↑" : mudanca.melhorou === false ? "↓" : "=";
  return (
    <span className={`inline-flex items-center gap-1 h-6 px-2 rounded-[8px] text-[0.6875rem] font-extrabold whitespace-nowrap ${className}`} style={{ color: cor, background: fundo }} aria-label={mudanca.texto || undefined}>
      {seta} {mudanca.pct === 0 ? "igual" : `${fmt(mudanca.pct, 1)}%`}
    </span>
  );
}

// Linha de evolução do teste. `melhorou` define a cor; o último ponto fica destacado.
export function GraficoTeste({ def, serie, altura = 96, mini = false }) {
  const largura = mini ? 84 : 320;
  const alt = mini ? 30 : altura;
  const pad = mini ? 4 : 12;
  const topo = mini ? pad : 28; // espaço para o número acima do ponto mais alto
  const valores = serie.map((s) => s.v);
  if (serie.length < 2) return null;
  const min = Math.min(...valores);
  const max = Math.max(...valores);
  const faixa = max - min || 1;
  const x = (i) => pad + (i * (largura - pad * 2)) / (serie.length - 1);
  // Série toda igual: a linha fica no meio (e não colada embaixo).
  const y = (v) => (max === min ? (topo + alt - pad) / 2 : alt - pad - ((v - min) / faixa) * (alt - pad - topo));
  const linha = serie.map((s, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(s.v).toFixed(1)}`).join(" ");
  const area = `${linha} L${x(serie.length - 1).toFixed(1)} ${alt - pad / 2} L${x(0).toFixed(1)} ${alt - pad / 2} Z`;
  const menorMelhor = def.medida === "valor" && def.melhor === "menor";
  // A cor segue a mesma regra da seta ao lado (último teste contra o anterior): um só sinal por cartão.
  const anterior = valores[valores.length - 2];
  const ultimoValor = valores[valores.length - 1];
  const melhorou = menorMelhor ? ultimoValor <= anterior : ultimoValor >= anterior;
  const cor = melhorou ? "rgb(var(--c-marca))" : "#FF6B6B";
  const ult = serie.length - 1;
  return (
    <svg viewBox={`0 0 ${largura} ${alt}`} width={mini ? largura : "100%"} height={mini ? alt : undefined} className={mini ? "flex-shrink-0" : "block w-full h-auto"} role="img" aria-label={`${nomeLimpo(def.nome)}: de ${textoResultado(def, valores[0])} para ${textoResultado(def, valores[ult])} em ${serie.length} medições`} data-testid={mini ? undefined : "grafico-teste"}>
      {!mini && [0.25, 0.5, 0.75].map((f) => <line key={f} x1={pad} x2={largura - pad} y1={topo + f * (alt - pad - topo)} y2={topo + f * (alt - pad - topo)} stroke="rgb(var(--c-line))" strokeWidth="1" strokeDasharray="3 4" />)}
      {!mini && <path d={area} fill={cor} opacity="0.12" />}
      <path d={linha} fill="none" stroke={cor} strokeWidth={mini ? 2 : 2.5} strokeLinecap="round" strokeLinejoin="round" />
      {serie.map((s, i) => (
        <circle key={i} cx={x(i)} cy={y(s.v)} r={i === ult ? (mini ? 3 : 5) : mini ? 0 : 3.2} fill={i === ult ? cor : "rgb(var(--c-surface))"} stroke={cor} strokeWidth={i === ult ? 0 : 2} />
      ))}
      {!mini && (
        <>
          <text x={x(0)} y={y(serie[0].v) - 8} fontSize="11" fontWeight="700" fill="rgb(var(--c-muted))" textAnchor={serie.length > 1 ? "start" : "middle"}>{fmt(serie[0].v, def.medida === "carga" ? 1 : def.casas ?? 1)}</text>
          <text x={x(ult)} y={y(serie[ult].v) - 9} fontSize="12" fontWeight="800" fill={cor} textAnchor="end">{fmt(serie[ult].v, def.medida === "carga" ? 1 : def.casas ?? 1)}</text>
        </>
      )}
    </svg>
  );
}

// Um teste: resultado atual em destaque, quanto mudou, o gráfico e "o que significa" (para entender sem ser da área).
export function CartaoResultado({ nome, pontos, inicialAberto = false, alunoId, modo = "aluno", referencia = null }) {
  const def = protocolo(nome);
  const serie = useMemo(() => serieDoTeste(def, pontos), [def, pontos]);
  const [aberto, setAberto] = useState(inicialAberto);
  const [comparando, setComparando] = useState(false);
  if (!serie.length) return null;
  const gravadas = modo === "treinador" ? (pontos || []).filter((p) => p.temVideo) : [];
  const ultimo = serie[serie.length - 1];
  const mudanca = mudancaDoTeste(def, serie);
  const melhor = serie.reduce((m, s) => (def.medida === "valor" && def.melhor === "menor" ? Math.min(m, s.v) : Math.max(m, s.v)), serie[0].v);
  const extras = leituras(def, ultimo.v);
  const grupo = GRUPOS.find((g) => g.id === def.grupo);
  const ex = ultimo.p.execucao;
  return (
    <Card className="!p-3.5" data-testid={`resultado-${nome}`}>
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <div className="font-bold text-[0.9375rem] leading-snug break-words">{nomeLimpo(nome)}</div>
          <div className="text-[0.75rem] text-muted mt-0.5">{grupo ? `${grupo.curto} · ` : ""}medido em {dia(ultimo.data, true)}</div>
        </div>
        <div className="text-right flex-shrink-0">
          <div className="font-display leading-none text-[1.75rem]" style={{ fontStretch: "70%", fontWeight: 800 }} data-testid="valor-teste">{textoResultado(def, ultimo.v)}</div>
          <div className="mt-1.5 flex justify-end"><Variacao mudanca={mudanca} /></div>
        </div>
      </div>

      {serie.length > 1 ? (
        <div className="mt-2.5">
          <GraficoTeste def={def} serie={serie} />
          <div className="flex justify-between text-[0.6875rem] text-muted font-bold -mt-0.5 px-1">
            <span>{dia(serie[0].data, true)}</span>
            <span>{serie.length} medições</span>
            <span>{dia(ultimo.data, true)}</span>
          </div>
        </div>
      ) : (
        <div className="mt-2.5 text-[0.8125rem] text-muted leading-relaxed">Primeira medição: ela é o ponto de partida. No próximo teste você vê aqui o quanto evoluiu.</div>
      )}

      {referencia && (referencia.referencia || referencia.editais?.length > 0) && (
        <div className="mt-2.5 border-t border-line pt-2.5">
          <ReferenciaTeste r={referencia} modo={modo} />
        </div>
      )}

      {gravadas.length > 0 && (
        <button type="button" onClick={() => setComparando(true)} data-testid={`execucoes-${nome}`} className="mt-2.5 min-h-[44px] w-full rounded-xl bg-surface2 px-3 flex items-center gap-2 text-[0.8125rem] font-extrabold text-left toque">
          <IconVideo size={15} color="rgb(var(--c-marca-texto))" />
          {gravadas.length === 1 ? "1 execução gravada" : `${gravadas.length} execuções gravadas`}
          <span className="ml-auto text-greenText">{gravadas.length > 1 ? "Comparar" : "Assistir"}</span>
        </button>
      )}
      {comparando && <ComparadorExecucao alunoId={alunoId} nome={nome} titulo={nomeLimpo(nome)} pontos={pontos} onClose={() => setComparando(false)} />}

      <button type="button" onClick={() => setAberto((a) => !a)} aria-expanded={aberto} className="mt-2.5 min-h-[40px] w-full flex items-center gap-1.5 text-[0.8125rem] font-extrabold text-greenText text-left">
        <IconInfo size={15} /> O que esse teste mostra
        <span className="ml-auto text-muted font-bold">{aberto ? "−" : "+"}</span>
      </button>
      {aberto && (
        <div className="text-[0.8125rem] leading-relaxed border-t border-line pt-2" data-testid="explicacao-teste">
          <p>{def.o}</p>
          {referencia && !referencia.referencia && !referencia.editais?.length && <div className="mt-1.5"><SemReferencia modo={modo} /></div>}
          <p className="text-muted mt-1.5">{dicaDeMelhora(def)} Seu melhor até agora: <b className="text-ink">{textoResultado(def, melhor)}</b>.{mudanca.texto ? ` ${mudanca.texto}.` : ""}</p>
          {extras.map((l) => (
            <p key={l.rotulo} className="mt-1.5"><span className="text-muted">{l.rotulo}:</span> <b>{l.texto}</b></p>
          ))}
          {ex ? <p className="mt-1.5 text-muted">Nota de execução do personal: <b className="text-ink">{ex}/5</b>{ultimo.p.comentario ? ` · ${ultimo.p.comentario}` : ""}</p> : ultimo.p.comentario ? <p className="mt-1.5 text-muted">Anotação do personal: {ultimo.p.comentario}</p> : null}
        </div>
      )}
    </Card>
  );
}

// Visão geral para quem não é da área: quantos melhoraram, em palavras simples.
function ResumoGeral({ lista, modo, comFaixas = false }) {
  const itens = lista.map((t) => ({ def: protocolo(t.nome), serie: serieDoTeste(protocolo(t.nome), t.pontos) })).filter((x) => x.serie.length);
  const comparaveis = itens.filter((x) => x.serie.length > 1).map((x) => mudancaDoTeste(x.def, x.serie));
  const melhoraram = comparaveis.filter((m) => m.melhorou === true).length;
  const ultimaData = itens.reduce((m, x) => (x.serie[x.serie.length - 1].data > m ? x.serie[x.serie.length - 1].data : m), "");
  return (
    <Card featured className="!p-4" data-testid="resumo-testes">
      <div className="text-[0.6875rem] font-extrabold tracking-[0.14em] uppercase" style={{ color: "rgb(var(--c-marca-texto))" }}>{modo === "aluno" ? "Seus testes" : "Testes do aluno"}</div>
      <div className="font-display text-[1.375rem] leading-tight mt-1" style={{ fontStretch: "70%", fontWeight: 800 }}>
        {comparaveis.length ? <>{melhoraram} de {comparaveis.length} {comparaveis.length === 1 ? "teste melhorou" : "testes melhoraram"}</> : <>{itens.length} {itens.length === 1 ? "teste medido" : "testes medidos"}</>}
      </div>
      <p className="text-[0.8125rem] text-ink leading-relaxed mt-1">
        {comparaveis.length ? "Comparado com o teste anterior de cada um. " : "Na próxima rodada você já vê a evolução. "}
        Cada teste compara {modo === "aluno" ? "você" : "o aluno"} com {modo === "aluno" ? "você mesmo" : "ele mesmo"}: seta verde é melhora, vermelha é queda (vale também para tempo, em que descer é melhorar).
        {ultimaData ? ` Último teste em ${dia(ultimaData, true)}.` : ""}
      </p>
      {comFaixas && (
        <p className="text-[0.75rem] text-ink leading-snug mt-1.5" data-testid="nota-referencias">
          Onde existe tabela oficial de referência (como o Cooper, a flexão e os testes de risco de queda do idoso), a faixa aparece no teste, com a fonte. Nos demais testes não existe tabela oficial: a comparação é só {modo === "aluno" ? "com você" : "com o próprio aluno"}.
        </p>
      )}
    </Card>
  );
}

// Tela completa dos testes de um aluno (aba Testes da Evolução do aluno e do personal).
export default function PainelTestes({ alunoId, modo = "aluno", versao = 0, aoRegistrar }) {
  const { data, loading, error, reload } = useTestesDoAluno(alunoId, versao);
  const lista = data?.testes || [];
  // O último resultado de cada teste vai para o servidor, que diz onde ele cai na tabela oficial (ou que não há tabela).
  const itens = useMemo(
    () => lista.map((t) => {
      const serie = serieDoTeste(protocolo(t.nome), t.pontos);
      return serie.length ? { nome: t.nome, valor: serie[serie.length - 1].v } : null;
    }).filter(Boolean),
    [lista]
  );
  const refs = useReferenciasTestes(alunoId, itens);
  const referenciaDe = (nome) => (refs.data && !refs.data.oculto ? refs.data.itens.find((i) => i.nome === nome) || null : null);
  const grupos = useMemo(() => {
    const ordem = [...GRUPOS.map((g) => g.id), "outros"];
    const por = new Map();
    for (const t of lista) {
      const g = protocolo(t.nome).grupo || "outros";
      if (!por.has(g)) por.set(g, []);
      por.get(g).push(t);
    }
    const dataUltima = (t) => t.pontos[t.pontos.length - 1]?.data || "";
    return ordem.filter((g) => por.has(g)).map((g) => ({ id: g, nome: g === "outros" ? "Outros testes" : GRUPOS.find((x) => x.id === g).nome, testes: por.get(g).sort((a, b) => dataUltima(b).localeCompare(dataUltima(a))) }));
  }, [lista]);

  if (loading && !data) return <ListaSkeleton />;
  if (error && !data) return <ErrorState message={error} onRetry={reload} />;
  if (!lista.length) {
    return (
      <div data-testid="testes-vazio">
        <EmptyState
          icon={IconTrend}
          title="Nenhum teste ainda"
          description={modo === "aluno" ? "Quando seu personal fizer testes com você (força, saltos, corrida, mobilidade...), os resultados e a sua evolução aparecem aqui, com gráficos." : "Registre testes no atendimento presencial e a evolução do aluno aparece aqui e na tela dele, com gráficos."}
          acao={aoRegistrar ? <PrimaryButton onClick={aoRegistrar}>Registrar testes</PrimaryButton> : null}
        />
      </div>
    );
  }
  return (
    <div className="space-y-4" data-testid="painel-testes">
      <ResumoGeral lista={lista} modo={modo} comFaixas={!!refs.data && !refs.data.oculto} />
      <ZonasDeCorrida alunoId={alunoId} modo={modo === "aluno" ? "aluno" : "treinador"} semVazio />
      {grupos.map((g) => (
        <section key={g.id} aria-label={g.nome}>
          <div className="f-secao mb-2"><h2>{g.nome}</h2></div>
          <div className="space-y-3">
            {g.testes.map((t) => (
              <CartaoResultado key={t.nome} nome={t.nome} pontos={t.pontos} alunoId={alunoId} modo={modo} referencia={referenciaDe(t.nome)} />
            ))}
          </div>
        </section>
      ))}
      {aoRegistrar && <OutlineButton onClick={aoRegistrar}>Registrar novos testes</OutlineButton>}
    </div>
  );
}

// Cartão do início do aluno: os testes mais recentes, com a mudança de cada um. Some se o aluno ainda não tem testes.
export function DestaqueTestes() {
  const navigate = useNavigate();
  const { data } = useTestesDoAluno(null);
  const itens = useMemo(() => {
    const lista = (data?.testes || []).map((t) => {
      const def = protocolo(t.nome);
      const serie = serieDoTeste(def, t.pontos);
      return { nome: t.nome, def, serie };
    }).filter((x) => x.serie.length);
    return lista.sort((a, b) => b.serie[b.serie.length - 1].data.localeCompare(a.serie[a.serie.length - 1].data)).slice(0, 3);
  }, [data]);
  if (!itens.length) return null;
  const ultima = itens[0].serie[itens[0].serie.length - 1].data;
  return (
    <section aria-label="Seus testes" data-testid="destaque-testes">
      <div className="f-secao mb-2.5">
        <h2>Seus testes</h2>
        <button type="button" onClick={() => navigate("/aluno/avaliacao?aba=testes")} className="inline-flex items-center gap-1 min-h-[44px] pl-3">Ver todos <IconArrowRight size={14} /></button>
      </div>
      <Card className="!p-0 overflow-hidden">
        {itens.map((x, i) => {
          const ultimo = x.serie[x.serie.length - 1];
          return (
            <button key={x.nome} type="button" onClick={() => navigate("/aluno/avaliacao?aba=testes")} className={`w-full flex items-center gap-3 px-3.5 py-3 text-left min-h-[60px] ${i ? "border-t border-line" : ""}`}>
              <span className="min-w-0 flex-1">
                <span className="block font-bold text-[0.875rem] leading-snug truncate">{nomeLimpo(x.nome)}</span>
                <span className="block text-[0.75rem] text-muted">{textoResultado(x.def, ultimo.v)}</span>
              </span>
              <GraficoTeste def={x.def} serie={x.serie} mini />
              <Variacao mudanca={mudancaDoTeste(x.def, x.serie)} />
            </button>
          );
        })}
        <div className="px-3.5 py-2 text-[0.6875rem] text-muted border-t border-line">Testes de {dia(ultima, true)} · seu personal compara você com você mesmo</div>
      </Card>
    </section>
  );
}
