import React from "react";
import { IconChevronRight } from "../../icons";

// Seção recolhível do montador: uma linha só com o título e o que está escolhido; toque para abrir e mudar.
// Só uma fica aberta por vez (quem controla é a tela), o que mantém a página curta e o foco numa decisão.
export default function Secao({ id, titulo, resumo, aberto, onToggle, children, feito = false }) {
  const corpo = `secao-${id}`;
  return (
    <section className="rounded-[28px] border-2 border-line bg-surface overflow-hidden mt-3" data-secao={id}>
      <button type="button" onClick={onToggle} aria-expanded={aberto} aria-controls={corpo} className="w-full min-h-[64px] px-4 py-3 flex items-center gap-3 text-left toque">
        <span className={`w-7 h-7 rounded-[12px] flex-shrink-0 flex items-center justify-center text-[0.75rem] font-extrabold ${feito ? "bg-green text-onGreen" : "bg-surface2 text-muted"}`} aria-hidden="true">
          {feito ? "✓" : "•"}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[0.6875rem] font-extrabold tracking-wider uppercase text-muted">{titulo}</span>
          <span className="block font-bold text-[0.9375rem] leading-snug line-clamp-2">{resumo}</span>
        </span>
        <span className="flex-shrink-0 flex" style={{ transform: aberto ? "rotate(90deg)" : "none", transition: "transform .2s" }}><IconChevronRight size={16} color="rgb(var(--c-muted))" /></span>
      </button>
      {aberto && (
        <div id={corpo} className="px-4 pb-4 pt-1 page-enter">
          {children}
        </div>
      )}
    </section>
  );
}
