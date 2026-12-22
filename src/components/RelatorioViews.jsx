import React, { useMemo, useState } from "react";
import { useAuth } from "../hooks/useAuth";
import { useAvaliacoes, useProgressao, useResumoDe, useTreinoSessoes } from "../hooks/useData";
import { Card, ErrorState, ListaSkeleton, Recolhe } from "./ui";
import CompartilharImagem from "./CompartilharImagem";
import { identidadeDoAluno } from "../lib/cartaoImagem";
import { cartaoAvaliacao, cartaoAvaliacoesResumo, cartaoSemanal, horasMin, quilos, relatorioAvaliacoes, relatorioSemanal } from "../lib/relatorios";
import { formatarDataBR } from "../lib/avaliacoes";
import PainelTestes from "./treino/ResultadosTestes";

const num = (n) => String(n).replace(".", ",");
const diaLongo = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "short" }).replace(".", "");

// Os sete dias da semana: cheio = treinou, contorno = hoje. Toque num dia para ler o que ele mostra.
function DiasDaSemana({ dias }) {
  const [escolhido, setEscolhido] = useState(null);
  const sel = dias.find((d) => d.dia === escolhido) || dias.find((d) => d.hoje) || dias[dias.length - 1];
  const leitura = (d) => (d.treinou ? "treino feito" : d.hoje ? "hoje, ainda sem treino" : "sem treino registrado");
  return (
    <div data-testid="dias-da-semana">
      <div className="flex items-center justify-between" role="group" aria-label={`Dias da semana: ${dias.filter((d) => d.treinou).length} com treino`}>
        {dias.map((d) => (
          <button
            key={d.dia}
            type="button"
            aria-pressed={d.dia === sel.dia}
            aria-label={`${diaLongo(d.dia)}: ${leitura(d)}`}
            onClick={() => setEscolhido(d.dia)}
            className={`w-11 h-11 rounded-[12px] flex items-center justify-center text-[0.75rem] font-extrabold border-2 ${d.treinou ? "bg-green border-green text-onGreen" : d.hoje ? "border-green text-greenText" : "border-line text-muted"} ${d.dia === sel.dia ? "ring-2 ring-ink/40" : ""}`}
          >
            {d.rotulo}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-3 mt-2 text-[0.75rem] text-muted" aria-hidden="true">
        <span className="inline-flex items-center gap-1.5"><i className="w-2.5 h-2.5 rounded-[3px] bg-green" />Treinou</span>
        <span className="inline-flex items-center gap-1.5"><i className="w-2.5 h-2.5 rounded-[3px] border-2 border-green" />Hoje</span>
      </div>
      <div className="mt-1.5 text-[0.8125rem] font-bold" data-testid="dia-leitura">{diaLongo(sel.dia)}: <span className="font-normal text-muted">{leitura(sel)}</span></div>
    </div>
  );
}
const COMPARTILHAR = "mt-3 inline-flex items-center gap-1.5 min-h-[44px] text-[0.8125rem] font-bold text-greenText";

// Carrega o que os relatórios usam: resumo da semana, sessões, progressão de carga e avaliações físicas.
export function useDadosRelatorio(alunoId) {
  const resumo = useResumoDe(alunoId);
  const sessoes = useTreinoSessoes(alunoId);
  const progressao = useProgressao(alunoId);
  const avaliacoes = useAvaliacoes(alunoId);
  const carregando = resumo.loading || sessoes.loading || progressao.loading || avaliacoes.loading;
  const erro = resumo.error || sessoes.error || progressao.error || avaliacoes.error;
  return { resumo: resumo.data, sessoes: sessoes.data, progressao: progressao.data, avaliacoes: avaliacoes.data, carregando, erro };
}

// Número em destaque com a legenda por baixo.
function Numero({ valor, legenda, apoio }) {
  return (
    <Card className="!p-3.5">
      <div className="font-num text-[1.5rem] leading-none">{valor}</div>
      <div className="text-[0.75rem] text-muted mt-1.5 leading-snug">{legenda}</div>
      {apoio && <div className="text-[0.6875rem] font-bold text-greenText mt-1">{apoio}</div>}
    </Card>
  );
}

// Bloco de relatório: recolhível na tela; aberto e sem moldura recolhível no papel (`plano`).
function Bloco({ titulo, resumo, plano, defaultAberto = false, children, ...rest }) {
  if (plano) {
    return (
      <div className="mt-5" {...rest}>
        <div className="text-[0.75rem] font-bold uppercase tracking-wider text-muted mb-2">{titulo}</div>
        {children}
      </div>
    );
  }
  return (
    <Recolhe titulo={titulo} resumo={resumo} defaultAberto={defaultAberto} {...rest}>
      {children}
    </Recolhe>
  );
}

// ---------------------------------------------------------------------------------------------------------------
export function RelatorioSemanalView({ rel, aluno, plano = false, compartilhar = false }) {
  const { profile } = useAuth();
  const volumeApoio = rel.volumePct === null || !rel.volumeKg ? null : rel.volumePct === 0 ? "igual à semana passada" : `${rel.volumePct > 0 ? "+" : "−"}${Math.abs(rel.volumePct)}% vs. semana passada`;
  return (
    <div data-testid="relatorio-semanal">
      <div className="text-[0.8125rem] text-muted mb-3">Semana de {rel.rotulo}</div>

      <div className="grid grid-cols-2 gap-2.5">
        <Numero valor={`${rel.diasTreinados}/${rel.meta}`} legenda="dias de treino na meta" apoio={rel.metaBatida ? "meta batida" : null} />
        <Numero valor={rel.volumeKg ? quilos(rel.volumeKg) : "—"} legenda="volume levantado" apoio={volumeApoio} />
        <Numero valor={rel.minutos ? horasMin(rel.minutos) : "—"} legenda={`em ${rel.sessoes.length} ${rel.sessoes.length === 1 ? "treino" : "treinos"}`} />
        <Numero valor={rel.series || "—"} legenda="séries feitas" apoio={rel.esforcoMedio ? `esforço ${num(rel.esforcoMedio)}/10` : null} />
      </div>

      <Card className="mt-3 !p-3.5">
        <DiasDaSemana dias={rel.dias} />
        <ul className="mt-3 space-y-1 text-[0.8125rem] leading-relaxed" data-testid="relatorio-leitura">
          {rel.leitura.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
        {rel.sequencia > 0 && <div className="text-[0.75rem] text-muted mt-2">{rel.sequencia} {rel.sequencia === 1 ? "semana seguida" : "semanas seguidas"} treinando.</div>}
        {compartilhar && !rel.vazio && (
          <CompartilharImagem tipo="relatorio" nomeArquivo="relatorio-semanal" titulo="Meu relatório da semana" rotulo="Compartilhar minha semana" className={COMPARTILHAR} dados={{ ...cartaoSemanal(rel), identidade: identidadeDoAluno(aluno || profile?.aluno) }} />
        )}
      </Card>

      {rel.sessoes.length > 0 && (
        <Bloco titulo="Treinos da semana" resumo={`${rel.sessoes.length} ${rel.sessoes.length === 1 ? "treino registrado" : "treinos registrados"}`} plano={plano} data-testid="relatorio-treinos">
          <div className="space-y-2.5">
            {rel.sessoes.map((s, i) => (
              <div key={`${s.dia}-${i}`} className="text-[0.8125rem]">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="font-bold">{s.titulo}{s.presencial ? " · com o personal" : ""}</span>
                  <span className="text-muted text-[0.75rem] flex-shrink-0">{formatarDataBR(s.dia)}</span>
                </div>
                <div className="text-muted text-[0.75rem]">
                  {s.series}{s.previstas ? ` de ${s.previstas}` : ""} séries · {s.volumeKg ? quilos(s.volumeKg) : "sem carga"}{s.minutos ? ` · ${s.minutos} min` : ""}{s.esforco ? ` · esforço ${s.esforco}/10` : ""}{!s.concluida ? " · parcial" : ""}
                </div>
              </div>
            ))}
          </div>
        </Bloco>
      )}

      {(rel.cargas.length > 0 || rel.recordes.length > 0) && (
        <Bloco titulo="Cargas e recordes" resumo={`${rel.cargas.length} ${rel.cargas.length === 1 ? "carga subiu" : "cargas subiram"}${rel.recordes.length ? ` · ${rel.recordes.length} ${rel.recordes.length === 1 ? "recorde" : "recordes"}` : ""}`} plano={plano} data-testid="relatorio-cargas">
          <div className="space-y-2">
            {rel.recordes.map((r) => (
              <div key={`r-${r.nome}`} className="flex items-center justify-between gap-3 text-[0.8125rem]">
                <span className="font-bold">{r.nome}</span>
                <span className="text-greenText font-extrabold flex-shrink-0">recorde: {num(r.carga)} kg × {r.reps}</span>
              </div>
            ))}
            {rel.cargas.map((c) => (
              <div key={c.nome} className="flex items-center justify-between gap-3 text-[0.8125rem]">
                <span>{c.nome}</span>
                <span className="text-muted flex-shrink-0">
                  {num(c.de)} → <b className="text-ink">{num(c.para)} kg</b> <span className="text-greenText font-bold">+{num(c.delta)}</span>
                </span>
              </div>
            ))}
          </div>
        </Bloco>
      )}

      {rel.cardio.sessoes > 0 && (
        <Bloco titulo="Cardio" resumo={`${rel.cardio.sessoes} ${rel.cardio.sessoes === 1 ? "sessão" : "sessões"} · ${rel.cardio.kcal} kcal`} plano={plano} data-testid="relatorio-cardio">
          <div className="text-[0.8125rem] leading-relaxed">
            {rel.cardio.sessoes} {rel.cardio.sessoes === 1 ? "sessão" : "sessões"} nos últimos 7 dias, {rel.cardio.minutos} min no total e {rel.cardio.kcal} kcal gastas.
          </div>
        </Bloco>
      )}

      {rel.comentarios.length > 0 && (
        <Bloco titulo="O que o aluno comentou" resumo={`${rel.comentarios.length} ${rel.comentarios.length === 1 ? "comentário" : "comentários"} ao fechar o treino`} plano={plano}>
          <div className="space-y-2">
            {rel.comentarios.map((c, i) => (
              <div key={i} className="text-[0.8125rem] leading-relaxed">
                <span className="text-muted text-[0.75rem]">{c.titulo}: </span>
                {c.texto}
              </div>
            ))}
          </div>
        </Bloco>
      )}

      {rel.vazio && <Card className="mt-3 !p-3.5 text-[0.8125rem] text-muted leading-relaxed">Nenhum treino registrado nesta semana ainda. Quando houver, o relatório se monta sozinho aqui.</Card>}
    </div>
  );
}

// ---------------------------------------------------------------------------------------------------------------
function LinhaMedida({ l }) {
  const cor = l.bom === true ? "text-greenText" : l.bom === false ? "text-coral" : "text-muted";
  return (
    <div className="flex items-center justify-between gap-3 py-1.5 text-[0.8125rem] border-t border-line first:border-t-0">
      <span className="text-muted">{l.rotulo}</span>
      <span className="flex items-baseline gap-2.5 flex-shrink-0">
        {l.delta !== null && l.delta !== 0 && (
          <span className={`text-[0.75rem] font-bold ${cor}`}>
            {l.delta > 0 ? "▲" : "▼"} {num(Math.abs(l.delta))}
          </span>
        )}
        <b className="font-extrabold">{l.texto}</b>
      </span>
    </div>
  );
}

export function RelatorioAvaliacoesView({ rel, aluno, plano = false, compartilhar = false }) {
  const { profile } = useAuth();
  const identidade = identidadeDoAluno(aluno || profile?.aluno);
  if (rel.vazio) return <Card className="!p-3.5 text-[0.8125rem] text-muted leading-relaxed" data-testid="relatorio-avaliacoes">Nenhuma avaliação física registrada ainda. Depois da primeira, este relatório mostra as medidas e o que mudou.</Card>;
  return (
    <div data-testid="relatorio-avaliacoes">
      <Card className="!p-3.5">
        <ul className="space-y-1 text-[0.8125rem] leading-relaxed" data-testid="relatorio-leitura">
          {rel.leitura.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
        {compartilhar && (
          <CompartilharImagem tipo="relatorio" sensivel nomeArquivo="relatorio-avaliacoes" titulo="Meu relatório de avaliações" rotulo="Compartilhar o resumo" className={COMPARTILHAR} dados={{ ...cartaoAvaliacoesResumo(rel), identidade }} />
        )}
      </Card>
      {rel.blocos.map((b, i) => (
        <Bloco key={b.id} titulo={b.nome} resumo={b.anteriorTexto ? `${b.dataTexto} · comparada à de ${b.anteriorTexto}` : `${b.dataTexto} · primeira deste modelo`} plano={plano} defaultAberto={i === 0} data-testid={`relatorio-av-${b.tipo}`}>
          {b.linhas.length > 0 && (
            <div>
              {b.linhas.map((l) => (
                <LinhaMedida key={l.chave} l={l} />
              ))}
            </div>
          )}
          {b.resultado.length > 0 && (
            <div className="mt-2.5">
              <div className="text-[0.6875rem] font-bold uppercase tracking-wider text-muted mb-1">Resultados calculados</div>
              {b.resultado.map((r) => (
                <div key={r.rotulo} className="flex items-center justify-between gap-3 py-1 text-[0.8125rem]">
                  <span className="text-muted">{r.rotulo}{r.nota ? ` · ${r.nota}` : ""}</span>
                  <b className="font-extrabold flex-shrink-0">{r.valor}</b>
                </div>
              ))}
            </div>
          )}
          {b.escalas.length > 0 && (
            <div className="mt-2.5">
              {b.escalas.map((e) => (
                <div key={e.rotulo} className="flex items-center justify-between gap-3 py-1 text-[0.8125rem]">
                  <span className="text-muted">{e.rotulo}</span>
                  <b className="font-extrabold">{e.texto}</b>
                </div>
              ))}
            </div>
          )}
          {b.fotos.length > 0 && (
            <div className="mt-3 flex gap-2 flex-wrap" aria-label="Fotos da avaliação">
              {b.fotos.slice(0, 4).map((f) => (
                <img key={f.campo} src={f.url} alt={f.rotulo} className="w-[72px] h-[96px] object-cover rounded-[10px] bg-surface2" loading="lazy" />
              ))}
            </div>
          )}
          {b.observacoes && <div className="text-[0.8125rem] leading-relaxed mt-3"><span className="text-muted text-[0.75rem]">Anotação: </span>{b.observacoes}</div>}
          {b.comentario && (
            <div className="mt-3 border-l-4 border-green pl-3 text-[0.8125rem] leading-relaxed" data-testid="relatorio-comentario">
              <span className="text-muted text-[0.75rem] block">Comentário do personal</span>
              {b.comentario}
            </div>
          )}
          {compartilhar && b.linhas.length > 0 && (
            <CompartilharImagem tipo="avaliacao" sensivel nomeArquivo="avaliacao" titulo={b.nome} rotulo="Compartilhar esta avaliação" className={COMPARTILHAR} dados={{ ...cartaoAvaliacao(rel, b), identidade }} />
          )}
        </Bloco>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// Relatórios do aluno (aba "Relatórios" da Evolução): semanal e de avaliações, sempre em cima dos dados de verdade.
export default function RelatoriosAluno({ aluno, alunoId, abaInicial = "semanal" }) {
  const [aba, setAba] = useState(abaInicial);
  const dados = useDadosRelatorio(alunoId);
  const semanal = useMemo(() => (dados.resumo || dados.sessoes ? relatorioSemanal({ aluno, resumo: dados.resumo, sessoes: dados.sessoes, progressao: dados.progressao }) : null), [aluno, dados.resumo, dados.sessoes, dados.progressao]);
  const avaliacoes = useMemo(() => relatorioAvaliacoes({ avaliacoes: dados.avaliacoes }), [dados.avaliacoes]);

  if (dados.carregando) return <ListaSkeleton linhas={3} />;
  if (dados.erro) return <ErrorState message={dados.erro} />;
  return (
    <div data-testid="relatorios-aluno">
      <div className="flex gap-2 mb-3" role="tablist" aria-label="Tipo de relatório">
        {[["semanal", "Semanal"], ["avaliacoes", "Avaliações"], ["testes", "Testes"]].map(([id, nome]) => (
          <button key={id} role="tab" aria-selected={aba === id} onClick={() => setAba(id)} className={`flex-1 min-h-[44px] rounded-[12px] text-[0.8125rem] font-bold ${aba === id ? "bg-ink text-bg" : "bg-surface text-muted"}`}>
            {nome}
          </button>
        ))}
      </div>
      {aba === "semanal" && semanal && <RelatorioSemanalView rel={semanal} aluno={aluno} compartilhar />}
      {aba === "avaliacoes" && <RelatorioAvaliacoesView rel={avaliacoes} aluno={aluno} compartilhar />}
      {aba === "testes" && <PainelTestes alunoId={alunoId} modo={alunoId ? "treinador" : "aluno"} />}
    </div>
  );
}
