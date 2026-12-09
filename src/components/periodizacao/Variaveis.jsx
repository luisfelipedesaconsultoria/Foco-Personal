import React from "react";
import { Chip } from "../ui";

export const VARIAVEIS_PADRAO = { volume: "padrao", esforco: "padrao", reps: "", leve: "" };

const VOLUME = [["menos", "Menos séries"], ["padrao", "Padrão do tipo"], ["mais", "Mais séries"]];
const ESFORCO = [["conservador", "Conservador"], ["padrao", "Padrão do tipo"], ["intenso", "Intenso"]];
const REPS = [["", "Padrão do tipo"], ["forca", "Força (3 a 6)"], ["hipertrofia", "Hipertrofia (8 a 12)"], ["resistencia", "Resistência (15 a 20)"]];
const LEVE = [["", "Padrão do tipo"], ["3", "A cada 3 semanas"], ["4", "A cada 4"], ["5", "A cada 5"], ["6", "A cada 6"], ["nenhuma", "Sem semana leve"]];

const Linha = ({ titulo, dica, opcoes, valor, onChange }) => (
  <div className="mt-4">
    <div className="text-[0.75rem] font-extrabold tracking-wider uppercase text-muted">{titulo}</div>
    <div className="text-[0.75rem] text-muted mt-0.5 mb-2 leading-relaxed">{dica}</div>
    <div className="fileira flex-wrap gap-2" role="group" aria-label={titulo}>
      {opcoes.map(([v, r]) => (
        <Chip key={v || "padrao"} ativo={valor === v} onClick={() => onChange(v)}>{r}</Chip>
      ))}
    </div>
  </div>
);

// As variáveis que o personal aplica por cima do tipo escolhido, sem editar semana por semana.
export default function Variaveis({ valor, onChange }) {
  const mudar = (patch) => onChange({ ...valor, ...patch });
  return (
    <div>
      <Linha titulo="Volume" dica="Séries a mais ou a menos em todas as semanas de trabalho." opcoes={VOLUME} valor={valor.volume} onChange={(v) => mudar({ volume: v })} />
      <Linha titulo="Esforço" dica="Quantas repetições o aluno deixa na reserva: conservador deixa uma a mais, intenso uma a menos." opcoes={ESFORCO} valor={valor.esforco} onChange={(v) => mudar({ esforco: v })} />
      <Linha titulo="Foco das repetições" dica="Muda a faixa de repetições do ciclo. Não vale para os tipos que já variam a intensidade a cada treino." opcoes={REPS} valor={valor.reps} onChange={(v) => mudar({ reps: v })} />
      <Linha titulo="Semana leve" dica="De quanto em quanto tempo entra uma semana mais leve para o corpo assimilar." opcoes={LEVE} valor={valor.leve} onChange={(v) => mudar({ leve: v })} />
    </div>
  );
}

// Resumo curto do que foi escolhido (ou null quando tudo está no padrão).
export function resumoVariaveis(v) {
  const partes = [];
  if (v.volume !== "padrao") partes.push(VOLUME.find(([k]) => k === v.volume)[1]);
  if (v.esforco !== "padrao") partes.push(`Esforço ${ESFORCO.find(([k]) => k === v.esforco)[1].toLowerCase()}`);
  if (v.reps) partes.push(REPS.find(([k]) => k === v.reps)[1]);
  if (v.leve) partes.push(LEVE.find(([k]) => k === v.leve)[1]);
  return partes.length ? partes.join(" · ") : null;
}
