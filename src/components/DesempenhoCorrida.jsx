import React, { useState } from "react";
import { useDesempenhoCorrida } from "../hooks/useData";
import { Card, Chip, BarraProgresso, EmptyState, ListaSkeleton, SectionLabel, TextoDestacado } from "./ui";
import { GraficoBarras, GraficoLinha, numeroBr } from "./Grafico";
import ZonasDeCorrida from "./ZonasDeCorrida";
import { ritmoTexto } from "../lib/zonasCorrida";
import { km, dataCurta } from "../lib/corridaUi";
import { IconHeartbeat } from "../icons";

// Tempo total em "h:mm:ss" ou "mm:ss".
const tempoTexto = (seg) => {
  const s = Math.round(Number(seg));
  if (!Number.isFinite(s) || s <= 0) return "—";
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${r}` : `${m}:${r}`;
};
const dataExtensa = (iso) => `${dataCurta(iso)}/${iso.slice(0, 4)}`;

// Desempenho da corrida (Evolução): o que o aluno correu de verdade, em quatro blocos: km por semana, ritmo e FC,
// plano cumprido, melhores marcas e zonas. As contas são do servidor (functions/lib/corrida-desempenho.js); aqui só se desenha.
// Aluno: sem alunoId. Personal: passa o alunoId do aluno.
export default function DesempenhoCorrida({ alunoId = null }) {
  const { data, loading } = useDesempenhoCorrida(alunoId);
  const [serie, setSerie] = useState("ritmo");
  const modo = alunoId ? "treinador" : "aluno";
  if (loading) return <ListaSkeleton />;
  if (!data?.tem) {
    return (
      <EmptyState
        icon={IconHeartbeat}
        title="O desempenho da corrida aparece aqui"
        description={alunoId ? "Quando o aluno registrar ou importar as corridas dele, você acompanha o volume, o ritmo e as marcas por aqui." : "Registre ou importe suas corridas (na tela Cardio) e acompanhe o volume, o ritmo e as marcas por aqui."}
      />
    );
  }
  const { semanas, corridas, plano, marcas } = data;
  const comPrevisto = semanas.some((s) => s.previstoKm != null);
  const colunas = semanas.map((s) => ({
    id: s.inicio,
    rotulo: dataCurta(s.inicio),
    rotuloLongo: `Semana de ${dataCurta(s.inicio)}`,
    destaque: s.inicio === semanas[semanas.length - 1].inicio,
    itens: [
      { rotulo: "Corrido", valor: s.km, cor: "rgb(var(--c-marca))" },
      ...(comPrevisto ? [{ rotulo: "Previsto no plano", valor: s.previstoKm, cor: "rgb(var(--c-ink) / 0.35)" }] : []),
    ],
    nota: s.corridas ? `${s.corridas} corrida${s.corridas === 1 ? "" : "s"}` : "Nenhuma corrida nesta semana.",
  }));
  const comFc = corridas.filter((c) => c.fcMedia);
  const pontos = (serie === "fc" ? comFc : corridas).map((c) => ({ x: dataCurta(c.data), y: serie === "fc" ? c.fcMedia : c.ritmoSegKm, t: Date.parse(`${c.data}T12:00:00Z`) }));
  const ultima = semanas[semanas.length - 1];

  return (
    <div data-testid="desempenho-corrida">
      <div className="grid grid-cols-3 gap-2 text-center" data-testid="desempenho-resumo">
        <div className="rounded-[14px] bg-surface py-3"><div className="font-num text-[1.25rem]">{marcas ? numeroBr(marcas.totalKm) : "—"}</div><div className="text-[0.75rem] text-muted">km no total</div></div>
        <div className="rounded-[14px] bg-surface py-3"><div className="font-num text-[1.25rem]">{marcas?.corridas ?? 0}</div><div className="text-[0.75rem] text-muted">corridas</div></div>
        <div className="rounded-[14px] bg-surface py-3"><div className="font-num text-[1.25rem]">{data.ritmoMedioSegKm ? ritmoTexto(data.ritmoMedioSegKm) : "—"}</div><div className="text-[0.75rem] text-muted">ritmo médio /km</div></div>
      </div>

      <SectionLabel>Km por semana</SectionLabel>
      <Card>
        <GraficoBarras colunas={colunas} unidade=" km" casas={1} altura={92} ticks={[Math.max(1, Math.round(Math.max(...semanas.map((s) => Math.max(s.km, s.previstoKm || 0))) / 2))]} inicial={Math.max(0, semanas.map((s) => s.km > 0).lastIndexOf(true))} mostrarValores={!comPrevisto} />
        <div className="text-[0.75rem] text-muted mt-1.5">Últimas 8 semanas, de segunda a domingo. {ultima.km ? `Esta semana: ${km(ultima.km)}.` : "Esta semana ainda sem corrida."}</div>
      </Card>

      {corridas.length >= 2 && (
        <>
          <SectionLabel>Ritmo e frequência cardíaca</SectionLabel>
          <Card>
            <div className="flex gap-2" role="group" aria-label="Série do gráfico">
              <Chip ativo={serie === "ritmo"} onClick={() => setSerie("ritmo")} className="!min-h-[44px]">Ritmo</Chip>
              {comFc.length >= 2 && <Chip ativo={serie === "fc"} onClick={() => setSerie("fc")} className="!min-h-[44px]">FC média</Chip>}
            </div>
            <div className="mt-2">
              <GraficoLinha
                key={serie}
                pontos={pontos}
                serie={serie === "fc" ? "FC média" : "Ritmo"}
                unidade={serie === "fc" ? " bpm" : " /km"}
                casas={0}
                melhorQuando="baixo"
                formatar={serie === "fc" ? (v) => `${Math.round(v)} bpm` : (v) => `${ritmoTexto(v)} /km`}
                descricao={serie === "fc" ? "FC média de cada corrida. Toque ou use as setas para ver cada uma." : "Ritmo de cada corrida, em minutos por km: quanto menor, mais rápido. Toque ou use as setas para ver cada uma."}
              />
            </div>
            <div className="text-[0.75rem] text-muted mt-1.5">{serie === "fc" ? "Batimentos médios de cada corrida." : "Quanto menor o número, mais rápida a corrida."} Toque num ponto para ver a corrida.</div>
          </Card>
        </>
      )}

      {plano && (
        <>
          <SectionLabel>Plano cumprido</SectionLabel>
          <Card data-testid="desempenho-plano">
            <div className="flex items-baseline justify-between gap-3">
              <span className="font-num text-[1.5rem] leading-none">{plano.aderencia == null ? "—" : `${Math.round(plano.aderencia * 100)}%`}</span>
              <span className="text-[0.75rem] text-muted text-right">semana {plano.semanaAtual} de {plano.total}{plano.prova ? ` · prova de ${String(plano.prova).replace("k", " km")}` : ""}</span>
            </div>
            <div className="mt-2"><BarraProgresso pct={(plano.aderencia || 0) * 100} rotulo={`Plano cumprido: ${plano.aderencia == null ? "sem dado" : `${Math.round(plano.aderencia * 100)}%`}`} /></div>
            <div className="text-[0.8125rem] text-muted mt-2">{km(plano.feitoKm)} corridos de {km(plano.previstoKm)} previstos · {plano.sessoesFeitas} de {plano.sessoesPrevistas} treinos feitos.</div>
          </Card>
        </>
      )}

      {marcas && (
        <>
          <SectionLabel>Melhores marcas</SectionLabel>
          <Card data-testid="desempenho-marcas">
            <ul className="divide-y divide-line text-[0.875rem]">
              <li className="flex justify-between py-2"><span className="text-muted">Maior distância</span><b>{km(marcas.maiorKm)} · {dataExtensa(marcas.maiorData)}</b></li>
              {marcas.melhorRitmo && <li className="flex justify-between py-2"><span className="text-muted">Melhor ritmo (3 km ou mais)</span><b>{ritmoTexto(marcas.melhorRitmo.segKm)} /km · {km(marcas.melhorRitmo.km)}</b></li>}
              {marcas.estimativas && <li className="flex justify-between py-2"><span className="text-muted">5 km estimado</span><b>{tempoTexto(marcas.estimativas.k5)}</b></li>}
              {marcas.estimativas && <li className="flex justify-between py-2"><span className="text-muted">10 km estimado</span><b>{tempoTexto(marcas.estimativas.k10)}</b></li>}
            </ul>
            {marcas.estimativas && <TextoDestacado compacto className="mt-2" texto={`As estimativas vêm da sua melhor corrida de ${km(marcas.estimativas.baseKm)} e valem como referência, não como promessa.`} />}
          </Card>
        </>
      )}

      <ZonasDeCorrida modo={modo} alunoId={alunoId} className="!mt-3" />
    </div>
  );
}
