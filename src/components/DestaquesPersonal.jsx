import React from "react";
import RecadoCard from "./RecadoCard";
import { IconMegaphone, IconChevronRight } from "../icons";

// Destaques que o personal fixou para o aluno ver ao abrir o app (ver "Meu painel" no perfil do personal).
// Recado em vídeo: o mais recente. Aviso fixado: título e texto livres. Link: botão para uma página https.
export default function DestaquesPersonal({ destaques, previa = false }) {
  const lista = (destaques || []).filter((d) => d && d.ativo !== false);
  if (!lista.length) return null;
  return (
    <div className="space-y-3">
      <div className="text-[0.75rem] font-extrabold tracking-wider uppercase text-muted pt-1">Fixado pelo seu personal</div>
      {lista.map((d) => {
        if (d.tipo === "recado") {
          return previa ? (
            <section key={d.id} className="rounded-[14px] bg-surface2 p-4 text-[0.8125rem] text-muted">Aqui aparece o recado em vídeo mais recente que você enviou.</section>
          ) : (
            <RecadoCard key={d.id} />
          );
        }
        if (d.tipo === "aviso") {
          return (
            <section key={d.id} className="rounded-[14px] bg-surface p-4 shadow-card flex gap-3">
              <span className="w-10 h-10 rounded-[14px] bg-greenDim text-greenText flex items-center justify-center flex-shrink-0">
                <IconMegaphone size={19} />
              </span>
              <div className="min-w-0">
                <div className="font-display font-bold text-[1rem] leading-tight">{d.titulo}</div>
                {d.texto && <p className="text-[0.84375rem] text-muted leading-relaxed mt-1">{d.texto}</p>}
              </div>
            </section>
          );
        }
        if (d.tipo === "link" && /^https:\/\//i.test(d.url || "")) {
          return (
            <a key={d.id} href={d.url} target="_blank" rel="noopener noreferrer" className="block rounded-[14px] bg-surface p-4 shadow-card toque">
              <div className="flex items-center gap-3">
                <div className="min-w-0 flex-1">
                  <div className="font-display font-bold text-[1rem] leading-tight">{d.titulo}</div>
                  {d.texto && <p className="text-[0.84375rem] text-muted leading-relaxed mt-1">{d.texto}</p>}
                </div>
                <span className="inline-flex items-center gap-1 min-h-[40px] px-4 rounded-[12px] bg-green text-onGreen text-[0.8125rem] font-extrabold flex-shrink-0">
                  {d.rotulo || "Abrir"} <IconChevronRight size={13} />
                </span>
              </div>
            </a>
          );
        }
        return null;
      })}
    </div>
  );
}
