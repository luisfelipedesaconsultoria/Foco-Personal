import React from "react";

// Linha de evolução simples (sem biblioteca). `valores` em ordem do mais antigo
// para o mais novo; ignora vazios. Cor verde quando melhora no sentido pedido.
export default function Sparkline({ valores, rotulo, unidade = "", melhorQuando = "baixo", largura = 120, altura = 36 }) {
  const v = (valores || []).map(Number).filter((n) => Number.isFinite(n));
  if (v.length < 2) {
    return (
      <div className="text-[0.75rem] text-muted">
        {rotulo}: {v.length ? `${v[0]}${unidade}` : "sem registros"}
      </div>
    );
  }
  const min = Math.min(...v);
  const max = Math.max(...v);
  const faixa = max - min || 1;
  const passo = largura / (v.length - 1);
  const pontos = v.map((n, i) => `${(i * passo).toFixed(1)},${(altura - 4 - ((n - min) / faixa) * (altura - 8)).toFixed(1)}`).join(" ");
  const delta = v[v.length - 1] - v[0];
  const melhorou = melhorQuando === "baixo" ? delta < 0 : delta > 0;
  const cor = delta === 0 ? "rgb(var(--c-muted))" : melhorou ? "rgb(var(--c-marca))" : "rgb(var(--c-coral))";
  const corTexto = delta === 0 ? "rgb(var(--c-muted))" : melhorou ? "rgb(var(--c-marca-texto))" : "rgb(var(--c-coral))"; // texto precisa de mais contraste que o traço
  const [ux, uy] = pontos.split(" ").pop().split(",");

  return (
    <div className="flex items-center gap-3">
      <svg width={largura} height={altura} viewBox={`0 0 ${largura} ${altura}`} role="img" aria-label={`${rotulo}: de ${v[0]}${unidade} para ${v[v.length - 1]}${unidade}`}>
        <polyline points={pontos} fill="none" stroke={cor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx={ux} cy={uy} r="3" fill={cor} />
      </svg>
      <div>
        <div className="text-[0.75rem] text-muted">{rotulo}</div>
        <div className="font-bold text-[0.8125rem]">
          {v[v.length - 1]}
          {unidade}{" "}
          <span style={{ color: corTexto }} className="text-[0.75rem]">
            {delta > 0 ? "+" : ""}
            {Math.round(delta * 10) / 10}
            {unidade}
          </span>
        </div>
      </div>
    </div>
  );
}
