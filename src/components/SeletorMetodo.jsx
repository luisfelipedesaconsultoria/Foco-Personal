import React, { useState } from "react";
import { Chip } from "./ui";
import { METODOS, METODOS_BLOCO, gruposParaExercicio } from "../lib/metodos";

// Escolha do método (ou do estímulo, nos exercícios de cardio) em botões, com os que servem ao exercício primeiro:
// corrida mostra fartlek, longão, intervalos...; musculação mostra drop set, bi-set, rest-pause... "Mais métodos" abre o resto.
export default function SeletorMetodo({ nome, modalidade, valor, onChange }) {
  const [todos, setTodos] = useState(false);
  const { sugeridos, outros } = gruposParaExercicio(nome, modalidade);
  const atual = valor || "normal";
  const grupos = todos ? [...sugeridos, ...outros] : sugeridos;
  return (
    <div>
      <div className="fileira !pb-0" role="group" aria-label={`Método de ${nome}`}>
        <Chip ativo={atual === "normal"} onClick={() => onChange("")}>{METODOS.normal.nome}</Chip>
      </div>
      {grupos.map(([id, titulo, chaves]) => (
        <div key={id} className="mt-2.5">
          <div className="text-[0.75rem] font-extrabold uppercase tracking-wide text-muted mb-1.5">{titulo}</div>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label={titulo}>
            {chaves.map((chave) => (
              <Chip key={chave} ativo={atual === chave} onClick={() => onChange(chave)}>{METODOS[chave].nome}</Chip>
            ))}
          </div>
        </div>
      ))}
      {outros.length > 0 && (
        <button type="button" onClick={() => setTodos((v) => !v)} aria-expanded={todos} className="mt-2 min-h-[44px] text-[0.8125rem] font-bold text-greenText">
          {todos ? "Mostrar só os indicados" : "Mais métodos"}
        </button>
      )}
      {atual !== "normal" && METODOS[atual] && <div className="text-[0.75rem] text-muted leading-relaxed mt-1">{METODOS[atual].resumo} O aluno vê a explicação completa na hora do treino.</div>}
      {atual !== "normal" && METODOS_BLOCO[atual] && (
        <div className="text-[0.75rem] leading-relaxed rounded-xl bg-surface2 px-3 py-2 mt-2">
          <b>Bloco em sequência.</b> Marque o mesmo método nos exercícios seguidos ({METODOS_BLOCO[atual] === 2 ? "de 2 em 2" : METODOS_BLOCO[atual] === 3 ? "de 3 em 3" : "todos os seguidos"}). O aluno vê o bloco inteiro numa tela só e faz uma rodada de cada vez; o número de séries de cada exercício é o número de rodadas.
        </div>
      )}
    </div>
  );
}
