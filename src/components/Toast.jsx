import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { IconCheck } from "../icons";
import { vibrarSucesso } from "../lib/movimento";

// Aviso rápido no rodapé. Usado para dizer o que aconteceu quando uma ação
// falha (antes o botão só voltava ao normal e nada era mostrado).
const ToastContext = createContext(() => {});

// Tempo da saída animada (ver .toast-sai em index.css).
const SAIDA_MS = 180;

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);
  const timer = useRef(null);
  const saida = useRef(null);

  // O aviso não some de uma vez: sai com a animação e só então é retirado da tela.
  const esconder = useCallback(() => {
    clearTimeout(timer.current);
    clearTimeout(saida.current);
    setToast((t) => (t ? { ...t, saindo: true } : t));
    saida.current = setTimeout(() => setToast(null), SAIDA_MS);
  }, []);
  useEffect(() => () => { clearTimeout(timer.current); clearTimeout(saida.current); }, []);

  // Tipos: "error" (padrão), "ok" (confirmação discreta) e "feito" (o fim de uma tarefa que importa, como atribuir um treino ou
  // registrar uma cobrança: o selo de check dá um pop e o aparelho vibra de leve). Reserve o "feito" para esses momentos.
  // `acao` ({ rotulo, onClick }) põe um botão no aviso: "Abrir" num aviso que chegou com o app aberto, ou "Desfazer"
  // numa ação que se refaz sem pedir confirmação antes (o aviso fica 7 s para dar tempo de tocar).
  const show = useCallback((message, type = "error", acao = null) => {
    clearTimeout(timer.current);
    clearTimeout(saida.current);
    setToast({ message, type, acao, id: Date.now(), saindo: false });
    if (type === "feito") vibrarSucesso();
    timer.current = setTimeout(esconder, acao ? 7000 : type === "error" ? 5000 : type === "feito" ? 3500 : 2500);
  }, [esconder]);
  // Quem abre uma folha por cima do aviso (ex.: a confirmação de descartar) pode tirá-lo: toast.esconder().
  show.esconder = esconder;

  return (
    <ToastContext.Provider value={show}>
      {children}
      {toast && (
        <div
          key={toast.id}
          role={toast.type === "error" ? "alert" : "status"}
          className={`fixed left-1/2 -translate-x-1/2 bottom-24 z-[60] w-[calc(100%-36px)] max-w-[380px] rounded-cartao border px-4 py-3 text-legenda font-semibold ${toast.saindo ? "toast-sai" : "toast-entra"}`}
          style={
            toast.type === "error"
              ? { background: "rgb(var(--cor-superficie-2))", borderColor: "rgb(var(--cor-erro))", color: "rgb(var(--cor-vermelho-texto))" }
              : { background: "rgb(var(--cor-superficie-2))", borderColor: "rgb(var(--cor-marca))", color: "rgb(var(--cor-marca-texto))" }
          }
        >
          <div className="flex items-center gap-3">
            {toast.type === "feito" && (
              <span className="selo-pop flex-shrink-0 w-7 h-7 rounded-full bg-marca flex items-center justify-center" aria-hidden="true">
                <IconCheck size={15} color="rgb(var(--cor-on-marca))" />
              </span>
            )}
            <span className="flex-1">{toast.message}</span>
            {toast.acao && (
              <button
                onClick={() => {
                  esconder();
                  toast.acao.onClick();
                }}
                className="flex-shrink-0 min-h-[40px] px-3 rounded-controle bg-marca text-sobre-marca font-extrabold"
              >
                {toast.acao.rotulo}
              </button>
            )}
          </div>
        </div>
      )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
