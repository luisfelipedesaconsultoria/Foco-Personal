import React from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { NoCampo, Titulo } from "../../components/Campo";
import BotaoVoltar from "../../components/BotaoVoltar";
import PosterResultados from "../../components/PosterResultados";
import { useResultados } from "../../hooks/useResultados";
import { EmptyState, ErrorState, ListaSkeleton, OutlineButton } from "../../components/ui";

// O relatório de resultados que o personal aprovou, na tela do aluno: os mesmos números, em linguagem de pôster.
export default function Resultados() {
  const { aluno } = useOutletContext();
  const navigate = useNavigate();
  const { resultados, carregando, erro, recarregar } = useResultados(aluno);
  const voltar = <NoCampo><BotaoVoltar onClick={() => navigate("/aluno/avaliacao")} sobreCampo>Voltar</BotaoVoltar></NoCampo>;

  return (
    <div className="px-[18px] pt-5 pb-6 page-enter">
      {voltar}
      <Titulo>Resultados</Titulo>
      {carregando && <ListaSkeleton linhas={4} />}
      {erro && <ErrorState message={erro} onRetry={recarregar} />}
      {resultados && (resultados.vazio ? (
        <EmptyState title="Ainda não há o que mostrar" description="Depois da primeira avaliação e de alguns treinos, o seu relatório de resultados aparece aqui." />
      ) : (
        <>
          <PosterResultados r={resultados} marca={aluno?.marca || aluno?.treinadorNome || ""} quem="aluno" />
          <div className="nao-imprimir mt-4"><OutlineButton onClick={() => window.print()}>Salvar em PDF</OutlineButton></div>
        </>
      ))}
    </div>
  );
}
