import React from "react";
import Tutorial from "../../components/Tutorial";
import { TUTORIAL_ALUNO } from "../../lib/tutorial";

// Tutorial do aluno: o que cada menu e submenu faz. Fica em Conta.
export default function TutorialAluno() {
  return <Tutorial conteudo={TUTORIAL_ALUNO} voltar={{ to: "/aluno/perfil", rotulo: "Conta" }} />;
}
