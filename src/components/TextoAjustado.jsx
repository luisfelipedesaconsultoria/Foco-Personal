import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

// Texto que sempre cabe inteiro, sem reticências ("..."): a fonte diminui até caber e, se mesmo assim ficar pequena demais,
// troca para a próxima forma mais curta da lista (sigla, só o primeiro nome...). `textos` vai da forma completa à mais curta.
//  - max/min: maior fonte desejada e menor fonte aceita antes de partir para a próxima forma;
//  - quebrar: sem forma que caiba na fonte mínima, em vez de cortar o texto ele passa para a linha de baixo (títulos).
// O elemento ocupa a largura toda do espaço onde está (o pai precisa ter largura própria: flex-1 min-w-0, grade, bloco).

let tela = null;
const larguraBase = (texto, fonte) => {
  tela = tela || document.createElement("canvas");
  const c = tela.getContext("2d");
  c.font = fonte;
  return c.measureText(texto).width;
};

// "Maria da Silva Santos" -> ["Maria da Silva Santos", "Maria Santos", "Maria S.", "Maria", "M. S.", "M."]
export function variantesDoNome(nome) {
  const limpo = String(nome || "").trim().replace(/\s+/g, " ");
  if (!limpo) return ["—"];
  const partes = limpo.split(" ");
  const primeiro = partes[0];
  const ultimo = partes.length > 1 ? partes[partes.length - 1] : null;
  const lista = [limpo];
  if (partes.length > 2) lista.push(`${primeiro} ${ultimo}`);
  if (ultimo) lista.push(`${primeiro} ${ultimo[0].toUpperCase()}.`);
  lista.push(primeiro);
  lista.push(ultimo ? `${primeiro[0].toUpperCase()}. ${ultimo[0].toUpperCase()}.` : `${primeiro.slice(0, 3)}.`);
  return [...new Set(lista)];
}

// Aceita tamanhos em px (número) ou em rem ("0.8125rem"); qualquer outra coisa vira o padrão.
const emPx = (v, padrao) => {
  if (typeof v === "number") return v;
  const n = parseFloat(v);
  return Number.isFinite(n) ? (String(v).endsWith("rem") ? n * 16 : n) : padrao;
};

export default function TextoAjustado({ textos, max: maxBruto = 16, min = 10, piso = 8, quebrar = false, className = "", style, titulo }) {
  const max = emPx(maxBruto, 16);
  const lista = (Array.isArray(textos) ? textos : [textos]).map((t) => String(t ?? ""));
  const ref = useRef(null);
  const [res, setRes] = useState({ i: 0, tam: min, quebra: false });
  const chave = lista.join("\u0001");

  const calcular = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const w = el.getBoundingClientRect().width;
    if (w <= 0) return;
    const cs = getComputedStyle(el);
    const fonte = `${cs.fontStyle === "italic" ? "italic " : ""}${cs.fontWeight} 100px ${cs.fontFamily}`;
    const tracking = parseFloat(cs.letterSpacing) || 0; // px na fonte atual
    const fonteAtual = parseFloat(cs.fontSize) || 16;
    const textos_ = chave.split("\u0001");
    let escolha = null;
    for (let i = 0; i < textos_.length; i++) {
      const largura100 = larguraBase(textos_[i], fonte) + (tracking / fonteAtual) * 100 * textos_[i].length;
      const tam = Math.min(max, ((w * 0.985 - 0.5) / Math.max(1, largura100)) * 100);
      escolha = { i, tam, quebra: false };
      if (tam >= min) break;
    }
    if (escolha.tam < min) {
      // Nenhuma forma coube na fonte mínima: a mais curta usa o que couber (até o piso); sem caber, quebra a linha ou fica no piso.
      if (quebrar) escolha = { i: 0, tam: min, quebra: true };
      else escolha = { ...escolha, tam: Math.max(piso, escolha.tam) };
    }
    const tam = Math.round(escolha.tam * 10) / 10;
    setRes((r) => (r.i === escolha.i && r.tam === tam && r.quebra === escolha.quebra ? r : { i: escolha.i, tam, quebra: escolha.quebra }));
  }, [chave, max, min, piso, quebrar]);

  useLayoutEffect(calcular, [calcular]);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(calcular);
    ro.observe(el);
    // A fonte do app pode terminar de carregar depois: mede de novo.
    document.fonts?.ready?.then(calcular).catch(() => {});
    return () => ro.disconnect();
  }, [calcular]);

  return (
    <span
      ref={ref}
      title={titulo}
      className={className}
      style={{ ...style, display: "block", fontSize: res.tam, lineHeight: 1.15, whiteSpace: res.quebra ? "normal" : "nowrap", overflow: res.quebra ? "visible" : "hidden", textOverflow: "clip" }}
    >
      {lista[Math.min(res.i, lista.length - 1)]}
    </span>
  );
}
