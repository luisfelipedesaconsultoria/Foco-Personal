import React, { useState } from "react";
import { Chip } from "./ui";
import { GraficoLinha, numeroBr } from "./Grafico";

// Medidas do corpo ao longo dos registros (peso, cintura, gordura): um só gráfico, com a escolha da medida em cima.
// `periodos`: do mais antigo ao mais novo ({ createdAt, peso, cintura, gordura }). Séries com menos de dois registros não aparecem.
const MEDIDAS = [
  { chave: "peso", rotulo: "Peso", unidade: " kg" },
  { chave: "cintura", rotulo: "Cintura", unidade: " cm" },
  { chave: "gordura", rotulo: "Gordura", unidade: "%" },
];
const dataCurta = (iso) => new Date(iso).toLocaleDateString("pt-BR", { day: "numeric", month: "short" }).replace(".", "");

export default function GraficoMedidas({ periodos, metaKg = null }) {
  const [escolhida, setEscolhida] = useState("peso");
  const series = MEDIDAS.map((m) => ({
    ...m,
    pontos: (periodos || [])
      .filter((p) => p[m.chave] != null && Number.isFinite(Number(p[m.chave])) && Number.isFinite(Date.parse(p.createdAt)))
      .map((p) => ({ x: dataCurta(p.createdAt), y: Number(p[m.chave]), t: Date.parse(p.createdAt) })),
  })).filter((s) => s.pontos.length >= 2);
  if (!series.length) return <div className="text-[0.8125rem] text-muted" data-testid="medidas-vazio">Registre o peso e as medidas pelo menos duas vezes para ver a evolução.</div>;
  const atual = series.find((s) => s.chave === escolhida) || series[0];
  const primeiro = atual.pontos[0].y;
  const ultimo = atual.pontos[atual.pontos.length - 1].y;
  return (
    <div data-testid="grafico-medidas">
      <div className="flex gap-2 flex-wrap" role="group" aria-label="Medida do gráfico">
        {series.map((s) => (
          <Chip key={s.chave} ativo={s.chave === atual.chave} onClick={() => setEscolhida(s.chave)} className="!min-h-[44px]">{s.rotulo}</Chip>
        ))}
      </div>
      <div className="flex items-baseline gap-2 mt-3">
        <span className="numeral text-[2rem]">{numeroBr(ultimo)}<span className="text-[0.9375rem] text-muted font-bold ml-1">{atual.unidade.trim()}</span></span>
        <span className="text-[0.8125rem] font-bold text-muted">{ultimo === primeiro ? "igual ao primeiro registro" : `${ultimo > primeiro ? "+" : "−"}${numeroBr(Math.abs(ultimo - primeiro))}${atual.unidade} desde o primeiro`}</span>
      </div>
      <GraficoLinha pontos={atual.pontos} serie={atual.rotulo} unidade={atual.unidade} melhorQuando="baixo" meta={atual.chave === "peso" && metaKg != null ? { valor: Number(metaKg), rotulo: `Meta ${numeroBr(metaKg)} kg` } : null} />
    </div>
  );
}
