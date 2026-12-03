import React, { useEffect } from "react";
import { IconLoader, IconClose } from "../icons";

// Modal de baixo para cima: fecha com Escape ou clicando fora, e é anunciado
// como diálogo para leitores de tela.
export function Sheet({ title, onClose, children }) {
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    // Com a folha aberta, a página de trás não rola.
    const overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflowAnterior;
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 bg-black/70 z-50 flex items-end justify-center" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="w-full max-w-[420px] bg-surface rounded-t-3xl p-5 pb-[calc(2rem+env(safe-area-inset-bottom))] sheet-enter max-h-[90vh] overflow-y-auto overscroll-contain"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <div className="font-bold text-[0.9375rem]">{title}</div>
          <button onClick={onClose} aria-label="Fechar" className="p-1">
            <IconClose size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export const inputCls =
  "w-full bg-[#0C0F0C] border border-line rounded-xl px-3.5 py-3 text-ink text-[0.8125rem] outline-none focus:border-green";

export function Logo({ size = 28 }) {
  return (
    <div className="flex items-center gap-2 font-display font-bold text-ink" style={{ fontSize: size * 0.5 }}>
      <span className="inline-block rounded-full bg-green shadow-glow" style={{ width: size * 0.32, height: size * 0.32 }} />
      Foco
    </div>
  );
}

export function ProgressRing({ pct = 0, size = 104, stroke = 9, color = "#31E17A", track = "#181C17", children }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c - (Math.min(100, Math.max(0, pct)) / 100) * c;
  return (
    <div className="relative flex-shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 1s cubic-bezier(.16,.9,.3,1)", filter: `drop-shadow(0 0 6px ${color}88)` }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">{children}</div>
    </div>
  );
}

export function SectionLabel({ children }) {
  return <div className="text-[0.75rem] font-bold tracking-wider uppercase text-muted mt-6 mb-2.5">{children}</div>;
}

export function Badge({ children, color = "#31E17A", bg = "rgba(49,225,122,0.14)" }) {
  return (
    <span className="text-[0.75rem] font-extrabold px-2 py-1 rounded-full" style={{ color, background: bg }}>
      {children}
    </span>
  );
}

export function Card({ children, dark = true, featured = false, className = "", ...rest }) {
  return (
    <div
      className={`rounded-2xl border p-4 ${featured ? "border-green shadow-glow" : "border-line"} ${className}`}
      style={{ background: dark ? "#0C0F0C" : "#fff" }}
      {...rest}
    >
      {children}
    </div>
  );
}

export function PrimaryButton({ children, className = "", ...rest }) {
  return (
    <button
      className={`w-full mt-2 bg-green text-[#04140A] font-extrabold text-[0.8125rem] py-3.5 rounded-2xl shadow-glow active:scale-[0.97] transition-transform disabled:opacity-50 flex items-center justify-center gap-2 ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

export function OutlineButton({ children, className = "", ...rest }) {
  return (
    <button
      className={`w-full mt-2 bg-transparent border-[1.5px] border-line text-ink font-bold text-[0.8125rem] py-3 rounded-2xl active:scale-[0.97] transition-transform flex items-center justify-center gap-2 ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

export function EmptyState({ icon: Icon, title, description }) {
  return (
    <div className="bg-surface border border-dashed border-line rounded-2xl p-7 text-center">
      {Icon && (
        <div className="w-11 h-11 rounded-full bg-greenDim text-green flex items-center justify-center mx-auto mb-3">
          <Icon size={20} />
        </div>
      )}
      <div className="font-bold text-sm mb-1.5">{title}</div>
      <div className="text-xs text-muted leading-relaxed">{description}</div>
    </div>
  );
}

// Mostrado quando a API falha — no lugar do EmptyState, que fazia um erro
// parecer "ainda não há nada cadastrado".
export function ErrorState({ message, onRetry }) {
  return (
    <div role="alert" className="bg-surface border border-coral/40 rounded-2xl p-6 text-center mt-4">
      <div className="font-bold text-sm mb-1.5 text-coral">Não foi possível carregar</div>
      <div className="text-xs text-muted leading-relaxed">{message || "Verifique sua conexão e tente de novo."}</div>
      {onRetry && (
        <button onClick={onRetry} className="mt-4 text-[0.75rem] font-bold text-green border border-green rounded-full px-4 py-2">
          Tentar de novo
        </button>
      )}
    </div>
  );
}

export function Avatar({ initials, size = 36, color = "#31E17A" }) {
  return (
    <div
      className="rounded-full border flex items-center justify-center font-extrabold flex-shrink-0"
      style={{ width: size, height: size, fontSize: size * 0.36, background: `${color}22`, borderColor: color, color }}
    >
      {initials}
    </div>
  );
}

export function Spinner({ size = 20, color = "currentColor" }) {
  return <IconLoader size={size} color={color} />;
}

// Botão dedicado por função — base do hub estilo Netflix/Strava: cada
// função principal (Treinos, Comunidade, Financeiro...) ganha seu próprio
// tile grande e distinto, em vez de ficar escondida num menu genérico.
export function FeatureTile({ icon: Icon, label, sublabel, onClick, accent = "#31E17A", badge }) {
  return (
    <button
      onClick={onClick}
      className="relative flex flex-col items-start gap-2.5 rounded-2xl border border-line p-4 text-left active:scale-[0.97] transition-transform"
      style={{ background: "#0C0F0C" }}
    >
      {badge != null && badge > 0 && (
        <span className="absolute top-3 right-3 bg-green text-[#04140A] text-[0.75rem] font-extrabold rounded-full min-w-[18px] h-[18px] px-1 flex items-center justify-center">
          {badge}
        </span>
      )}
      <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: `${accent}1E`, color: accent }}>
        <Icon size={20} />
      </div>
      <div>
        <div className="font-bold text-[0.78125rem] leading-tight">{label}</div>
        {sublabel && <div className="text-[0.75rem] text-muted mt-0.5">{sublabel}</div>}
      </div>
    </button>
  );
}

export function FeatureGrid({ children, cols = 2 }) {
  return <div className={`grid gap-2.5 ${cols === 3 ? "grid-cols-3" : "grid-cols-2"}`}>{children}</div>;
}

// Esqueleto de lista: mostra o formato do conteúdo enquanto carrega (em vez de um spinner solto).
export function ListaSkeleton({ linhas = 3 }) {
  return (
    <div className="space-y-2.5 mt-4" role="status" aria-label="Carregando">
      {Array.from({ length: linhas }, (_, i) => (
        <div key={i} className="rounded-2xl border border-line p-4 animate-pulse" style={{ background: "#0C0F0C" }}>
          <div className="h-3 w-1/2 rounded bg-surface2" />
          <div className="h-2.5 w-3/4 rounded bg-surface2 mt-3" />
        </div>
      ))}
    </div>
  );
}
