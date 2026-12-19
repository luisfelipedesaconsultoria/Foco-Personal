import React, { useLayoutEffect, useState } from "react";
import { DURACAO_CONTAGEM_MS, valorNaContagem } from "../lib/contagem";

const reduzMovimento = () => typeof window !== "undefined" && window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// O número sobe de 0 até `para` quando `ativo` vira verdadeiro (ex.: o treino foi salvo): o fim de uma tarefa ganha cena.
// Fora de `ativo`, ou para quem pede menos movimento no aparelho, mostra o valor direto. `formato` recebe o número do instante.
export default function Contagem({ para, ativo = true, formato = (n) => String(n), duracao = DURACAO_CONTAGEM_MS }) {
  const [v, setV] = useState(para);
  useLayoutEffect(() => {
    const n = Number(para);
    if (!ativo || reduzMovimento() || !Number.isFinite(n) || n === 0) {
      setV(para);
      return undefined;
    }
    let quadro;
    const inicio = performance.now();
    setV(0);
    const passo = (agora) => {
      const t = agora - inicio;
      setV(valorNaContagem(n, t, duracao));
      if (t < duracao) quadro = requestAnimationFrame(passo);
    };
    quadro = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(quadro);
  }, [para, ativo, duracao]);
  return <>{formato(v)}</>;
}
