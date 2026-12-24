import React, { useEffect, useMemo, useState } from "react";
import { Card, OutlineButton, Spinner } from "../ui";
import { useAdaptarTreino } from "../../hooks/useData";
import { IconHeartbeat, IconCheck } from "../../icons";

export const chaveTroca = (dia, indice) => `${dia}|${indice}`;

// O treino escolhido, conferido contra os cuidados do aluno (ficha de saúde), o que ele pediu para evitar e o equipamento de casa.
// A análise roda sozinha; cada troca sugerida o personal aplica ou desfaz, ou aplica todas de uma vez. Nada vai para o aluno daqui:
// as trocas valem ao atribuir.
//   dias      os treinos como estão (antes das trocas) · regioes  cuidados da tela (undefined = ficha de saúde do aluno)
//   trocas    { "dia|indice": { de, por } } já aplicadas · onTrocas  devolve o mapa novo
export default function AdaptarTreino({ alunoId, dias, regioes, trocas, onTrocas }) {
  const adaptar = useAdaptarTreino(alunoId);
  const [analise, setAnalise] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [falhou, setFalhou] = useState(false);
  const chave = JSON.stringify([dias.map((d) => (d.exercicios || []).map((e) => e.nome)), regioes]);

  useEffect(() => {
    let vivo = true;
    setCarregando(true);
    const t = setTimeout(() => {
      adaptar(dias, regioes)
        .then((r) => vivo && (setAnalise(r), setFalhou(false)))
        .catch(() => vivo && setFalhou(true))
        .finally(() => vivo && setCarregando(false));
    }, 300);
    return () => {
      vivo = false;
      clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chave]);

  const lista = analise?.trocas || [];
  const aplicaveis = useMemo(() => lista.filter((t) => t.por), [lista]);
  const pendentes = aplicaveis.filter((t) => !trocas[chaveTroca(t.dia, t.indice)]);
  const aplicadas = aplicaveis.length - pendentes.length;

  const alternar = (t) => {
    const k = chaveTroca(t.dia, t.indice);
    const novo = { ...trocas };
    if (novo[k]) delete novo[k];
    else novo[k] = { de: t.de, por: t.por };
    onTrocas(novo);
  };
  const aplicarTodas = () => onTrocas({ ...trocas, ...Object.fromEntries(pendentes.map((t) => [chaveTroca(t.dia, t.indice), { de: t.de, por: t.por }])) });

  const resumo = carregando && !analise
    ? "Conferindo os exercícios…"
    : falhou && !analise
      ? "Não consegui conferir agora."
      : lista.length === 0
        ? `Nada a trocar: ${analise?.analisados || 0} exercícios conferidos.`
        : `${lista.length} ${lista.length === 1 ? "exercício para trocar" : "exercícios para trocar"}${aplicadas ? ` · ${aplicadas} ${aplicadas === 1 ? "trocado" : "trocados"}` : ""}`;

  return (
    <Card className="!p-3.5 mt-4" data-testid="adaptar-treino">
      <div className="flex items-center gap-2.5">
        <span className="w-9 h-9 rounded-controle bg-marca-fraca text-marca-texto flex items-center justify-center flex-shrink-0">
          {carregando ? <Spinner size={16} color="rgb(var(--cor-marca))" /> : <IconHeartbeat size={18} duo />}
        </span>
        <div className="min-w-0">
          <div className="font-extrabold text-corpo leading-snug">Adaptar aos cuidados</div>
          <div className="text-legenda text-texto-2 mt-0.5" role="status" data-testid="adaptar-resumo">{resumo}</div>
        </div>
      </div>
      {lista.length > 0 && (
        <ul className="mt-3 divide-y divide-linha">
          {lista.map((t) => {
            const feita = !!trocas[chaveTroca(t.dia, t.indice)];
            return (
              <li key={chaveTroca(t.dia, t.indice)} className="py-2.5 flex items-center gap-3" data-testid="troca">
                <div className="min-w-0 flex-1 text-apoio leading-snug">
                  <div className={feita ? "text-texto-2 line-through" : "font-bold"}>{t.de}</div>
                  {t.por ? <div className="font-bold" style={{ color: "rgb(var(--cor-green-text))" }}>→ {t.por.nome}</div> : <div className="text-texto-2">Sem alternativa segura no catálogo: troque à mão.</div>}
                  <div className="text-legenda text-texto-2 mt-0.5">Treino {t.dia + 1} · {t.motivo}</div>
                </div>
                {t.por && (
                  <button type="button" onClick={() => alternar(t)} aria-pressed={feita} aria-label={`${feita ? "Desfazer a troca de" : "Trocar"} ${t.de}`} className={`flex-shrink-0 min-h-[44px] min-w-[72px] px-3 rounded-controle text-apoio font-extrabold toque flex items-center justify-center gap-1 ${feita ? "bg-marca text-sobre-marca" : "bg-superficie-2 text-texto"}`}>
                    {feita ? <><IconCheck size={14} /> Trocado</> : "Trocar"}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {pendentes.length > 1 && <OutlineButton onClick={aplicarTodas} data-testid="aplicar-trocas">Trocar os {pendentes.length} de uma vez</OutlineButton>}
    </Card>
  );
}
