import React, { useState } from "react";
import { whatsappUrl } from "../lib/format";
import { IconMegaphone } from "../icons";
import { MarcaTile } from "./ui";

// Contato do personal no fim do início do aluno: foto (ou as iniciais dele, enquanto não há foto real), nome, marca e CREF, e o botão de falar com ele.
// A apresentação dele (marca, frase) mora aqui, como a linha de contato, e não como um bloco de abertura.
export default function VitrinePersonal({ aluno }) {
  const [fotoFalhou, setFotoFalhou] = useState(false);
  const nome = aluno.treinadorNome || aluno.marca || "Seu personal";
  const primeiro = String(nome).trim().split(/\s+/)[0];
  const v = aluno.vitrine || {};
  const foto = aluno.treinadorFotoUrl && !fotoFalhou ? aluno.treinadorFotoUrl : null;
  const aluno1 = String(aluno.nome || "").split(" ")[0];
  const linhaApoio = [aluno.marca && aluno.marca !== nome ? aluno.marca : null, v.cref || null].filter(Boolean).join(" · ");

  return (
    <section aria-label={`Seu personal: ${nome}`} className="flex items-center gap-3.5 rounded-cartao bg-superficie p-3">
      {foto ? (
        <div className="w-[52px] h-[52px] rounded-cartao overflow-hidden flex-shrink-0">
          <img src={foto} alt="" onError={() => setFotoFalhou(true)} className="w-full h-full object-cover" draggable={false} />
        </div>
      ) : (
        <MarcaTile nome={nome} size={52} />
      )}
      <div className="min-w-0 flex-1">
        <div className="rotulo-atleta text-texto-2 text-selo">Seu personal</div>
        <div className="font-extrabold text-corpo leading-tight break-words">{nome}</div>
        {linhaApoio && <div className="text-legenda text-texto-2 truncate">{linhaApoio}</div>}
        {v.frase && <p className="text-legenda leading-snug mt-0.5 text-texto-2 line-clamp-2">“{v.frase}”</p>}
      </div>
      {v.whatsapp && (
        <a
          href={whatsappUrl(v.whatsapp, `Oi, ${primeiro}! Aqui é ${aluno1}.`)}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Falar com ${primeiro}`}
          className="w-11 h-11 rounded-controle bg-superficie-2 text-marca-texto flex items-center justify-center flex-shrink-0 toque"
        >
          <IconMegaphone size={20} duo />
        </a>
      )}
    </section>
  );
}
