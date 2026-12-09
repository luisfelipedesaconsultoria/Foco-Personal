import React from "react";
import { inputCls } from "../ui";

const LIMITE = 600;

// O que o aluno lê no ciclo dele: por que o personal prescreveu daquele jeito e uma orientação fixada, só do personal.
export default function RecadoAluno({ porque, orientacao, onPorque, onOrientacao }) {
  const area = `${inputCls} min-h-[104px] leading-relaxed resize-y`;
  return (
    <div className="space-y-4">
      <div>
        <label className="block text-[0.75rem] font-extrabold tracking-wider uppercase text-muted mb-1.5" htmlFor="rec-porque">Por que o treino é assim</label>
        <textarea id="rec-porque" className={area} maxLength={LIMITE} value={porque} onChange={(e) => onPorque(e.target.value)} placeholder="Explique em poucas palavras por que escolheu esta periodização para o aluno." />
        <div className="text-[0.6875rem] text-muted mt-1 flex justify-between gap-2">
          <span>Já vem preenchido com uma sugestão. Edite como quiser, ou apague para o aluno ver só a explicação do tipo.</span>
          <span>{porque.length}/{LIMITE}</span>
        </div>
      </div>
      <div>
        <label className="block text-[0.75rem] font-extrabold tracking-wider uppercase text-muted mb-1.5" htmlFor="rec-orientacao">Orientação fixada para o aluno</label>
        <textarea id="rec-orientacao" className={area} maxLength={LIMITE} value={orientacao} onChange={(e) => onOrientacao(e.target.value)} placeholder="Ex.: nos treinos pesados descanse 2 a 3 minutos. Se sentir dor no ombro, avise antes de continuar." />
        <div className="text-[0.6875rem] text-muted mt-1 flex justify-between gap-2">
          <span>Aparece fixada no topo do ciclo do aluno. Deixe vazio para não mostrar nada.</span>
          <span>{orientacao.length}/{LIMITE}</span>
        </div>
      </div>
    </div>
  );
}
