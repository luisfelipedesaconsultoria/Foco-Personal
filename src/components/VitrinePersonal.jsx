import React, { useState } from "react";
import { whatsappUrl } from "../lib/format";
import { IconAthlete, IconSend } from "../icons";

const iniciaisDe = (nome) => String(nome || "P").trim().split(/\s+/).slice(0, 2).map((p) => p[0]).join("").toUpperCase();

// Topo do início do aluno: a marca do personal. Foto, nome, frase e CREF na cor dele, sempre à vista,
// para o aluno sentir que o app é do personal dele (a foto saiu da barra pequena do topo).
export default function VitrinePersonal({ aluno }) {
  const [fotoFalhou, setFotoFalhou] = useState(false);
  const nome = aluno.treinadorNome || aluno.marca || "Seu personal";
  const [primeiro, ...resto] = String(nome).trim().split(/\s+/);
  const v = aluno.vitrine || {};
  const foto = aluno.treinadorFotoUrl && !fotoFalhou ? aluno.treinadorFotoUrl : null;
  const aluno1 = String(aluno.nome || "").split(" ")[0];

  return (
    <section aria-label={`Seu personal: ${nome}`} className="relative overflow-hidden rounded-[30px] bg-green text-onGreen min-h-[232px] shadow-card">
      <div aria-hidden="true" className="absolute -left-10 -bottom-16 w-52 h-52 rounded-full bg-black/10" />
      <div className="relative p-5 pr-[46%] flex flex-col min-h-[232px]">
        <span className="self-start text-[0.6875rem] font-extrabold tracking-wider uppercase px-2.5 py-1 rounded-full bg-black/15">Seu personal</span>
        <h1 className="font-display font-extrabold text-[1.875rem] leading-[0.98] mt-3 break-words">
          {primeiro}
          {resto.length > 0 && <span className="block">{resto.join(" ")}</span>}
        </h1>
        {aluno.marca && aluno.marca !== nome && <div className="text-[0.75rem] font-bold opacity-80 mt-1.5 truncate">{aluno.marca}</div>}
        {v.frase && <p className="text-[0.8125rem] leading-snug mt-2 opacity-90">“{v.frase}”</p>}
        {v.cref && <div className="text-[0.6875rem] font-semibold opacity-75 mt-1.5">{v.cref}</div>}
        {v.whatsapp && (
          <a
            href={whatsappUrl(v.whatsapp, `Oi, ${primeiro}! Aqui é ${aluno1}.`)}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-auto pt-4 self-start"
          >
            <span className="inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-full bg-ink text-bg text-[0.8125rem] font-extrabold toque">
              <IconSend size={14} /> Falar com {primeiro}
            </span>
          </a>
        )}
      </div>
      <div className="absolute right-3 top-3 bottom-3 w-[40%] rounded-[24px] overflow-hidden bg-black/15 flex items-center justify-center">
        {foto ? (
          <img src={foto} alt="" onError={() => setFotoFalhou(true)} className="w-full h-full object-cover" draggable={false} />
        ) : (
          <div className="text-center">
            <IconAthlete size={64} className="mx-auto opacity-40" />
            <div className="font-display font-extrabold text-[1.5rem] opacity-60 -mt-1">{iniciaisDe(nome)}</div>
          </div>
        )}
      </div>
    </section>
  );
}
