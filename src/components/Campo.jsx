import React, { createContext, useContext, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useLocation } from "react-router-dom";

// Padrão Foco: o topo de cada tela é um CAMPO na cor do personal, com curvas de nível sutis (o "relevo"), e o conteúdo
// sobe numa FOLHA por cima. As telas põem o título (ou a frase do dia) no campo com <NoCampo>; fora do layout, o
// conteúdo cai no lugar normal da página.

const CampoCtx = createContext(null);
const useAlvoCampo = () => useContext(CampoCtx);

// Telas de Início (saudação no topo) não levam o título na barra; todas as outras põem o título ao lado da marca.
export const ehInicio = (pathname) => pathname === "/aluno" || pathname === "/treinador" || pathname === "/admin";
// A barra do topo registra aqui o lugar onde o título da tela aparece (ao lado da marca, sem uma linha só para ele).
export const useRegistroTitulo = () => useContext(CampoCtx)?.setAlvoTitulo;

// Mistura de ondas (sem biblioteca): o mesmo "semente" gera sempre o mesmo relevo.
function relevo(seed, w, h) {
  const nx = 46;
  const ny = Math.max(10, Math.round((46 * h) / w));
  const cw = w / nx;
  const ch = h / ny;
  const f = (x, y) => {
    const u = (x / w) * 6.283;
    const v = (y / h) * 6.283;
    return Math.sin(u * 1.1 + seed) + 0.9 * Math.sin(v * 1.6 + seed * 2.1) + 0.8 * Math.sin((u + v) * 0.9 + seed * 0.7) + 0.5 * Math.sin(u * 2.1 - v * 1.4 + seed * 1.3);
  };
  const V = [];
  for (let j = 0; j <= ny; j++) {
    V.push([]);
    for (let i = 0; i <= nx; i++) V[j].push(f(i * cw, j * ch));
  }
  const SEG = { 1: ["b", "l"], 2: ["b", "r"], 3: ["l", "r"], 4: ["t", "r"], 5: ["t", "l", "r", "b"], 6: ["t", "b"], 7: ["t", "l"], 8: ["t", "l"], 9: ["t", "b"], 10: ["t", "r", "b", "l"], 11: ["t", "r"], 12: ["l", "r"], 13: ["r", "b"], 14: ["l", "b"] };
  let d = "";
  for (let L = -2.6; L <= 2.6; L += 0.42) {
    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++) {
        const a = V[j][i];
        const b = V[j][i + 1];
        const c = V[j + 1][i + 1];
        const dd = V[j + 1][i];
        const k = (a > L ? 8 : 0) | (b > L ? 4 : 0) | (c > L ? 2 : 0) | (dd > L ? 1 : 0);
        if (k === 0 || k === 15) continue;
        const x = i * cw;
        const y = j * ch;
        const P = { t: [x + ((L - a) / (b - a)) * cw, y], r: [x + cw, y + ((L - b) / (c - b)) * ch], b: [x + ((L - dd) / (c - dd)) * cw, y + ch], l: [x, y + ((L - a) / (dd - a)) * ch] };
        const S = SEG[k];
        for (let s = 0; s < S.length; s += 2) {
          const p = P[S[s]];
          const q = P[S[s + 1]];
          d += `M${p[0].toFixed(1)} ${p[1].toFixed(1)}L${q[0].toFixed(1)} ${q[1].toFixed(1)}`;
        }
      }
    }
  }
  return d;
}

const CACHE = new Map();
function caminho(seed, w, h) {
  const chave = `${seed}|${w}|${h}`;
  if (!CACHE.has(chave)) CACHE.set(chave, relevo(seed, w, h));
  return CACHE.get(chave);
}

// Curvas de nível como fundo do elemento pai (que precisa ser `relative` e `overflow-hidden`).
export function Contornos({ seed = 3, w = 420, h = 260, className = "", style }) {
  const d = useMemo(() => caminho(seed, w, h), [seed, w, h]);
  return (
    <svg className={`contornos ${className}`} style={style} viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <path d={d} />
    </svg>
  );
}

// Faixa de cor do topo: recebe o menu da conta e, por baixo, o que cada tela puser com <NoCampo>.
function Campo({ children, setAlvo, seed = 3 }) {
  return (
    <div className="campo">
      <Contornos seed={seed} w={420} h={300} />
      {children}
      <div ref={setAlvo} className="campo-slot" />
    </div>
  );
}

// Estrutura de tela: campo (com o `topo` dentro) e, por cima dele, a folha com o conteúdo.
export function CampoLayout({ topo, children, seed = 3, className = "" }) {
  const [alvo, setAlvo] = useState(null);
  const [alvoTitulo, setAlvoTitulo] = useState(null);
  const valor = useMemo(() => ({ alvo, alvoTitulo, setAlvoTitulo }), [alvo, alvoTitulo]);
  return (
    <CampoCtx.Provider value={valor}>
      <Campo setAlvo={setAlvo} seed={seed}>{topo}</Campo>
      <Folha className={className}>{children}</Folha>
    </CampoCtx.Provider>
  );
}

// Põe o conteúdo dentro do campo da tela. Sem campo (tela fora do layout), cai no lugar normal.
export function NoCampo({ children }) {
  const ctx = useAlvoCampo();
  if (!ctx) return <>{children}</>;
  if (!ctx.alvo) return null;
  return createPortal(children, ctx.alvo);
}

// Título de tela: vai para o campo, na tipografia condensada em caixa-alta.
// Por padrão o título fica na barra do topo, ao lado da marca (uma linha a menos); `grande` o deixa no campo, em destaque.
export function Titulo({ children, className = "", grande = false, ...rest }) {
  const ctx = useAlvoCampo();
  const { pathname } = useLocation();
  const h1 = <h1 className={`font-display ${className}`} {...rest}>{children}</h1>;
  if (ctx && !grande && !ehInicio(pathname)) return ctx.alvoTitulo ? createPortal(h1, ctx.alvoTitulo) : null;
  return <NoCampo>{h1}</NoCampo>;
}

// Folha: onde mora o conteúdo da tela, subindo sobre o campo.
function Folha({ children, className = "" }) {
  return <div className={`folha ${className}`}>{children}</div>;
}

// Abas sublinhadas no campo (logo abaixo do título): `abas` = [[valor, rótulo], ...].
export function AbasCampo({ abas, valor, onChange, rotulo = "Seções" }) {
  return (
    <NoCampo>
      <div role="tablist" aria-label={rotulo} className="abas-campo mt-2">
        {abas.map(([v, r]) => (
          <button key={v} type="button" role="tab" aria-selected={valor === v} onClick={() => onChange(v)}>
            {r}
          </button>
        ))}
      </div>
    </NoCampo>
  );
}
