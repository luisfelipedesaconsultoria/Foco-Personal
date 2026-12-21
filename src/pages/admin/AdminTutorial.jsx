import React from "react";
import Tutorial from "../../components/Tutorial";
import { TUTORIAL_ADMIN } from "../../lib/tutorial";

// Tutorial da administração: o que cada tela faz. Fica em Mais.
export default function AdminTutorial() {
  return <Tutorial conteudo={TUTORIAL_ADMIN} voltar={{ to: "/admin/mais", rotulo: "Mais" }} />;
}
