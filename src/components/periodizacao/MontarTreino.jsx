import React from "react";
import { useNavigate } from "react-router-dom";
import { Sheet, LinhaLink, PrimaryButton, TextoDestacado } from "../ui";
import { IconBlocks, IconHeartbeat, IconDumbbell, IconPlus } from "../../icons";

// Uma decisão só para dar treino a um aluno: com o diagnóstico (o caminho curto, vira a sugestão pronta), a partir de um
// modelo de treino, do zero, ou um plano de corrida. Complementos, métodos e variáveis ficam em "Ajustes avançados" depois.
export default function MontarTreino({ alunoId, nome, modalidade, temModelos, onModelo, onZero, onClose }) {
  const navigate = useNavigate();
  const ir = (rota) => {
    onClose();
    navigate(rota);
  };
  const corre = modalidade === "corrida";
  return (
    <Sheet title="Montar treino" onClose={onClose}>
      <TextoDestacado texto={`Como você quer montar o treino${nome ? ` de ${nome}` : ""}?`} />
      <PrimaryButton className="mt-4" onClick={() => ir(`/treinador/alunos/${alunoId}/gerar-plano?auto=1`)} data-testid="montar-com-diagnostico">Montar com o diagnóstico</PrimaryButton>
      <div className="text-legenda text-texto-2 mt-2 leading-relaxed">O app lê as respostas do aluno e já sugere a periodização e os treinos. Você só confere e ajusta.</div>
      <div className="mt-4 rounded-cartao bg-superficie-2 overflow-hidden linhas" data-testid="montar-opcoes">
        {temModelos && <LinhaLink icon={IconBlocks} titulo="Usar um modelo de treino" sub="Escolha um pronto da sua biblioteca e personalize" onClick={() => { onClose(); onModelo(); }} data-testid="montar-modelo" />}
        <LinhaLink icon={IconPlus} titulo="Montar do zero" sub="Escolha os exercícios, um dia de cada vez" onClick={() => { onClose(); onZero(); }} data-testid="montar-zero" />
        <LinhaLink icon={IconDumbbell} titulo="Montar periodização" sub="Ciclo de semanas: você escolhe o tipo e as variáveis" onClick={() => ir(`/treinador/alunos/${alunoId}/gerar-plano`)} data-testid="periodizar-treinos" />
        <LinhaLink icon={IconHeartbeat} titulo="Plano de corrida" sub={corre ? "Por semanas · sugerido para este aluno" : "Por semanas"} onClick={() => ir(`/treinador/alunos/${alunoId}/gerar-corrida`)} data-testid="periodizar-corrida" />
      </div>
    </Sheet>
  );
}
