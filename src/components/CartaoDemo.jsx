import React from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { TEXTO_DEMO } from "../lib/modoDemo";

const DESTINO = { aluno: "/aluno", treinador: "/treinador" };

// Entrada pública da demonstração (aluno e personal), com o aviso de dados fictícios. Usada no login e na rota /demo.
export default function CartaoDemo({ titulo = "Quer ver antes de criar conta?" }) {
  const { enterDemo } = useAuth();
  const navigate = useNavigate();
  const ir = (papel) => {
    enterDemo(papel);
    navigate(DESTINO[papel], { replace: true });
  };
  return (
    <div className="mt-3 rounded-cartao bg-superficie-2 px-3.5 py-3" data-testid="demo-publica">
      <div className="font-bold text-apoio">{titulo}</div>
      <p className="text-legenda text-texto-2 leading-snug mt-0.5" data-testid="aviso-demo">{TEXTO_DEMO}</p>
      <div className="grid grid-cols-2 gap-2 mt-2.5">
        <button type="button" onClick={() => ir("aluno")} className="toque min-h-[44px] rounded-controle border-2 border-marca text-apoio font-bold text-marca-texto">Ver como aluno</button>
        <button type="button" onClick={() => ir("treinador")} className="toque min-h-[44px] rounded-controle border-2 border-marca text-apoio font-bold text-marca-texto">Ver como personal</button>
      </div>
    </div>
  );
}
