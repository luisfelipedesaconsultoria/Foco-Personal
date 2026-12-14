import { useLayoutEffect, useRef, useState } from "react";

// Tamanho real (em pixels) de uma caixa que ocupa o espaço que sobra na tela. Quem a usa ajusta o próprio tamanho a ele,
// para que tudo caiba sem rolagem. A caixa precisa ter altura própria (flex-1 min-h-0 ou fixa), não depender do conteúdo.
export default function useCaixa() {
  const ref = useRef(null);
  const [tam, setTam] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const ler = () =>
      setTam((t) => {
        const r = el.getBoundingClientRect();
        const w = Math.floor(r.width);
        const h = Math.floor(r.height);
        return t.w === w && t.h === h ? t : { w, h };
      });
    ler();
    const ro = new ResizeObserver(ler);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, tam];
}
