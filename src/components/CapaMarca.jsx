import React from "react";
import { MarcaTile } from "./ui";

// Capa da marca no Início do aluno e do personal: faixa larga no campo, com o logo grande e o nome da empresa (ou do
// treinador, conforme o cadastro). É identidade, não botão: o que se faz mora nas linhas logo abaixo.
export default function CapaMarca({ identidade, rotulo, subtitulo }) {
  return (
    <section className="capa-marca" aria-label={`Marca: ${identidade.nome}`} data-testid="capa-marca">
      <MarcaTile nome={identidade.nome} logo={identidade.logo} foto={identidade.foto} size={80} sobreCampo />
      <div className="min-w-0 flex-1">
        <div className="rotulo-atleta opacity-80 truncate">{rotulo}</div>
        <div className="capa-nome font-display" data-testid="capa-nome">{identidade.nome}</div>
        {subtitulo && <div className="text-[0.8125rem] font-semibold opacity-85 mt-1 truncate" data-testid="capa-subtitulo">{subtitulo}</div>}
      </div>
    </section>
  );
}
