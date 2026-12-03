import React, { useState } from "react";
import { Sheet, Logo, OutlineButton } from "./ui";
import RedefinirSenha from "./RedefinirSenha";
import { ESCALAS, escalaAtual, salvarEscala } from "../lib/escalaTexto";
import { useAuth } from "../hooks/useAuth";
import { IconSettings } from "../icons";

const ROTULO_PAPEL = { aluno: "Aluno", treinador: "Treinador", admin: "Administração" };

// Barra superior igual nos três papéis: marca à esquerda e menu da conta à
// direita (tamanho do texto, redefinir senha, sair). Substitui o botão de sair
// solto no canto, que se sobrepunha ao título das telas.
export default function TopBar({ papel, onSair }) {
  const [aberto, setAberto] = useState(false);
  const [escala, setEscala] = useState(escalaAtual);
  const { firebaseUser } = useAuth();

  const escolher = (v) => {
    salvarEscala(v);
    setEscala(v);
  };

  return (
    <>
      <header className="nao-imprimir sticky top-0 z-30 flex items-center justify-between px-[18px] h-14 bg-bg/90 backdrop-blur border-b border-line">
        <div className="flex items-center gap-2.5">
          <Logo size={24} />
          <span className="text-[0.75rem] font-bold text-muted">{ROTULO_PAPEL[papel]}</span>
        </div>
        <button onClick={() => setAberto(true)} aria-label="Menu da conta" aria-haspopup="dialog" className="w-11 h-11 -mr-2 flex items-center justify-center text-muted rounded-full">
          <IconSettings size={20} />
        </button>
      </header>

      {aberto && (
        <Sheet title="Minha conta" onClose={() => setAberto(false)}>
          {firebaseUser?.email && <div className="text-[0.75rem] text-muted mb-4 break-all">{firebaseUser.email}</div>}

          <div className="text-[0.75rem] font-bold tracking-wider uppercase text-muted mb-2">Tamanho do texto</div>
          <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Tamanho do texto">
            {ESCALAS.map((e) => (
              <button
                key={e.valor}
                role="radio"
                aria-checked={escala === e.valor}
                onClick={() => escolher(e.valor)}
                className={`min-h-[44px] rounded-xl border text-[0.75rem] font-bold ${escala === e.valor ? "bg-greenDim border-green text-green" : "border-line text-muted"}`}
              >
                {e.rotulo}
              </button>
            ))}
          </div>

          <div className="mt-5">
            <RedefinirSenha />
            <OutlineButton onClick={onSair}>Sair da conta</OutlineButton>
          </div>
        </Sheet>
      )}
    </>
  );
}
