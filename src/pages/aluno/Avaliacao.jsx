import React, { useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { usePeriodos } from "../../hooks/useData";
import { Card, ProgressRing, SectionLabel, Spinner, EmptyState, ErrorState } from "../../components/ui";
import { IconTrend, IconReport } from "../../icons";

// Medida ainda não registrada aparece como "—", nunca "NaN" nem "kg" solto.
const med = (v, unit) => (v == null ? "—" : `${v}${unit}`);

const METRICS = [
  { key: "peso", label: "Peso", unit: "kg", lowerBetter: true },
  { key: "cintura", label: "Cintura", unit: "cm", lowerBetter: true },
  { key: "gordura", label: "% Gordura", unit: "%", lowerBetter: true },
  { key: "engajamento", label: "Engajamento", unit: "%", lowerBetter: false },
];

export default function Avaliacao() {
  const { aluno } = useOutletContext();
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
      <div className="px-[18px] pt-6 page-enter">
        <div className="font-display text-[1.3125rem] font-bold mb-4">Evolução</div>
        {error && <ErrorState message={error} onRetry={reload} />}
        {!error && (
          <EmptyState
            icon={IconTrend}
            title="Sua evolução aparece aqui"
            description="Depois da primeira avaliação, você acompanha peso, medidas e o índice de engajamento mês a mês. Seu treinador registra a primeira em breve. Enquanto isso, o check-in semanal já conta."
            acao={
              <button onClick={() => navigate("/aluno/checkin")} className="mt-3 min-h-[44px] px-5 rounded-full border-2 border-green text-[0.8125rem] font-bold text-greenText">
                Fazer o check-in
              </button>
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
  const pesoDelta = first?.peso != null && cur?.peso != null ? (cur.peso - first.peso).toFixed(1) : null;

  return (
    <div className="px-[18px] pt-6 pb-4 page-enter">
      <div className="font-display text-[1.3125rem] font-bold mb-4">Evolução</div>

      <Card className="flex items-center gap-4">
        <ProgressRing pct={cur.engajamento || 0} size={100}>
          <span className="font-num text-[1.625rem] text-greenText leading-none">{Math.round(cur.engajamento || 0)}</span>
          <span className="text-[0.75rem] text-muted font-semibold">ÍNDICE</span>
        </ProgressRing>
        <div>
          <div className="font-bold text-[0.875rem]">Evolução geral</div>
          <div className="text-[0.75rem] text-muted mt-1 leading-relaxed">
            {pesoDelta ? `${pesoDelta > 0 ? "+" : ""}${pesoDelta}kg desde o início. ` : ""}
            Última medição em {cur.label}.
          </div>
        </div>
      </Card>

      <SectionLabel>Comparar período</SectionLabel>
      <div className="flex gap-2 flex-wrap">
        {periodos.map((p, i) => (
          <button
            key={p.id}
            onClick={() => setIdx(i)}
            className={`text-[0.75rem] font-bold px-3.5 py-2 rounded-full border ${
              i === curIdx ? "bg-greenDim border-green text-greenText" : "bg-surface border-line text-muted"
            }`}
          >
            {p.label?.split(" ")[0]}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-2.5 mt-3">
        {METRICS.map((m) => {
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
            <Card key={m.key} className="!p-3.5">
              <div className="text-[0.75rem] font-bold uppercase tracking-wide text-muted">{m.label}</div>
              <div className="font-num text-[1.375rem] mt-1">
                {val ?? "—"}
                {m.unit}
              </div>
              {deltaEl}
            </Card>
          );
        })}
      </div>

      <SectionLabel>Histórico de medições</SectionLabel>
      <div className="space-y-2">
        {periodos
          .slice()
          .reverse()
          .map((p) => (
            <Card key={p.id} className="flex justify-between items-center !p-3.5">
              <div>
                <div className="font-bold text-[0.78125rem]">{p.label}</div>
                <div className="text-[0.75rem] text-muted mt-0.5">
                  {med(p.peso, "kg")} · {med(p.cintura, "cm")} · {med(p.gordura, "%")} gordura
                </div>
              </div>
            </Card>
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
              className="w-full text-left flex items-center gap-3 bg-surface border border-line rounded-2xl px-3.5 py-3"
            >
              <div className="w-9 h-9 rounded-[11px] bg-greenDim text-greenText flex items-center justify-center flex-shrink-0">
                <IconReport size={16} />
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
