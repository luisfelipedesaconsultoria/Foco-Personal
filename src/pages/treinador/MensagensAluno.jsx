import React from "react";
import { Titulo } from "../../components/Campo";
import { useNavigate, useParams } from "react-router-dom";
import { useAlunos } from "../../hooks/useData";
import { Avatar, Spinner } from "../../components/ui";
import Chat from "../../components/Chat";
import BotaoVoltar from "../../components/BotaoVoltar";

// Conversa do personal com um aluno, em tela própria. É para cá que o botão "Mensagens" do perfil do aluno e os avisos
// de mensagem nova levam. Abrir a conversa marca as mensagens do aluno como lidas.
export default function MensagensAluno() {
  const { alunoId } = useParams();
  const navigate = useNavigate();
  const { data: alunos, loading } = useAlunos();
  const aluno = (alunos || []).find((a) => a.id === alunoId);

  if (loading && !alunos) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <Spinner size={24} color="rgb(var(--cor-marca))" />
      </div>
    );
  }
  if (!aluno) {
    return <div className="px-[18px] pt-6 text-sm text-texto-2">Aluno não encontrado.</div>;
  }

  return (
    <div className="px-[18px] pt-4 pb-4 page-enter" data-testid="mensagens-aluno">
      <BotaoVoltar onClick={() => navigate(`/treinador/alunos/${alunoId}`, { replace: true })}>Perfil de {aluno.nome.split(" ")[0]}</BotaoVoltar>
      <div className="flex items-center gap-3 mt-1 mb-4">
        <Avatar initials={aluno.nome.slice(0, 2).toUpperCase()} src={aluno.fotoUrl} size={44} />
        <div className="min-w-0">
          <Titulo>Mensagens</Titulo>
          <div className="text-apoio text-texto-2 break-words">Conversa com {aluno.nome}</div>
        </div>
      </div>
      <Chat key={alunoId} alunoId={alunoId} meuPapel="treinador" />
    </div>
  );
}
