import React from "react";

const DIA_MS = 86400000;
const dataCurta = (t) => new Date(t).toLocaleDateString("pt-BR", { day: "numeric", month: "short" }).replace(".", "");

// Projeção linear: reta pelos últimos pontos (mínimos quadrados) até a meta. Devolve os dias que faltam ou null quando a
// tendência não leva à meta (parado, ou indo para o outro lado) ou quando passaria de dois anos.
export function diasAteAMeta(pontos, meta) {
  const p = pontos.slice(-6);
  if (p.length < 2 || !Number.isFinite(meta)) return null;
  const t0 = p[0].t;
  const xs = p.map((q) => (q.t - t0) / DIA_MS);
  const mx = xs.reduce((a, b) => a + b, 0) / xs.length;
  const my = p.reduce((a, q) => a + q.peso, 0) / p.length;
  const den = xs.reduce((a, x) => a + (x - mx) ** 2, 0);
  if (!den) return null;
  const inclinacao = xs.reduce((a, x, i) => a + (x - mx) * (p[i].peso - my), 0) / den; // kg por dia
  const atual = p[p.length - 1].peso;
  const falta = meta - atual;
  if (Math.abs(falta) < 0.05) return 0;
  if (Math.abs(inclinacao) < 0.002 || Math.sign(inclinacao) !== Math.sign(falta)) return null;
  const dias = falta / inclinacao;
  return dias > 730 ? null : Math.ceil(dias);
}

// Peso ao longo do tempo, com a meta e a projeção até ela. Sem meta combinada com o personal, só a curva.
export default function CurvaPeso({ periodos, metaKg }) {
  const pontos = (periodos || [])
    .filter((p) => p.peso != null && p.createdAt && Number.isFinite(Date.parse(p.createdAt)))
    .map((p) => ({ t: Date.parse(p.createdAt), peso: Number(p.peso) }))
    .sort((a, b) => a.t - b.t);
  if (pontos.length < 2) return null;
  const meta = metaKg != null ? Number(metaKg) : null;
  const atual = pontos[pontos.length - 1];
  const inicio = pontos[0];
  const dias = meta != null ? diasAteAMeta(pontos, meta) : null;
  const tFim = dias != null && dias > 0 ? atual.t + dias * DIA_MS : atual.t;
  const W = 300;
  const H = 120;
  const pesos = [...pontos.map((p) => p.peso), ...(meta != null ? [meta] : [])];
  const mn = Math.min(...pesos);
  const mx = Math.max(...pesos);
  const folga = (mx - mn || 1) * 0.12;
  const t0 = inicio.t;
  const span = Math.max(tFim - t0, DIA_MS);
  const X = (t) => 6 + ((t - t0) / span) * (W - 12);
  const Y = (v) => H - 6 - ((v - (mn - folga)) / (mx - mn + 2 * folga)) * (H - 12);
  const real = pontos.map((p, i) => `${i ? "L" : "M"}${X(p.t).toFixed(1)} ${Y(p.peso).toFixed(1)}`).join(" ");
  const delta = Math.round((atual.peso - inicio.peso) * 10) / 10;
  // Com meta combinada, a cor diz se o aluno está mais perto dela (quem quer ganhar peso não fica "vermelho" por engordar); sem meta, perder é verde.
  const maisPerto = meta != null ? Math.abs(atual.peso - meta) <= Math.abs(inicio.peso - meta) : delta <= 0;
  const texto = (n) => String(n).replace(".", ",");
  let previsao = null;
  if (meta != null) {
    if (dias === 0) previsao = "Meta batida";
    else if (dias != null && tFim < Date.now()) previsao = `Meta de ${texto(meta)} kg · registre seu peso de novo para atualizar a previsão`;
    else if (dias != null) previsao = `Meta de ${texto(meta)} kg · previsão ${dataCurta(tFim)}`;
    else previsao = `Meta de ${texto(meta)} kg · sem previsão no ritmo atual`;
  }
  return (
    <div data-testid="curva-peso">
      <div className="rotulo-atleta text-muted">Peso</div>
      <div className="flex items-end gap-3 mt-1.5 flex-wrap">
        <span className="numeral text-[4rem]">{texto(atual.peso)}<span className="text-[1.25rem] text-muted font-bold ml-1.5">kg</span></span>
        <span className={`inline-flex items-center gap-1.5 h-7 px-2.5 mb-2 rounded-[7px] text-[0.75rem] font-extrabold whitespace-nowrap ${maisPerto ? "bg-greenDim text-greenText" : "bg-coral/15 text-coral"}`}>
          <span className="foco-ponto" aria-hidden="true" /> {delta > 0 ? "▲" : "▼"} {texto(Math.abs(delta))} kg desde o início
        </span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full mt-3 overflow-visible" role="img" aria-label={`Peso de ${texto(inicio.peso)} kg para ${texto(atual.peso)} kg${previsao ? `. ${previsao}` : ""}`}>
        {meta != null && <line x1="6" x2={W - 6} y1={Y(meta)} y2={Y(meta)} stroke="rgb(var(--c-sucesso-texto))" strokeDasharray="3 5" opacity="0.8" />}
        <path d={real} fill="none" stroke="rgb(var(--c-marca))" strokeWidth="2.5" strokeLinecap="square" strokeLinejoin="miter" />
        {dias != null && dias > 0 && <path d={`M${X(atual.t).toFixed(1)} ${Y(atual.peso).toFixed(1)} L${X(tFim).toFixed(1)} ${Y(meta).toFixed(1)}`} fill="none" stroke="rgb(var(--c-marca))" strokeWidth="2" strokeDasharray="4 5" strokeLinecap="round" opacity="0.85" />}
        <rect x={X(atual.t) - 4.5} y={Y(atual.peso) - 4.5} width="9" height="9" fill="rgb(var(--c-marca))" />
        <rect x={X(inicio.t) - 3.5} y={Y(inicio.peso) - 3.5} width="7" height="7" fill="rgb(var(--c-bg))" stroke="rgb(var(--c-marca))" strokeWidth="2" />
      </svg>
      <div className="flex justify-between text-[0.75rem] text-muted mt-1.5">
        <span>{dataCurta(inicio.t)}</span>
        <span>{dataCurta(atual.t)}</span>
      </div>
      {previsao && <div data-testid="previsao-peso" className="text-[0.8125rem] font-extrabold mt-2" style={{ color: "rgb(var(--c-sucesso-texto))" }}>{previsao}</div>}
      {meta == null && <div className="text-[0.75rem] text-muted mt-2">Combine uma meta de peso com seu personal para ver a projeção até ela.</div>}
    </div>
  );
}
