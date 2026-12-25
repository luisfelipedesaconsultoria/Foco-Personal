import React, { useState } from "react";
import { useNavigate, useOutletContext, useParams } from "react-router-dom";
import { NoCampo, Titulo } from "../../components/Campo";
import BotaoVoltar from "../../components/BotaoVoltar";
import PosterResultados from "../../components/PosterResultados";
import { useToast } from "../../components/Toast";
import { useAlunos } from "../../hooks/useData";
import { useResultados, useAprovarResultados } from "../../hooks/useResultados";
import { EmptyState, ErrorState, ListaSkeleton, OutlineButton, PrimaryButton } from "../../components/ui";

// Relatório de resultados de um aluno (nasce na Evolução da ficha): o sistema monta, o personal confere e aprova em 1 toque.
export default function Resultados() {
  const { alunoId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { treinador } = useOutletContext();
  const { data: alunos, loading } = useAlunos();
  const aluno = (alunos || []).find((a) => a.id === alunoId);
  const { resultados, carregando, erro, recarregar } = useResultados(aluno, alunoId);
  const aprovar = useAprovarResultados();
  const [enviando, setEnviando] = useState(false);
  const [enviado, setEnviado] = useState(false);

  const enviar = async () => {
    setEnviando(true);
    try {
      await aprovar(alunoId);
      setEnviado(true);
      toast(`Relatório enviado para ${String(aluno.nome).split(" ")[0]}.`, "ok");
    } catch (err) {
      toast(err.message || "Não foi possível enviar agora.");
    } finally {
      setEnviando(false);
    }
  };

  const voltar = <NoCampo><BotaoVoltar onClick={() => navigate(`/treinador/alunos/${alunoId}?aba=evolucao`)} sobreCampo>Voltar</BotaoVoltar></NoCampo>;
  if (loading || (aluno && carregando)) return <div className="px-[18px] pt-5">{voltar}<Titulo>Resultados</Titulo><ListaSkeleton linhas={4} /></div>;
  if (!aluno) return <div className="px-[18px] pt-5">{voltar}<Titulo>Resultados</Titulo><ErrorState message="Aluno não encontrado." /></div>;
  if (erro) return <div className="px-[18px] pt-5">{voltar}<Titulo>Resultados</Titulo><ErrorState message={erro} onRetry={recarregar} /></div>;

  return (
    <div className="px-[18px] pt-5 pb-6 page-enter">
      {voltar}
      <Titulo>Resultados</Titulo>
      {resultados.vazio ? (
        <EmptyState title="Ainda não há o que mostrar" description="O relatório nasce da primeira avaliação ou dos treinos registrados. Registre uma avaliação para o aluno ver a evolução." acao={<OutlineButton onClick={() => navigate(`/treinador/alunos/${alunoId}?aba=evolucao`)}>Abrir a evolução</OutlineButton>} />
      ) : (
        <>
          <div className="text-apoio text-texto-2 leading-relaxed mb-3 nao-imprimir">Montado com o que já está registrado. Confira e aprove: {String(aluno.nome).split(" ")[0]} recebe o aviso e abre esta mesma página no app.</div>
          <PosterResultados r={resultados} marca={treinador?.marca || treinador?.nome || ""} quem="personal" />
          <div className="nao-imprimir mt-4 space-y-2.5">
            <PrimaryButton onClick={enviar} carregando={enviando} disabled={enviado} data-testid="aprovar-resultados">{enviado ? "Enviado ao aluno" : `Aprovar e enviar para ${String(aluno.nome).split(" ")[0]}`}</PrimaryButton>
            <OutlineButton onClick={() => window.print()}>Salvar em PDF</OutlineButton>
          </div>
        </>
      )}
    </div>
  );
}
