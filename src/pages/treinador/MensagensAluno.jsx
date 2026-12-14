import React from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useAlunos } from "../../hooks/useData";
import { Avatar, Spinner } from "../../components/ui";
import Chat from "../../components/Chat";
import { IconChevronLeft } from "../../icons";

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
        <Spinner size={24} color="rgb(var(--c-marca))" />
      </div>
    );
  }
  if (!aluno) {
    return <div className="px-[18px] pt-6 text-sm text-muted">Aluno não encontrado.</div>;
  }

  return (
    <div className="px-[18px] pt-4 pb-4 page-enter" data-testid="mensagens-aluno">
      <button onClick={() => navigate(`/treinador/alunos/${alunoId}`, { replace: true })} className="inline-flex items-center gap-1 min-h-[44px] text-[0.8125rem] font-bold text-muted -ml-1">
        <IconChevronLeft size={14} /> Perfil de {aluno.nome.split(" ")[0]}
      </button>
      <div className="flex items-center gap-3 mt-1 mb-4">
        <Avatar initials={aluno.nome.slice(0, 2).toUpperCase()} src={aluno.fotoUrl} size={44} />
        <div className="min-w-0">
          <h1 className="font-display text-[1.375rem] font-bold leading-tight break-words">Mensagens</h1>
          <div className="text-[0.8125rem] text-muted break-words">Conversa com {aluno.nome}</div>
        </div>
      </div>
      <Chat key={alunoId} alunoId={alunoId} meuPapel="treinador" />
    </div>
  );
}
