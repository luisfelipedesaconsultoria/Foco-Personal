import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { createPortal } from "react-dom";
import { metaAviso, quando, grupoDoAviso } from "../lib/avisos";
import { IconBell, IconChevronRight, IconClose } from "../icons";

// Painel flutuante do sino: abre sobre a tela atual, agrupa por dia e cada aviso leva direto ao assunto.
// Tocar marca como lido, fecha o painel e navega para o destino que o servidor guardou com o aviso.
export default function PainelAvisos({ papel, avisos, onClose }) {
  const navigate = useNavigate();
  const [filtro, setFiltro] = useState("todas");
  const painel = useRef(null);
  const { itens, naoLidos, loading, marcarLidas } = avisos;

  useEffect(() => {
    const aoTeclar = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", aoTeclar);
    painel.current?.focus();
    return () => window.removeEventListener("keydown", aoTeclar);
  }, [onClose]);

  const lista = filtro === "nao" ? itens.filter((n) => !n.lido) : itens;
  const grupos = useMemo(() => {
    const ordenada = [...lista].sort((a, b) => new Date(b.enviadoEm) - new Date(a.enviadoEm)).slice(0, 30);
    const mapa = new Map();
    ordenada.forEach((n) => {
      const g = grupoDoAviso(n.enviadoEm);
      if (!mapa.has(g)) mapa.set(g, []);
      mapa.get(g).push(n);
    });
    return [...mapa.entries()];
  }, [lista]);

  const abrir = (n) => {
    if (!n.lido) marcarLidas([n.id]);
    onClose();
    navigate(n.destino);
  };

  // Portal: o cabeçalho cria um contexto próprio de empilhamento e deixaria o menu de baixo por cima do painel.
  return createPortal(
    <div className="nao-imprimir fixed inset-0 z-[70]">
      <button aria-label="Fechar avisos" onClick={onClose} className="absolute inset-0 bg-black/50 backdrop-fade" tabIndex={-1} />
      <div
        ref={painel}
        role="dialog"
        aria-modal="true"
        aria-label="Avisos"
        tabIndex={-1}
        className="painel-avisos absolute left-3 right-3 mx-auto max-w-[396px] md:right-6 md:left-auto md:mr-0 md:w-[400px] rounded-[28px] bg-surface border border-line shadow-2xl outline-none flex flex-col overflow-hidden"
        style={{ top: "calc(env(safe-area-inset-top) + 58px)", maxHeight: "calc(100dvh - env(safe-area-inset-top) - 78px)" }}
      >
        <div className="flex items-center justify-between gap-2 pl-5 pr-2 pt-3">
          <h2 className="font-display text-[1.125rem] font-extrabold">Avisos</h2>
          <div className="flex items-center">
            {naoLidos > 0 && (
              <button onClick={() => marcarLidas(null)} className="min-h-[44px] px-2 text-[0.75rem] font-bold text-greenText">
                Marcar tudo como lido
              </button>
            )}
            <button onClick={onClose} aria-label="Fechar" className="w-11 h-11 flex items-center justify-center text-muted">
              <IconClose size={16} />
            </button>
          </div>
        </div>

        <div className="flex gap-2 px-5 pb-2" role="group" aria-label="Filtro">
          {[
            ["todas", "Todos"],
            ["nao", naoLidos ? `Não lidos · ${naoLidos}` : "Não lidos"],
          ].map(([v, r]) => (
            <button key={v} aria-pressed={filtro === v} onClick={() => setFiltro(v)} className={`min-h-[36px] px-3.5 rounded-[12px] text-[0.75rem] font-bold ${filtro === v ? "bg-ink text-bg" : "bg-surface2 text-muted"}`}>
              {r}
            </button>
          ))}
        </div>

        <div className="overflow-y-auto overscroll-contain px-2 pb-2 flex-1 min-h-[120px]">
          {loading && !itens.length ? (
            <div className="px-3 py-8 text-center text-[0.8125rem] text-muted">Carregando…</div>
          ) : !grupos.length ? (
            <div className="px-3 py-10 text-center">
              <IconBell size={26} className="mx-auto text-muted" />
              <div className="font-bold text-[0.9375rem] mt-2">{filtro === "nao" ? "Nada novo por aqui" : "Nenhum aviso ainda"}</div>
              <div className="text-[0.8125rem] text-muted mt-1">{papel === "aluno" ? "Quando seu personal mandar algo, aparece aqui e no celular." : "O que seus alunos fizerem e esperar resposta aparece aqui."}</div>
            </div>
          ) : (
            grupos.map(([nome, itensDoGrupo]) => (
              <section key={nome} aria-label={nome}>
                <div className="text-[0.6875rem] font-extrabold tracking-wider uppercase text-muted px-3 pt-2 pb-1">{nome}</div>
                {itensDoGrupo.map((n) => {
                  const m = metaAviso(n.tipo);
                  const Icone = m.icone;
                  return (
                    <button key={n.id} onClick={() => abrir(n)} className={`w-full text-left flex gap-3 px-3 py-2.5 rounded-[14px] items-start ${n.lido ? "" : "bg-greenDim"}`}>
                      <span className="w-10 h-10 rounded-[14px] bg-surface2 text-greenText flex items-center justify-center flex-shrink-0">
                        <Icone size={19} />
                      </span>
                      <span className="flex-1 min-w-0">
                        <span className="flex items-baseline justify-between gap-2">
                          <span className="text-[0.6875rem] font-extrabold tracking-wide uppercase text-greenText">{m.rotulo}</span>
                          <span className="text-[0.6875rem] text-muted flex-shrink-0">{quando(n.enviadoEm)}</span>
                        </span>
                        <span className={`block text-[0.875rem] leading-snug mt-0.5 ${n.lido ? "font-semibold" : "font-bold"}`}>{n.titulo}</span>
                        {n.corpo && <span className="block text-[0.78125rem] text-muted leading-snug mt-0.5 line-clamp-2">{n.corpo}</span>}
                        <span className="inline-flex items-center gap-0.5 text-[0.75rem] font-bold text-greenText mt-1.5">
                          {m.acao}
                          <IconChevronRight size={12} />
                        </span>
                      </span>
                      {!n.lido && <span aria-label="Não lido" className="w-2 h-2 rounded-[12px] bg-green flex-shrink-0 mt-1.5" />}
                    </button>
                  );
                })}
              </section>
            ))
          )}
        </div>

        <button onClick={() => { onClose(); navigate(papel === "aluno" ? "/aluno/avisos" : "/treinador/caixa"); }} className="min-h-[48px] border-t border-line text-[0.8125rem] font-bold text-muted">
          {papel === "aluno" ? "Ver todos os avisos" : "Abrir caixa de entrada"}
        </button>
      </div>
    </div>,
    document.body
  );
}
