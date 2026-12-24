import React, { useMemo } from "react";
import { Card } from "./ui";
import { resumoRetencao } from "../lib/retencao";

// Retenção deixou de ser tela (D3): vira este cartão no topo da Atenção. A fila de quem chamar é a própria lista da Atenção.
// Quantos alunos com treino treinaram nos últimos 6 dias e como se dividem (em dia, esfriando, em risco, ainda não começou).
export default function CartaoRetencao({ alunos }) {
  const r = useMemo(() => resumoRetencao(alunos || []), [alunos]);
  const total = r.faixas.reduce((a, f) => a + f.qtd, 0);
  if (total === 0) return null;
  const rotuloBarra = r.faixas.filter((f) => f.qtd > 0).map((f) => `${f.rotulo} ${f.qtd}`).join(", ");
  return (
    <Card className="!p-3.5 mt-4" data-testid="retencao">
      <div className="flex items-end gap-3">
        <span className="numeral text-numero-grande leading-none" data-testid="retencao-pct">{r.pct}%</span>
        <span className="text-apoio text-texto-2 pb-0.5 leading-snug">dos alunos com treino treinaram<br />nos últimos 6 dias</span>
      </div>
      <div className="flex h-2.5 mt-3 rounded-selo overflow-hidden gap-[2px]" role="img" aria-label={`Alunos por situação: ${rotuloBarra}`}>
        {r.faixas.map((f) => (f.qtd > 0 ? <div key={f.chave} style={{ width: `${(f.qtd / total) * 100}%`, background: f.cor }} /> : null))}
      </div>
      <ul className="flex flex-wrap gap-x-4 gap-y-1 mt-2.5 text-legenda text-texto-2">
        {r.faixas.filter((f) => f.qtd > 0).map((f) => (
          <li key={f.chave} className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-segmento flex-shrink-0" style={{ background: f.cor }} aria-hidden="true" />
            <b className="text-texto">{f.qtd}</b> {f.rotulo.toLowerCase()}
          </li>
        ))}
      </ul>
    </Card>
  );
}
