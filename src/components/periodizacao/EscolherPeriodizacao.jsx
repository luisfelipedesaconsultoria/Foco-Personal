import React from "react";
import { useNavigate } from "react-router-dom";
import { Sheet, LinhaLink, TextoDestacado } from "../ui";
import { IconBlocks, IconHeartbeat } from "../../icons";

// O que o personal vai periodizar: treinos (musculação, funcional e as demais modalidades) ou corrida. Cada escolha leva à tela
// própria (o assistente de periodização de treinos, ou o gerador de plano de corrida). `modalidade` é a do aluno e só dá a dica.
export default function EscolherPeriodizacao({ alunoId, nome, modalidade, onClose }) {
  const navigate = useNavigate();
  const ir = (rota) => {
    onClose();
    navigate(rota);
  };
  const corre = modalidade === "corrida";
  return (
    <Sheet title="Periodizar" onClose={onClose}>
      <TextoDestacado texto={`O que você quer periodizar${nome ? ` para ${nome}` : ""}? Cada escolha abre a tela própria, com o assistente já pronto.`} />
      <div className="mt-4 rounded-[14px] bg-surface2 overflow-hidden linhas" data-testid="escolher-periodizacao">
        <LinhaLink icon={IconBlocks} titulo="Treinos" sub={corre ? "Musculação, funcional e as demais modalidades" : "Musculação, funcional e as demais modalidades · sugerido"} onClick={() => ir(`/treinador/alunos/${alunoId}/gerar-plano`)} data-testid="periodizar-treinos" />
        <LinhaLink icon={IconHeartbeat} titulo="Corrida" sub={corre ? "Plano de corrida por semanas · sugerido" : "Plano de corrida por semanas"} onClick={() => ir(`/treinador/alunos/${alunoId}/gerar-corrida`)} data-testid="periodizar-corrida" />
      </div>
    </Sheet>
  );
}
