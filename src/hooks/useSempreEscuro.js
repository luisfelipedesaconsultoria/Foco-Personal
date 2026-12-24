import { useEffect } from "react";
import { aplicarMarca, aplicarTema, marcaEmUso } from "../lib/tema";

// Sessão de treino, aula ao vivo e telão são sempre escuros, nos dois temas: lê-se de longe, com o celular apoiado e luz forte
// em volta. Ao sair, volta o tema que a pessoa escolheu (a cor de marca é recalculada nos dois sentidos).
// Telas escuras aninhadas (aula e telão) contam juntas: o tema só volta quando a última sai.
let usos = 0;

export function useSempreEscuro() {
  useEffect(() => {
    usos += 1;
    const raiz = document.documentElement;
    if (raiz.getAttribute("data-tema") !== "escuro") {
      raiz.setAttribute("data-tema", "escuro");
      document.querySelector('meta[name="theme-color"]')?.setAttribute("content", "#0F0F0E");
      aplicarMarca(marcaEmUso());
    }
    return () => {
      usos -= 1;
      if (usos === 0) aplicarTema();
    };
  }, []);
}
