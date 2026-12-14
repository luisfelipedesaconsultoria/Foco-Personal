import React, { useState } from "react";
import { whatsappUrl } from "../lib/format";
import { IconSend } from "../icons";

// Faixa do personal no topo do início do aluno: foto (ou a logo), nome, marca, frase e contato, na cor dele.
// Horizontal e baixa: o conteúdo do aluno começa logo abaixo, sem rolar.
export default function VitrinePersonal({ aluno }) {
  const [fotoFalhou, setFotoFalhou] = useState(false);
  const nome = aluno.treinadorNome || aluno.marca || "Seu personal";
  const primeiro = String(nome).trim().split(/\s+/)[0];
  const v = aluno.vitrine || {};
  const foto = aluno.treinadorFotoUrl && !fotoFalhou ? aluno.treinadorFotoUrl : null;
  const aluno1 = String(aluno.nome || "").split(" ")[0];
  const linhaApoio = [aluno.marca && aluno.marca !== nome ? aluno.marca : null, v.cref || null].filter(Boolean).join(" · ");

  return (
    <section aria-label={`Seu personal: ${nome}`} className="relative overflow-hidden rounded-[26px] bg-green text-onGreen shadow-card">
      <div aria-hidden="true" className="absolute -right-8 -top-10 w-36 h-36 rounded-full bg-black/10" />
      <div className="relative flex items-center gap-3.5 p-3.5">
        <div className="w-[76px] h-[76px] rounded-[22px] overflow-hidden flex-shrink-0 bg-white/90 flex items-center justify-center ring-2 ring-black/10">
          {foto ? <img src={foto} alt="" onError={() => setFotoFalhou(true)} className="w-full h-full object-cover" draggable={false} /> : <img src="/logo.png" alt="" className="w-[84%] h-[84%] object-contain" draggable={false} />}
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-[0.625rem] font-extrabold tracking-[0.14em] uppercase opacity-70">Seu personal</div>
          <h1 className="font-display font-extrabold text-[1.1875rem] leading-tight break-words">{nome}</h1>
          {linhaApoio && <div className="text-[0.6875rem] font-semibold opacity-75 truncate">{linhaApoio}</div>}
          {v.frase && <p className="text-[0.75rem] leading-snug mt-1 opacity-90 line-clamp-2">“{v.frase}”</p>}
        </div>
        {v.whatsapp && (
          <a
            href={whatsappUrl(v.whatsapp, `Oi, ${primeiro}! Aqui é ${aluno1}.`)}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Falar com ${primeiro}`}
            className="w-11 h-11 rounded-full bg-ink text-bg flex items-center justify-center flex-shrink-0 toque"
          >
            <IconSend size={17} />
          </a>
        )}
      </div>
    </section>
  );
}
