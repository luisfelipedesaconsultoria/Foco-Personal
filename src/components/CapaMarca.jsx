import React from "react";
import { MarcaTile } from "./ui";

// Marca no topo do Início do aluno e do personal: uma linha contida no campo, com o logo pequeno e o nome da empresa (ou do
// treinador, conforme o cadastro). É identidade, não botão: o que se faz mora na folha, logo abaixo.
export default function CapaMarca({ identidade, subtitulo }) {
  return (
    <section className="capa-marca" aria-label={`Marca: ${identidade.nome}`} data-testid="capa-marca">
      <MarcaTile nome={identidade.nome} logo={identidade.logo} foto={identidade.foto} size={32} sobreCampo />
      <div className="min-w-0 flex-1 flex items-baseline gap-2">
        <span className="capa-nome font-display" data-testid="capa-nome">{identidade.nome}</span>
        {subtitulo && <span className="text-apoio font-semibold truncate" data-testid="capa-subtitulo">{subtitulo}</span>}
      </div>
    </section>
  );
}
