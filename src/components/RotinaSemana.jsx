import React from "react";

// Gráfico "Rotina" do Início do aluno: o check-in de chegada da semana (energia, sono e humor, notas de 1 a 5) em uma coluna por dia,
// segunda a domingo, com três barras por dia; um ponto vermelho marca o dia em que ele disse sentir dor. As médias vêm prontas do
// servidor (functions/lib/checkin-semana.js). Dia sem check-in fica só com a linha de base; sem nenhum, mostra o convite.
const SERIES = [
  { id: "energia", rotulo: "Energia", cor: "rgb(var(--c-marca))" },
  { id: "sono", rotulo: "Sono", cor: "rgb(var(--c-azul-texto))" },
  { id: "humor", rotulo: "Humor", cor: "rgb(var(--c-laranja-texto))" },
];
const ALTURA = 52;
const nota = (v) => (v == null ? "—" : v.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 }));

// `dias`: [{ data, rotulo, hoje }] da semana; `checkins`: { dias, medias } do resumo.
export default function RotinaSemana({ dias, checkins }) {
  const porData = new Map((checkins?.dias || []).map((d) => [d.data, d]));
  const medias = checkins?.medias || {};
  const feitos = dias.filter((d) => porData.has(d.data)).length;
  const descricao = feitos
    ? `Rotina da semana: ${feitos} ${feitos === 1 ? "check-in" : "check-ins"}. Médias de 1 a 5: ${SERIES.filter((s) => medias[s.id] != null).map((s) => `${s.rotulo.toLowerCase()} ${nota(medias[s.id])}`).join(", ")}.`
    : "Rotina da semana: nenhum check-in ainda.";
  return (
    <div data-testid="rotina-semana" className="mt-5 pt-4 border-t border-line">
      <div className="flex items-baseline justify-between gap-2 mb-2.5">
        <span className="rotulo-atleta text-muted">Rotina · check-in</span>
        {feitos > 0 && <span className="text-[0.75rem] text-muted font-semibold">notas de 1 a 5</span>}
      </div>
      {feitos === 0 ? (
        <div role="img" aria-label={descricao} className="text-[0.8125rem] text-muted leading-relaxed">
          Sem check-in de chegada esta semana. Quando você responder (energia, sono e humor), as notas aparecem aqui.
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
                <span className="text-muted">{s.rotulo}</span> {nota(medias[s.id])}
              </span>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
