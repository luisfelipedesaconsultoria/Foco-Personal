import React, { useState } from "react";
import { useProgressao } from "../hooks/useData";
import { Card, Chip, EmptyState, ErrorState, ListaSkeleton, Sheet } from "./ui";
import { GraficoLinha } from "./Grafico";
import { IconDumbbell, IconChevronRight, IconFlame } from "../icons";
import { formatarDataBR } from "../lib/avaliacoes";
import CompartilharImagem from "./CompartilharImagem";
import { identidadeDoAluno } from "../lib/cartaoImagem";
import { useAuth } from "../hooks/useAuth";
import { CORES } from "../lib/cores";

const TENDENCIA = {
  subindo: { texto: "Subindo", cor: "rgb(var(--cor-marca-texto))" },
  estavel: { texto: "Estável", cor: "rgb(var(--cor-texto-2))" },
  caindo: { texto: "Caindo", cor: "rgb(var(--cor-atencao-texto))" },
  novo: { texto: "Novo", cor: "rgb(var(--cor-texto-2))" },
};

const kg = (n) => `${String(Math.round(n * 10) / 10).replace(".", ",")} kg`;
const volumeCurto = (n) => (n >= 1000 ? `${String(Math.round(n / 100) / 10).replace(".", ",")} t` : `${Math.round(n)} kg`);
const diaSemana = (iso) => formatarDataBR(iso).slice(0, 5);

function Numero({ valor, rotulo }) {
  return (
    <div className="flex-1 min-w-0 rounded-cartao border border-linha bg-superficie p-3 text-left">
      <div className="font-num text-titulo leading-none truncate">{valor}</div>
      <div className="text-legenda text-texto-2 mt-1.5 leading-tight">{rotulo}</div>
    </div>
  );
}

// Barras do volume das últimas 12 semanas.
function BarrasSemanas({ semanas }) {
  const max = Math.max(1, ...semanas.map((s) => s.volumeKg));
  return (
    <div className="flex items-end gap-1.5 h-28" role="img" aria-label="Volume de treino das últimas 12 semanas">
      {semanas.map((s, i) => (
        <div key={s.inicio} className="flex-1 flex flex-col items-center justify-end h-full gap-1">
          <div className="w-full rounded-t-selo" style={{ height: `${Math.max(s.volumeKg ? 6 : 2, (s.volumeKg / max) * 100)}%`, background: i === semanas.length - 1 ? "rgb(var(--cor-marca))" : "rgb(var(--cor-marca) / 0.35)" }} title={`${diaSemana(s.inicio)}: ${s.dias} dia(s), ${kg(s.volumeKg)}`} />
        </div>
      ))}
    </div>
  );
}

// Progressão de treino: cargas por exercício, recordes e volume. Serve ao aluno (a dele) e ao
// treinador (do aluno indicado em `alunoId`). Sem nada novo para preencher: vem das séries marcadas.
export default function ProgressaoTreino({ alunoId }) {
  const { data, loading, error, reload } = useProgressao(alunoId);
  const [filtro, setFiltro] = useState("todos");
  const [aberto, setAberto] = useState(null);
  const { profile } = useAuth();

  if (loading) return <ListaSkeleton />;
  if (error && !data) return <ErrorState message={error} onRetry={reload} />;
  if (!data || !data.exercicios?.length) {
    return (
      <EmptyState
        icon={IconDumbbell}
        title="A progressão aparece com os treinos"
        description={alunoId ? "Quando o aluno marcar séries com carga e repetições, você acompanha a evolução de cada exercício aqui." : "Marque as séries com a carga e as repetições durante o treino. Em poucos treinos você vê sua carga subindo, exercício por exercício."}
      />
    );
  }

  const { totais, exercicios, recordesRecentes, semanas } = data;
  const delta = totais.volumeAnterior30Kg > 0 ? Math.round(((totais.volume30Kg - totais.volumeAnterior30Kg) / totais.volumeAnterior30Kg) * 100) : null;
  const lista = exercicios.filter((e) => filtro === "todos" || (filtro === "estavel" ? e.tendencia === "estavel" || e.tendencia === "novo" : e.tendencia === filtro));

  return (
    <div>
      <div className="flex gap-2.5">
        <Numero valor={totais.treinos} rotulo="dias de treino registrados" />
        <Numero valor={totais.melhorando} rotulo={totais.melhorando === 1 ? "exercício com carga subindo" : "exercícios com carga subindo"} />
        <Numero valor={volumeCurto(totais.volume30Kg)} rotulo={delta === null ? "volume em 30 dias" : `volume em 30 dias (${delta > 0 ? "+" : ""}${delta}%)`} />
      </div>

      {recordesRecentes?.length > 0 && (
        <Card className="mt-3 !p-3.5">
          <div className="flex items-center gap-2 font-bold text-corpo">
            <IconFlame size={16} color={CORES.alerta} /> Recordes nas últimas 2 semanas
          </div>
          <ul className="mt-2 space-y-1.5">
            {recordesRecentes.map((r) => (
              <li key={r.nome} className="flex justify-between gap-3 text-apoio">
                <span className="break-words">{r.nome}</span>
                <span className="font-bold flex-shrink-0 flex items-center gap-1">
                  {kg(r.carga)} × {r.reps}
                  {!alunoId && (
                    <CompartilharImagem
                      tipo="recorde"
                      nomeArquivo="recorde"
                      titulo="Novo recorde"
                      rotulo=""
                      className="w-11 h-11 -my-3 -mr-2 inline-flex items-center justify-center text-marca-texto"
                      dados={{ titulo: "Bati meu recorde", exercicio: r.nome, valor: String(Math.round(r.carga * 10) / 10).replace(".", ","), unidade: "kg", detalhe: `${r.reps} ${r.reps === 1 ? "repetição" : "repetições"}`, identidade: identidadeDoAluno(profile?.aluno) }}
                    />
                  )}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <div className="f-secao mt-5 mb-2"><h2>Volume por semana</h2></div>
      <Card className="!p-3.5">
        <BarrasSemanas semanas={semanas} />
        <div className="flex justify-between text-legenda text-texto-2 mt-1.5">
          <span>{diaSemana(semanas[0].inicio)}</span>
          <span>semana atual</span>
        </div>
      </Card>

      <div className="f-secao mt-5 mb-2"><h2>Exercícios ({exercicios.length})</h2></div>
      <div className="fileira mb-3">
        {[["todos", "Todos"], ["subindo", "Subindo"], ["estavel", "Estáveis"], ["caindo", "Caindo"]].map(([v, r]) => (
          <Chip key={v} ativo={filtro === v} onClick={() => setFiltro(v)}>
            {r}
          </Chip>
        ))}
      </div>
      <div className="space-y-2">
        {lista.map((e) => {
          const t = TENDENCIA[e.tendencia] || TENDENCIA.novo;
          return (
            <button key={e.nome} onClick={() => setAberto(e)} className="w-full text-left">
              <Card className="!p-3.5 flex items-center gap-3">
                <div className="min-w-0 flex-1">
                  <div className="font-bold text-corpo break-words">{e.nome}</div>
                  <div className="text-legenda text-texto-2 mt-0.5">
                    Recorde {kg(e.recorde.carga)} × {e.recorde.reps} · {e.vezes} {e.vezes === 1 ? "treino" : "treinos"}
                  </div>
                </div>
                <div className="text-right flex-shrink-0">
                  <div className="font-bold text-apoio" style={{ color: t.cor }}>
                    {e.variacaoPct === null ? t.texto : `${e.variacaoPct > 0 ? "+" : ""}${String(e.variacaoPct).replace(".", ",")}%`}
                  </div>
                  <div className="text-legenda text-texto-2">{e.variacaoPct === null ? "1 sessão" : t.texto}</div>
                </div>
                <IconChevronRight size={15} color="rgb(var(--cor-texto-2))" />
              </Card>
            </button>
          );
        })}
        {!lista.length && <div className="text-apoio text-texto-2 py-4 text-center">Nenhum exercício nesse filtro.</div>}
      </div>

      {aberto && (
        <Sheet title={aberto.nome} onClose={() => setAberto(null)}>
          <div className="rotulo-atleta text-texto-2 mb-1">Carga estimada para 1 repetição</div>
          <GraficoLinha serie="Carga estimada" unidade=" kg" melhorQuando="alto" pontos={aberto.sessoes.map((s) => ({ x: formatarDataBR(s.dia).slice(0, 5), y: s.e1rm || s.carga, t: Date.parse(s.dia) }))} descricao={`Carga estimada para 1 repetição em ${aberto.sessoes.length} treinos. Toque ou use as setas para ver cada treino.`} />
          <div className="text-legenda text-texto-2 mt-2 leading-relaxed">
            Primeiro registro: {kg(aberto.primeira.carga)} × {aberto.primeira.reps} em {formatarDataBR(aberto.primeira.dia)}. Recorde: {kg(aberto.recorde.carga)} × {aberto.recorde.reps} em {formatarDataBR(aberto.recorde.dia)}.
          </div>
          <div className="f-secao mt-4 mb-2"><h2>Últimos treinos</h2></div>
          <ul className="divide-y divide-linha">
            {aberto.sessoes
              .slice()
              .reverse()
              .map((s) => (
                <li key={s.dia} className="flex justify-between py-2.5 text-apoio">
                  <span className="text-texto-2">{formatarDataBR(s.dia).slice(0, 5)}</span>
                  <span className="font-bold">
                    {kg(s.carga)} × {s.reps}
                  </span>
                  <span className="text-texto-2 w-24 text-right">{s.e1rm ? `1RM ≈ ${kg(s.e1rm)}` : "—"}</span>
                </li>
              ))}
          </ul>
          <div className="text-legenda text-texto-2 mt-3 leading-relaxed">1RM é a carga máxima estimada para uma repetição, calculada a partir da melhor série de cada dia.</div>
        </Sheet>
      )}
    </div>
  );
}
