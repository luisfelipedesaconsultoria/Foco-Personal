import React from "react";
import { formatarNota, textoDaLeitura } from "../lib/checkinDiario";

// Gráfico "Rotina": o check-in do dia (energia, sono e humor, notas de 1 a 5) em uma coluna por dia, com três barras;
// um ponto vermelho marca o dia em que a pessoa disse sentir dor. Serve ao Início do aluno (segunda a domingo) e à ficha do
// personal (últimos 7 dias): as médias e as leituras ("sono baixo", "melhorou") vêm prontas do servidor (functions/lib/rotina.js).
// Dia sem check-in fica só com a linha de base; sem nenhum, mostra o convite.
const SERIES = [
  { id: "energia", rotulo: "Energia", cor: "rgb(var(--c-marca))" },
  { id: "sono", rotulo: "Sono", cor: "rgb(var(--c-azul-texto))" },
  { id: "humor", rotulo: "Humor", cor: "rgb(var(--c-laranja-texto))" },
];
const ALTURA = 52;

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
    <div data-testid="rotina-semana" className={semBorda ? "" : "mt-5 pt-4 border-t border-line"}>
      <div className="flex items-center justify-between gap-2 mb-2.5 min-h-[44px]">
        <div className="min-w-0">
          <span className="rotulo-atleta text-muted">{titulo}</span>
          {feitos > 0 && <span className="block text-[0.75rem] text-muted font-semibold">notas de 1 a 5</span>}
        </div>
        {onFazer && (
          <button type="button" data-testid="checkin-rapido-abrir" onClick={onFazer} className="min-h-[44px] px-4 rounded-[14px] text-[0.8125rem] font-extrabold flex-shrink-0 bg-green text-onGreen">
            {feitoHoje ? "Atualizar hoje" : "Check-in de hoje"}
          </button>
        )}
      </div>
      {feitos === 0 ? (
        <div role="img" aria-label={descricao} className="text-[0.8125rem] text-muted leading-relaxed">
          {vazio}
        </div>
      ) : (
        <>
          <div role="img" aria-label={descricao} className="grid grid-cols-7 gap-1.5">
            {dias.map((d) => {
              const c = porData.get(d.data);
              return (
                <div key={d.data} data-dia={d.data} className="flex flex-col items-center gap-1">
                  <div className="flex items-end gap-[3px] w-full justify-center border-b border-line" style={{ height: ALTURA }}>
                    {SERIES.map((s) => {
                      const v = c?.[s.id];
                      return <i key={s.id} data-serie={s.id} className="flex-1 max-w-[9px] rounded-t-[3px]" style={{ height: v ? `${Math.max(8, (v / 5) * 100)}%` : 0, background: s.cor }} />;
                    })}
                  </div>
                  <span className={`text-[0.6875rem] font-extrabold ${d.hoje ? "text-greenText" : "text-muted"}`}>{d.rotulo}</span>
                  <span className={`w-1.5 h-1.5 rounded-full ${c?.dor ? "bg-coral" : "bg-transparent"}`} aria-hidden="true" />
                </div>
              );
            })}
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2" aria-hidden="true">
            {SERIES.map((s) => (
              <span key={s.id} className="inline-flex items-center gap-1.5 text-[0.75rem] font-bold">
                <i className="w-2.5 h-2.5 rounded-[3px]" style={{ background: s.cor }} />
                <span className="text-muted">{s.rotulo}</span> {formatarNota(medias[s.id])}
              </span>
            ))}
          </div>
        </>
      )}
      {leituras.length > 0 && (
        <ul data-testid="rotina-leituras" className="mt-3 space-y-1.5">
          {leituras.map((l) => (
            <li key={l.id} data-nivel={l.nivel} className={`text-[0.8125rem] leading-snug font-semibold ${l.nivel === "atencao" ? "text-coral" : "text-greenText"}`}>
              {textoDaLeitura(l, quem)}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
