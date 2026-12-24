import React from "react";
import { Link } from "react-router-dom";
import { Logo } from "../components/ui";
import CartaoDemo from "../components/CartaoDemo";
import { MODO_DEMO } from "../lib/modoDemo";

// /demo: o endereço que se passa a um personal para ele ver o sistema. Nunca responde em silêncio: ou abre a demonstração ou explica o que houve.
export default function DemoEntrada() {
  return (
    <div className="min-h-screen px-[18px] py-8 page-enter max-w-[420px] mx-auto" data-testid="demo-entrada">
      <Logo size={32} />
      <h1 className="font-display text-titulo font-bold mt-6">Veja o Foco Personal por dentro</h1>
      {MODO_DEMO ? (
        <>
          <p className="text-corpo text-texto-2 mt-2 leading-relaxed">Escolha como quer ver. Você mexe à vontade: os dados são de exemplo e não ficam salvos.</p>
          <CartaoDemo titulo="Escolha o seu lado" />
        </>
      ) : (
        <p className="text-corpo text-texto-2 mt-2 leading-relaxed" data-testid="demo-indisponivel">A demonstração não está disponível neste endereço agora. Para conhecer o sistema, crie uma conta de teste grátis.</p>
      )}
      <Link to="/comecar" className="toque mt-4 min-h-[44px] flex items-center text-apoio font-bold text-marca-texto underline">Quero testar grátis, sem cartão</Link>
      <Link to="/" className="toque min-h-[44px] flex items-center text-apoio text-texto-2 underline">Voltar para entrar</Link>
    </div>
  );
}
