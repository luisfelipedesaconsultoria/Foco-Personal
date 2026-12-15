import React from "react";
import { NoCampo } from "../../components/Campo";
import { useNavigate, useOutletContext } from "react-router-dom";
import Chat from "../../components/Chat";
import { IconChevronLeft } from "../../icons";

// Conversa com o personal: o cabeçalho (voltar, quem é e o papel dele) mora no campo, como na projeção.
export default function Mensagens() {
  const navigate = useNavigate();
  const { aluno } = useOutletContext() || {};
  const nome = String(aluno?.treinadorNome || "Seu personal").trim();
  const iniciais = nome.split(/\s+/).map((p) => p[0]).slice(0, 2).join("").toUpperCase();
  return (
    <div className="px-[18px] pt-4 pb-4 page-enter">
      <NoCampo>
        <div className="order-2 flex items-center gap-3 mt-1">
          <button onClick={() => navigate(-1)} aria-label="Voltar" className="w-11 h-11 -ml-2 flex items-center justify-center toque">
            <IconChevronLeft size={22} />
          </button>
          <span className="f-av flex-shrink-0">{iniciais || "P"}</span>
          <div className="min-w-0">
            <h1 className="sr-only">Mensagens</h1>
            <div className="font-extrabold text-[1rem] leading-tight truncate">{nome}</div>
            <div className="text-[0.75rem] font-semibold opacity-75">Seu personal · mensagens</div>
          </div>
        </div>
      </NoCampo>
      <Chat meuPapel="aluno" respostasRapidas={!(aluno?.vitrine?.ocultos || []).includes("respostas")} />
    </div>
  );
}
