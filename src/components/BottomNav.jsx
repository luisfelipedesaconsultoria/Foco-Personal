import React, { useEffect, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { IconPlus } from "../icons";

// Campo de texto (ou lista) em foco: no celular o teclado está aberto.
const ehCampo = (el) => !!el && (el.isContentEditable || (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) && !["checkbox", "radio", "button", "submit", "range", "file", "color"].includes(el.type)));
const celular = () => typeof window !== "undefined" && window.matchMedia && window.matchMedia("(pointer: coarse)").matches;

// No iPhone, depois que o teclado fecha o navegador às vezes deixa a janela visível deslocada: o menu fixo ficava "boiando" no
// meio da tela. Enquanto um campo está em foco o menu se esconde (o teclado cobre o fim da tela de qualquer jeito) e, ao sair do
// campo, a janela é reassentada, para o menu voltar para o pé da tela.
function useMenuSobTeclado() {
  const [teclado, setTeclado] = useState(false);
  useEffect(() => {
    if (!celular()) return undefined;
    let t;
    const reassentar = () => {
      const vv = window.visualViewport;
      if (!vv || vv.offsetTop > 0 || vv.pageTop !== window.scrollY) window.scrollTo(window.scrollX, window.scrollY);
    };
    const entrou = (e) => {
      clearTimeout(t);
      if (ehCampo(e.target)) setTeclado(true);
    };
    const saiu = () => {
      clearTimeout(t);
      t = setTimeout(() => {
        if (ehCampo(document.activeElement)) return;
        setTeclado(false);
        reassentar();
      }, 160);
    };
    document.addEventListener("focusin", entrou);
    document.addEventListener("focusout", saiu);
    const vv = window.visualViewport;
    if (vv) vv.addEventListener("resize", saiu);
    return () => {
      clearTimeout(t);
      document.removeEventListener("focusin", entrou);
      document.removeEventListener("focusout", saiu);
      if (vv) vv.removeEventListener("resize", saiu);
    };
  }, []);
  return teclado;
}

// Menu inferior: o item ativo ganha a cor da marca e um traço no topo (sem bloco de fundo) e cada alvo de toque tem
// pelo menos 56 px de altura.
// `centro` ({ rotulo, onClick }) põe o botão de ações rápidas no meio da barra, com 2 itens de cada lado.
export default function BottomNav({ items, className = "", centro }) {
  const { pathname } = useLocation();
  const metade = Math.ceil(items.length / 2);
  const esquerda = centro ? items.slice(0, metade) : items;
  const direita = centro ? items.slice(metade) : [];
  // `tambem`: outras telas que pertencem a este menu (ex.: Treinos fica dentro de Alunos).
  // Resposta imediata ao toque: o item já fica marcado antes de a tela nova abrir (a troca de tela pode levar um instante).
  const [tocado, setTocado] = useState(null);
  const teclado = useMenuSobTeclado();
  useEffect(() => setTocado(null), [pathname]);
  const renderItem = ({ to, icon: Icon, label, end, badge, tambem }) => (
    <NavLink
      key={to}
      to={to}
      end={end}
      onPointerDown={() => setTocado(to)}
      className={({ isActive }) => `relative flex-1 min-w-0 flex flex-col items-center justify-center gap-1 min-h-[56px] pt-1 text-[0.6875rem] font-extrabold select-none [touch-action:manipulation] active:opacity-70 ${(tocado ? tocado === to : isActive || (tambem || []).some((p) => pathname.startsWith(p))) ? "text-ink" : "text-muted"}`}
    >
      {({ isActive: ativoPadrao }) => {
        const isActive = tocado ? tocado === to : ativoPadrao || (tambem || []).some((p) => pathname.startsWith(p));
        return (
        <>
          <span className="relative flex items-center justify-center h-7">
            <Icon size={24} duo={isActive} />
            {badge > 0 && <span key={badge} className="selo-pop absolute -top-0.5 -right-2.5 min-w-[17px] h-[17px] px-1 rounded-[5px] bg-coral text-[0.6875rem] font-extrabold flex items-center justify-center" style={{ color: "rgb(var(--c-bg))" }}>{badge > 9 ? "9+" : badge}</span>}
          </span>
          <span className="leading-none truncate max-w-full" data-ativo={isActive ? "1" : undefined}>{label}</span>
        </>
        );
      }}
    </NavLink>
  );
  return (
    <nav
      aria-label="Menu principal"
      data-teclado={teclado ? "1" : undefined}
      className={`nao-imprimir fixed bottom-0 inset-x-0 mx-auto w-full max-w-[420px] bg-surface border-t border-line z-40 items-center px-1.5 pb-[env(safe-area-inset-bottom)] ${teclado ? "hidden" : "flex"} ${className}`}
    >
      {esquerda.map(renderItem)}
      {centro && (
        <button onClick={centro.onClick} aria-label={centro.rotulo || "Ações rápidas"} aria-haspopup="dialog" className="btn-mais relative mx-1.5 w-[52px] h-[46px] rounded-[14px] bg-green text-onGreen flex items-center justify-center flex-shrink-0">
          <IconPlus size={24} strokeWidth={2.4} />
          {centro.indicador && <span className="ponto-ao-vivo absolute -top-1 -right-1 ring-2 ring-surface" aria-label="Aula ao vivo no ar" />}
        </button>
      )}
      {direita.map(renderItem)}
    </nav>
  );
}
