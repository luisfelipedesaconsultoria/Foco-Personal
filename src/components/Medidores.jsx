import React from "react";

// Medidores do Padrão Foco: em blocos, com sentido. Um segmento por unidade da meta (um treino, 10 minutos de cardio),
// pontas retas, sem brilho. Sem meta definida não desenha nada (nada de anel vazio decorativo).

const GRAUS = Math.PI / 180;
const ponto = (cx, cy, r, graus) => [cx + r * Math.cos(graus * GRAUS), cy + r * Math.sin(graus * GRAUS)];

// Arco de 270° dividido em `total` segmentos; os `feitos` primeiros acendem. No centro vai o que a tela quiser.
export function ArcoSegmentado({ total = 3, feitos = 0, size = 104, espessura = 11, cor = "rgb(var(--cor-marca))", children, rotulo }) {
  const n = Math.min(14, Math.max(1, Math.round(total)));
  const cx = size / 2;
  const r = (size - espessura) / 2;
  const inicio = 135;
  const varredura = 270;
  const folga = n > 1 ? 7 : 0;
  const passo = varredura / n;
  const segmentos = Array.from({ length: n }, (_, i) => {
    const a0 = inicio + i * passo + folga / 2;
    const a1 = inicio + (i + 1) * passo - folga / 2;
    const [x0, y0] = ponto(cx, cx, r, a0);
    const [x1, y1] = ponto(cx, cx, r, a1);
    return { d: `M${x0.toFixed(2)} ${y0.toFixed(2)}A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`, on: i < feitos };
  });
  return (
    <div className="relative flex-shrink-0" style={{ width: size, height: size }} role="img" aria-label={rotulo}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        {segmentos.map((s, i) => (
          <path key={i} d={s.d} fill="none" strokeWidth={espessura} strokeLinecap="butt" stroke={s.on ? cor : "rgb(var(--cor-texto) / 0.12)"} />
        ))}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">{children}</div>
    </div>
  );
}

// Barra em blocos: `total` blocos, os `feitos` primeiros acesos.
export function Blocos({ total = 10, feitos = 0, className = "", rotulo }) {
  const n = Math.min(30, Math.max(1, Math.round(total)));
  return (
    <div className={`blocos ${className}`} role="img" aria-label={rotulo}>
      {Array.from({ length: n }, (_, i) => (
        <i key={i} className={i < feitos ? "on" : ""} />
      ))}
    </div>
  );
}
