import React from "react";
import { GraficoLinha } from "./Grafico";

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

// Peso ao longo do tempo, com a meta e a projeção até ela, no gráfico interativo (toque num ponto para ler a data e o valor).
// Sem meta combinada com o personal, só a curva.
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
  const serie = [
    ...pontos.map((p) => ({ x: dataCurta(p.t), y: p.peso, t: p.t })),
    ...(dias != null && dias > 0 ? [{ x: dataCurta(tFim), y: meta, t: tFim, projetado: true }] : []),
  ];
  return (
    <div data-testid="curva-peso">
      <div className="rotulo-atleta text-texto-2">Peso</div>
      <div className="flex items-end gap-3 mt-1.5 flex-wrap">
        <span className="numeral text-[4rem]">{texto(atual.peso)}<span className="text-numero-medio text-texto-2 font-bold ml-1.5">kg</span></span>
        <span className={`inline-flex items-center gap-1.5 h-7 px-2.5 mb-2 rounded-selo text-legenda font-extrabold whitespace-nowrap ${maisPerto ? "bg-marca-fraca text-marca-texto" : "bg-erro-fill/15 text-erro"}`}>
          <span className="foco-ponto" aria-hidden="true" /> {delta > 0 ? "▲" : "▼"} {texto(Math.abs(delta))} kg desde o início
        </span>
      </div>
      <div className="mt-2">
        <GraficoLinha
          pontos={serie}
          serie="Peso"
          unidade=" kg"
          melhorQuando={meta != null ? (meta < inicio.peso ? "baixo" : "alto") : "baixo"}
          meta={meta != null ? { valor: meta, rotulo: `Meta ${texto(meta)} kg` } : null}
          descricao={`Peso de ${texto(inicio.peso)} kg para ${texto(atual.peso)} kg${previsao ? `. ${previsao}` : ""}. Toque ou use as setas para ver cada registro.`}
        />
      </div>
      {previsao && <div data-testid="previsao-peso" className="text-apoio font-extrabold mt-2" style={{ color: "rgb(var(--cor-sucesso-texto))" }}>{previsao}</div>}
      {meta == null && <div className="text-legenda text-texto-2 mt-2">Combine uma meta de peso com seu personal para ver a projeção até ela.</div>}
    </div>
  );
}
