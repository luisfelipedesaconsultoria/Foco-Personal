import React from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Titulo, NoCampo, AbasCampo } from "../../components/Campo";
import BotaoVoltar from "../../components/BotaoVoltar";
import Combinados from "./Combinados";
import Automacoes from "./Automacoes";

// Regras e avisos automáticos (D9): uma casa só para "o que vale" e "o que sai sozinho".
// Regras = combinados com o aluno (atraso, faltas, reposição…); Avisos automáticos = os push que o app manda no tempo certo.
const ABAS = [["regras", "Regras"], ["avisos", "Avisos automáticos"]];

export default function Regras() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const aba = ABAS.some(([k]) => k === params.get("aba")) ? params.get("aba") : "regras";
  return (
    <div className="px-[18px] pt-5 pb-8 page-enter" data-testid="regras-e-avisos">
      <NoCampo><BotaoVoltar onClick={() => navigate("/treinador/negocio")} sobreCampo>Negócio</BotaoVoltar></NoCampo>
      <Titulo>Regras e avisos automáticos</Titulo>
      <AbasCampo abas={ABAS} valor={aba} onChange={(k) => setParams(k === "regras" ? {} : { aba: k }, { replace: true })} rotulo="Regras e avisos automáticos" />
      <div className="mt-4">{aba === "regras" ? <Combinados /> : <Automacoes />}</div>
    </div>
  );
}
