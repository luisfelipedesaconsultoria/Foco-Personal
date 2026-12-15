import React, { createContext, useCallback, useContext, useRef, useState } from "react";

// Aviso rápido no rodapé. Usado para dizer o que aconteceu quando uma ação
// falha (antes o botão só voltava ao normal e nada era mostrado).
const ToastContext = createContext(() => {});

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);
  const timer = useRef(null);

  // `acao` ({ rotulo, onClick }) põe um botão no aviso, por exemplo "Abrir" num aviso que chegou com o app aberto.
  const show = useCallback((message, type = "error", acao = null) => {
    clearTimeout(timer.current);
    setToast({ message, type, acao, id: Date.now() });
    timer.current = setTimeout(() => setToast(null), acao ? 7000 : type === "error" ? 5000 : 2500);
  }, []);

  return (
    <ToastContext.Provider value={show}>
      {children}
      {toast && (
        <div
          key={toast.id}
          role={toast.type === "error" ? "alert" : "status"}
          className="fixed left-1/2 -translate-x-1/2 bottom-24 z-[60] w-[calc(100%-36px)] max-w-[380px] rounded-[14px] border px-4 py-3 text-[0.78125rem] font-semibold sheet-enter"
          style={
            toast.type === "error"
              ? { background: "rgb(var(--c-surface2))", borderColor: "#FF7A45", color: "#FFB89A" }
              : { background: "rgb(var(--c-surface2))", borderColor: "rgb(var(--c-marca))", color: "rgb(var(--c-marca-texto))" }
          }
        >
          <div className="flex items-center gap-3">
            <span className="flex-1">{toast.message}</span>
            {toast.acao && (
              <button
                onClick={() => {
                  setToast(null);
                  toast.acao.onClick();
                }}
                className="flex-shrink-0 min-h-[40px] px-3 rounded-[12px] bg-green text-onGreen font-extrabold"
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
