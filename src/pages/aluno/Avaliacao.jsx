import React, { useState } from "react";
import { Titulo, AbasCampo } from "../../components/Campo";
import { useNavigate, useOutletContext, useSearchParams } from "react-router-dom";
import { usePeriodos, useDesempenhoCorrida } from "../../hooks/useData";
import DesempenhoCorrida from "../../components/DesempenhoCorrida";
import CurvaPeso from "../../components/CurvaPeso";
import { Card, Chip, ProgressRing, SectionLabel, Spinner, EmptyState, ErrorState } from "../../components/ui";
import ProgressaoTreino from "../../components/ProgressaoTreino";
import HistoricoTreino from "../../components/HistoricoTreino";
import EvolucaoFotos from "../../components/EvolucaoFotos";
import AvaliacoesFisicas from "../../components/AvaliacoesFisicas";
import Conquistas from "../../components/Conquistas";
import RelatoriosAluno from "../../components/RelatorioViews";
import ProvaProgresso from "../../components/ProvaProgresso";
import PainelTestes from "../../components/treino/ResultadosTestes";
import { IconTrend, IconReport } from "../../icons";

// Medida ainda não registrada aparece como "—", nunca "NaN" nem "kg" solto.
const med = (v, unit) => (v == null ? "—" : `${v}${unit}`);

const METRICS = [
  { key: "peso", label: "Peso", unit: "kg", lowerBetter: true },
  { key: "cintura", label: "Cintura", unit: "cm", lowerBetter: true },
  { key: "gordura", label: "% Gordura", unit: "%", lowerBetter: true },
  { key: "engajamento", label: "Engajamento", unit: "%", lowerBetter: false },
];

// Evolução: Corpo (peso e medidas ao longo do tempo), Treinos (carga de cada exercício), Corrida (desempenho: só para quem corre),
// Avaliações (o aluno registra as dele e o personal comenta) e Conquistas (sequência, nível).
const ABAS_BASE = [
  ["progresso", "Progresso"],
  ["corpo", "Corpo"],
  ["treinos", "Treinos"],
  ["avaliacoes", "Avaliações"],
  ["testes", "Testes"],
  ["relatorios", "Relatórios"],
  ["conquistas", "Conquistas"],
];

export default function Avaliacao() {
  const { aluno } = useOutletContext();
  const { data: desempenho } = useDesempenhoCorrida();
  // A aba Corrida só existe para quem corre (corridas registradas ou plano de corrida): quem não corre não ganha uma aba vazia.
  const ABAS = desempenho?.tem ? [...ABAS_BASE.slice(0, 3), ["corrida", "Corrida"], ...ABAS_BASE.slice(3)] : ABAS_BASE;
  const [params, setParams] = useSearchParams();
  const aba = ABAS.some(([v]) => v === params.get("aba")) ? params.get("aba") : params.get("nova") ? "avaliacoes" : "progresso";
  const trocar = (v) => setParams(v === "progresso" ? {} : { aba: v }, { replace: true });

  return (
    <div className="px-[18px] pt-5 pb-4 page-enter">
      <Titulo>Evolução</Titulo>
      <AbasCampo abas={ABAS} valor={aba} onChange={trocar} rotulo="Evolução" />
      {aba === "progresso" && <ProvaProgresso alunoId={aluno.id} modo="aluno" onRegistrar={() => trocar("avaliacoes")} />}
      {aba === "corpo" && <EvolucaoCorpo aluno={aluno} irParaAvaliacoes={() => trocar("avaliacoes")} />}
      {aba === "treinos" && (
        <>
          <HistoricoTreino />
          <SectionLabel>Progressão de carga</SectionLabel>
          <ProgressaoTreino />
        </>
      )}
      {aba === "corrida" && <DesempenhoCorrida />}
      {aba === "avaliacoes" && <AvaliacoesFisicas modo="aluno" aluno={aluno} />}
      {aba === "testes" && <PainelTestes modo="aluno" />}
      {aba === "relatorios" && <RelatoriosAluno aluno={aluno} abaInicial={params.get("tipo") === "avaliacoes" ? "avaliacoes" : "semanal"} />}
      {aba === "conquistas" && <Conquistas />}
    </div>
  );
}

function EvolucaoCorpo({ aluno, irParaAvaliacoes }) {
  const navigate = useNavigate();
  const { data: periodos, loading, error, reload } = usePeriodos(aluno.id);
  const [idx, setIdx] = useState(null);

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Spinner size={22} color="rgb(var(--c-marca))" />
      </div>
    );
  }

  if (!periodos?.length) {
    return (
      <div>
        <EvolucaoFotos modo="aluno" aluno={aluno} />
        {error && <ErrorState message={error} onRetry={reload} />}
        {!error && (
          <EmptyState
            icon={IconTrend}
            title="Sua evolução aparece aqui"
            description="Registre sua primeira avaliação (peso, altura e cintura levam 2 minutos) e acompanhe a mudança do seu corpo mês a mês. Seu treinador também pode registrar."
            acao={
              <div className="flex flex-col items-center gap-1">
                <button onClick={irParaAvaliacoes} className="mt-3 min-h-[44px] px-5 rounded-[12px] bg-green text-onGreen text-[0.8125rem] font-extrabold">
                  Registrar minha avaliação
                </button>
                <button onClick={() => navigate("/aluno/checkin")} className="f-btn-sm f-btn-s btn-3d min-h-[44px] justify-center">
                  Fazer o check-in
                </button>
              </div>
            }
          />
        )}
      </div>
    );
  }

  const cur = periodos[idx ?? periodos.length - 1];
  const curIdx = idx ?? periodos.length - 1;
  const prev = periodos[curIdx - 1];
  const first = periodos[0];
  const comCurva = periodos.filter((p) => p.peso != null && p.createdAt && Number.isFinite(Date.parse(p.createdAt))).length >= 2;
  const pesoDelta = first?.peso != null && cur?.peso != null ? (cur.peso - first.peso).toFixed(1) : null;

  return (
    <div>
      {cur.peso != null && !comCurva ? (
        <div data-testid="peso-heroi">
          <div className="rotulo-atleta text-muted">Peso</div>
          <div className="flex items-end gap-3 mt-1.5 flex-wrap">
            <span className="numeral text-[4rem]">{cur.peso}<span className="text-[1.25rem] text-muted font-bold ml-1.5">kg</span></span>
            {pesoDelta ? (
              <span className={`inline-flex items-center gap-1.5 h-7 px-2.5 mb-2 rounded-[7px] text-[0.75rem] font-extrabold ${(aluno.metaPesoKg != null ? Math.abs(cur.peso - Number(aluno.metaPesoKg)) <= Math.abs(first.peso - Number(aluno.metaPesoKg)) : Number(pesoDelta) <= 0) ? "bg-greenDim text-greenText" : "bg-coral/15 text-coral"}`}>
                <span className="foco-ponto" aria-hidden="true" /> {Number(pesoDelta) > 0 ? "▲" : "▼"} {Math.abs(pesoDelta)} kg desde {first.label?.split(" ")[0]}
              </span>
            ) : null}
          </div>
          <div className="text-[0.75rem] text-muted mt-1">Última medição em {cur.label} · índice geral {Math.round(cur.engajamento || 0)}</div>
        </div>
      ) : !comCurva ? (
        <div>
          <div className="rotulo-atleta text-muted">Evolução geral</div>
          <div className="numeral text-[3rem] mt-1.5">{Math.round(cur.engajamento || 0)}<span className="text-[0.9375rem] text-muted font-bold ml-1.5">índice</span></div>
          <div className="text-[0.75rem] text-muted mt-1">Última medição em {cur.label}.</div>
        </div>
      ) : null}

      <CurvaPeso periodos={periodos} metaKg={aluno.metaPesoKg} />

      <div className="grid grid-cols-2 gap-2.5 mt-5">
        {METRICS.filter((m) => m.key !== "engajamento" && !(m.key === "peso" && comCurva)).map((m) => {
          const val = cur[m.key];
          let deltaEl = <div className="text-[0.75rem] font-bold mt-1 text-muted">Primeiro registro</div>;
          if (prev && val != null && prev[m.key] != null) {
            const diff = val - prev[m.key];
            const better = m.lowerBetter ? diff < 0 : diff > 0;
            const cls = Math.abs(diff) < 0.05 ? "text-muted" : better ? "text-greenText" : "text-coral";
            const arrow = diff > 0 ? "▲" : diff < 0 ? "▼" : "=";
            deltaEl = (
              <div className={`text-[0.75rem] font-bold mt-1 ${cls}`}>
                {arrow} {Math.abs(diff).toFixed(1)}
                {m.unit}
              </div>
            );
          }
          return (
            <div key={m.key} className="f-tile">
              <div className="l">{m.label}</div>
              <div className="numeral text-[2.125rem]">
                {val ?? "—"}
                <small className="text-[0.8125rem] text-muted font-bold ml-1">{m.unit}</small>
              </div>
              {deltaEl}
            </div>
          );
        })}
      </div>

      <div className="mt-6">
        <EvolucaoFotos modo="aluno" aluno={aluno} />
      </div>

      <SectionLabel>Comparar período</SectionLabel>
      <div className="flex gap-2 flex-wrap">
        {periodos.map((p, i) => (
          <button
            key={p.id}
            onClick={() => setIdx(i)}
            className={`text-[0.75rem] font-bold px-3.5 py-2 rounded-[10px] border ${
              i === curIdx ? "bg-greenDim border-green text-greenText" : "bg-surface border-line text-muted"
            }`}
          >
            {p.label?.split(" ")[0]}
          </button>
        ))}
      </div>

      <SectionLabel>Histórico de medições</SectionLabel>
      <div className="linhas">
        {periodos
          .slice()
          .reverse()
          .map((p) => (
            <div key={p.id} className="flex justify-between items-center py-3">
              <div>
                <div className="font-bold text-[0.78125rem]">{p.label}</div>
                <div className="text-[0.75rem] text-muted mt-0.5">
                  {med(p.peso, "kg")} · {med(p.cintura, "cm")} · {med(p.gordura, "%")} gordura
                </div>
              </div>
            </div>
          ))}
      </div>

      <SectionLabel>Relatórios</SectionLabel>
      <div className="space-y-2 mb-2">
        {periodos
          .slice()
          .reverse()
          .map((p) => (
            <button
              key={p.id}
              onClick={() => navigate(`/aluno/avaliacao/relatorio/${p.id}`)}
              className="w-full text-left flex items-center gap-3 bg-surface rounded-[14px] px-3.5 py-3"
            >
              <div className="w-9 h-9 rounded-[10px] bg-greenDim text-greenText flex items-center justify-center flex-shrink-0">
                <IconReport size={16} duo />
              </div>
              <div className="flex-1">
                <div className="font-bold text-[0.78125rem]">Relatório — {p.label}</div>
                <div className="text-[0.75rem] text-muted">Toque para abrir</div>
              </div>
            </button>
          ))}
      </div>
    </div>
  );
}
