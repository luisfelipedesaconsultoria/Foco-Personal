import React from "react";
import Tutorial from "../../components/Tutorial";
import { TUTORIAL_PERSONAL } from "../../lib/tutorial";

// Tutorial do personal: o que cada menu e submenu faz. Fica em Mais → Ajuda.
export default function TutorialTreinador() {
  return <Tutorial conteudo={TUTORIAL_PERSONAL} voltar={{ to: "/treinador/mais", rotulo: "Mais" }} />;
}
