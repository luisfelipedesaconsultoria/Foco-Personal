import React from "react";
import { useSearchParams } from "react-router-dom";
import Tutorial from "../../components/Tutorial";
import { TUTORIAL_PERSONAL } from "../../lib/tutorial";
import { GUIA_MARKETING } from "../../lib/guiaMarketing";

const ABAS = [["uso", "Como usar"], ["marketing", "Marketing e vendas"]];

// Tutorial do personal. Fica em Mais → Ajuda, com duas guias: como usar cada menu e como atrair, vender e faturar com o sistema.
// `?aba=marketing` abre direto no guia de marketing.
export default function TutorialTreinador() {
  const [params, setParams] = useSearchParams();
  const atual = params.get("aba") === "marketing" ? "marketing" : "uso";
  const trocar = (aba) => setParams(aba === "uso" ? {} : { aba }, { replace: true });
  return <Tutorial key={atual} conteudo={atual === "marketing" ? GUIA_MARKETING : TUTORIAL_PERSONAL} voltar={{ to: "/treinador/negocio", rotulo: "Negócio" }} abas={{ lista: ABAS, atual, trocar }} />;
}
