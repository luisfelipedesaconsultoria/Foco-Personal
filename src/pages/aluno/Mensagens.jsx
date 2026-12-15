import React from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import Chat from "../../components/Chat";
import { IconChevronLeft } from "../../icons";

export default function Mensagens() {
  const navigate = useNavigate();
  const { aluno } = useOutletContext() || {};
  return (
    <div className="px-[18px] pt-4 pb-4 page-enter">
      <button onClick={() => navigate(-1)} className="inline-flex items-center gap-1 min-h-[44px] text-[0.8125rem] font-bold text-muted -ml-1">
        <IconChevronLeft size={14} /> Voltar
      </button>
      <h1 className="font-display text-[1.625rem] font-bold mb-1">Mensagens</h1>
      <div className="text-[0.8125rem] text-muted mb-4">Fale direto com seu treinador.</div>
      <Chat meuPapel="aluno" respostasRapidas={!(aluno?.vitrine?.ocultos || []).includes("respostas")} />
    </div>
  );
}
