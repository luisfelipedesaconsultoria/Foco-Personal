import React from "react";
import { formatarNota, textoDaLeitura } from "../lib/checkinDiario";
import { GraficoBarras } from "./Grafico";

// Gráfico "Rotina": o check-in do dia (energia, sono e humor, notas de 1 a 5) em uma coluna por dia, com três barras;
// um ponto vermelho marca o dia em que a pessoa disse sentir dor. Serve ao Início do aluno (segunda a domingo) e à ficha do
// personal (últimos 7 dias): as médias e as leituras ("sono baixo", "melhorou") vêm prontas do servidor (functions/lib/rotina.js).
// Toque num dia para ler as três notas e se houve dor. Dia sem check-in fica só com a linha de base; sem nenhum, mostra o convite.
const SERIES = [
  { id: "energia", rotulo: "Energia", cor: "rgb(var(--cor-marca))" },
  { id: "sono", rotulo: "Sono", cor: "rgb(var(--cor-azul-texto))" },
  { id: "humor", rotulo: "Humor", cor: "rgb(var(--cor-laranja-texto))" },
];
const diaLongo = (data) => new Date(`${data}T12:00:00`).toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "short" }).replace(".", "");

// `dias`: [{ data, rotulo, hoje }]; `registros`: check-ins [{ data, energia, sono, humor, dor }]; `medias`: { energia, sono, humor } desses dias.
// `quem`: "aluno" (texto na 2ª pessoa) ou "personal". `onFazer`: abre o check-in rápido (só no aluno); `feitoHoje` troca o rótulo do botão.
export default function RotinaSemana({ dias, registros, medias: mediasRecebidas, leituras = [], quem = "aluno", periodo = "da semana", titulo = "Rotina · check-in", vazio, onFazer, feitoHoje, semBorda }) {
  const medias = mediasRecebidas || {};
  const porData = new Map((registros || []).map((d) => [d.data, d]));
  const feitos = dias.filter((d) => porData.has(d.data)).length;
  const descricao = feitos
    ? `Rotina ${periodo}: ${feitos} ${feitos === 1 ? "check-in" : "check-ins"}. Médias de 1 a 5: ${SERIES.filter((s) => medias[s.id] != null).map((s) => `${s.rotulo.toLowerCase()} ${formatarNota(medias[s.id])}`).join(", ")}.`
    : `Rotina ${periodo}: nenhum check-in ainda.`;
  return (
    <div data-testid="rotina-semana" className={semBorda ? "" : "mt-5 pt-4 border-t border-linha"}>
      <div className="flex items-center justify-between gap-2 mb-2.5 min-h-[44px]">
        <div className="min-w-0">
          <span className="rotulo-atleta text-texto-2">{titulo}</span>
          {feitos > 0 && <span className="block text-legenda text-texto-2 font-semibold">notas de 1 a 5</span>}
        </div>
        {onFazer && (
          <button type="button" data-testid="checkin-rapido-abrir" onClick={onFazer} className="min-h-[44px] px-4 rounded-cartao text-apoio font-extrabold flex-shrink-0 bg-marca text-sobre-marca">
            {feitoHoje ? "Atualizar hoje" : "Check-in de hoje"}
          </button>
        )}
      </div>
      {feitos === 0 ? (
        <div role="img" aria-label={descricao} className="text-apoio text-texto-2 leading-relaxed">
          {vazio}
        </div>
      ) : (
        <>
          <GraficoBarras
            descricao={descricao}
            max={5}
            ticks={[1, 3, 5]}
            altura={64}
            mostrarValores={false}
            legenda={false}
            inicial={Math.max(0, dias.map((d) => porData.has(d.data)).lastIndexOf(true))}
            colunas={dias.map((d) => {
              const c = porData.get(d.data);
              return {
                id: d.data,
                rotulo: d.rotulo,
                rotuloLongo: diaLongo(d.data),
                destaque: d.hoje,
                marca: !!c?.dor,
                itens: SERIES.map((s) => ({ rotulo: s.rotulo, valor: c?.[s.id] ?? null, cor: s.cor })),
                nota: !c ? "Sem check-in neste dia." : c.dor ? "Sentiu dor neste dia." : null,
              };
            })}
          />
          <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2" aria-hidden="true">
            {SERIES.map((s) => (
              <span key={s.id} className="inline-flex items-center gap-1.5 text-legenda font-bold">
                <i className="w-2.5 h-2.5 rounded-segmento" style={{ background: s.cor }} />
                <span className="text-texto-2">{s.rotulo}</span> {formatarNota(medias[s.id])}
              </span>
            ))}
          </div>
        </>
      )}
      {leituras.length > 0 && (
        <ul data-testid="rotina-leituras" className="mt-3 space-y-1.5">
          {leituras.map((l) => (
            <li key={l.id} data-nivel={l.nivel} className={`text-apoio leading-snug font-semibold ${l.nivel === "atencao" ? "text-alerta" : "text-marca-texto"}`}>
              {textoDaLeitura(l, quem)}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
