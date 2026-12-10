import React, { useEffect, useMemo, useRef, useState } from "react";
import { IconLoader, IconClose } from "../icons";
import { suave } from "../lib/tema";

// Trava a rolagem da página enquanto há folha aberta. Com duas folhas ao mesmo tempo (ou uma abrindo enquanto outra fecha),
// guardar e devolver o valor anterior deixava a página presa sem rolar; por isso é um contador: a última a fechar destrava.
let travasDeRolagem = 0;
function travarRolagem() {
  travasDeRolagem += 1;
  document.body.style.overflow = "hidden";
}
function destravarRolagem() {
  travasDeRolagem = Math.max(0, travasDeRolagem - 1);
  if (travasDeRolagem === 0) document.body.style.overflow = "";
}

// Modal de baixo para cima: fecha com Escape ou clicando fora, e é anunciado
// como diálogo para leitores de tela.
export function Sheet({ title, onClose, children }) {
  const fechar = useRef(onClose);
  fechar.current = onClose;
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && fechar.current();
    document.addEventListener("keydown", onKey);
    travarRolagem();
    return () => {
      document.removeEventListener("keydown", onKey);
      destravarRolagem();
    };
  }, []);

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-[2px] z-50 flex items-end justify-center" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="w-full max-w-[420px] bg-surface rounded-t-[32px] px-5 pt-3 pb-[calc(2rem+env(safe-area-inset-bottom))] sheet-enter max-h-[90vh] overflow-y-auto overscroll-contain"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1.5 rounded-full bg-line mx-auto mb-3" aria-hidden="true" />
        <div className="flex items-center justify-between mb-4">
          <div className="font-display font-bold text-[1.0625rem]">{title}</div>
          <button onClick={onClose} aria-label="Fechar" className="w-10 h-10 -mr-2 flex items-center justify-center text-muted rounded-full">
            <IconClose size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export const inputCls =
  "w-full bg-surface2 border-2 border-line rounded-2xl px-4 py-3.5 text-ink text-[0.9375rem] outline-none placeholder:text-muted focus:border-green transition-colors";

// Rótulo de campo: sempre visível acima do campo (o placeholder some quando a pessoa digita), em um estilo só.
export const rotuloCls = "block text-[0.75rem] font-extrabold tracking-wide uppercase text-muted mb-1.5";

// Campo de formulário: rótulo em cima, o campo embaixo e, se precisar, uma dica pequena. O <label> envolve o campo,
// então tocar no rótulo foca o campo e o leitor de tela lê o nome certo. Use em popups e telas de cadastro.
export function Campo({ rotulo, dica, className = "", children }) {
  return (
    <label className={`block ${className}`}>
      <span className={rotuloCls}>{rotulo}</span>
      {children}
      {dica && <span className="block text-[0.6875rem] text-muted mt-1.5 leading-relaxed">{dica}</span>}
    </label>
  );
}

// Marca do app: a logo (círculo com as duas figuras) sobre um tile branco, igual ao ícone do app, com o
// nome ao lado. O fundo branco garante contraste nos dois temas (a logo original é transparente).
export function Logo({ size = 28, texto = true }) {
  return (
    <div className="flex items-center gap-2.5 font-display font-bold text-ink" style={{ fontSize: Math.max(12, size * 0.46) }}>
      <span className="inline-flex flex-shrink-0 items-center justify-center bg-white shadow-card" style={{ width: size, height: size, borderRadius: size * 0.26, padding: size * 0.07 }}>
        <img src="/logo.png" alt={texto ? "" : "Foco Personal"} width={size} height={size} className="w-full h-full select-none" draggable={false} />
      </span>
      {texto && <span className="uppercase tracking-[0.1em] whitespace-nowrap">Foco Personal</span>}
    </div>
  );
}

export function ProgressRing({ pct = 0, size = 104, stroke = 9, color = "rgb(var(--c-marca))", track = "rgb(var(--c-surface2))", children }) {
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
          style={{ transition: "stroke-dashoffset 1s cubic-bezier(.16,.9,.3,1)", filter: `drop-shadow(0 0 6px ${suave(color, 55)})` }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">{children}</div>
    </div>
  );
}

// Barra de progresso linear, usada em metas e níveis.
export function BarraProgresso({ pct = 0, altura = 10, cor = "rgb(var(--c-marca))", rotulo }) {
  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={rotulo}
      className="w-full rounded-full overflow-hidden bg-surface2"
      style={{ height: altura }}
    >
      <div className="h-full rounded-full transition-all duration-700" style={{ width: `${Math.min(100, Math.max(0, pct))}%`, background: cor }} />
    </div>
  );
}

export function SectionLabel({ children }) {
  return <div className="text-[0.75rem] font-extrabold tracking-wider uppercase text-muted mt-7 mb-2.5">{children}</div>;
}

export function Badge({ children, color = "rgb(var(--c-marca-texto))", bg = "rgb(var(--c-marca) / 0.14)" }) {
  return (
    <span className="text-[0.75rem] font-extrabold px-2.5 py-1 rounded-full whitespace-nowrap" style={{ color, background: bg }}>
      {children}
    </span>
  );
}

// Filtro em forma de pílula (categorias, abas curtas).
export function Chip({ ativo, children, className = "", ...rest }) {
  return (
    <button
      type="button"
      aria-pressed={!!ativo}
      className={`flex-shrink-0 min-h-[40px] px-4 rounded-full border-2 text-[0.8125rem] font-bold transition-colors ${ativo ? "bg-green border-green text-onGreen" : "border-line text-muted bg-surface"} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

export function Card({ children, dark = true, featured = false, className = "", ...rest }) {
  return (
    <div
      className={`rounded-[22px] border p-4 shadow-card ${featured ? "border-green shadow-glow" : "border-line/40"} ${className}`}
      style={{ background: dark ? "rgb(var(--c-surface))" : "rgb(var(--c-surface2))" }}
      {...rest}
    >
      {children}
    </div>
  );
}

// Botão principal: plano, na cor da marca; encolhe um pouco ao toque.
export function PrimaryButton({ children, className = "", ...rest }) {
  return (
    <button
      className={`btn-3d w-full mt-2.5 min-h-[52px] bg-green text-onGreen font-extrabold text-[0.9375rem] rounded-[18px] disabled:opacity-50 flex items-center justify-center gap-2 ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

export function OutlineButton({ children, className = "", ...rest }) {
  return (
    <button
      className={`btn-3d w-full mt-2.5 min-h-[50px] bg-surface2 text-ink font-bold text-[0.875rem] rounded-[18px] disabled:opacity-50 flex items-center justify-center gap-2 ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

export function EmptyState({ icon: Icon, title, description, acao }) {
  return (
    <div className="bg-surface border-2 border-dashed border-line rounded-[20px] p-7 text-center">
      {Icon && (
        <div className="w-14 h-14 rounded-full bg-greenDim text-greenText flex items-center justify-center mx-auto mb-3.5 ring-8 ring-greenDim/40">
          <Icon size={24} />
        </div>
      )}
      <div className="font-display font-bold text-[1rem] mb-1.5">{title}</div>
      <div className="text-[0.8125rem] text-muted leading-relaxed">{description}</div>
      {acao}
    </div>
  );
}

// Mostrado quando a API falha — no lugar do EmptyState, que fazia um erro
// parecer "ainda não há nada cadastrado".
export function ErrorState({ message, onRetry }) {
  return (
    <div role="alert" className="bg-surface border border-coral/40 rounded-[20px] p-6 text-center mt-4">
      <div className="font-bold text-sm mb-1.5 text-coral">Não foi possível carregar</div>
      <div className="text-[0.8125rem] text-muted leading-relaxed">{message || "Verifique sua conexão e tente de novo."}</div>
      {onRetry && (
        <button onClick={onRetry} className="mt-4 min-h-[44px] text-[0.8125rem] font-bold text-greenText border-2 border-green rounded-full px-5">
          Tentar de novo
        </button>
      )}
    </div>
  );
}

// Foto de perfil quando houver (src); senão as iniciais. Se a imagem falhar, volta às iniciais.
export function Avatar({ initials, size = 36, color = "rgb(var(--c-marca-texto))", src }) {
  const [falhou, setFalhou] = useState(false);
  useEffect(() => setFalhou(false), [src]);
  return (
    <div
      className="rounded-full border-2 flex items-center justify-center font-extrabold flex-shrink-0 overflow-hidden"
      style={{ width: size, height: size, fontSize: size * 0.36, background: suave(color, 14), borderColor: color, color }}
    >
      {src && !falhou ? <img src={src} alt="" className="w-full h-full object-cover" onError={() => setFalhou(true)} /> : initials}
    </div>
  );
}

export function Spinner({ size = 20, color = "currentColor" }) {
  return <IconLoader size={size} color={color} />;
}

// Atalho de função (Treinos, Financeiro...): cartão com degradê na cor da função.
export function FeatureTile({ icon: Icon, label, sublabel, onClick, accent = "rgb(var(--c-marca))", badge }) {
  return (
    <button
      onClick={onClick}
      className="relative flex flex-col items-start gap-3 rounded-[20px] border border-line p-4 text-left min-h-[112px] active:scale-[0.97] transition-transform shadow-card overflow-hidden"
      style={{ background: `linear-gradient(155deg, ${suave(accent, 20)}, rgb(var(--c-surface)) 70%)` }}
    >
      {badge != null && badge > 0 && (
        <span className="absolute top-3 right-3 bg-green text-onGreen text-[0.75rem] font-extrabold rounded-full min-w-[22px] h-[22px] px-1.5 flex items-center justify-center">
          {badge}
        </span>
      )}
      <div className="w-11 h-11 rounded-2xl flex items-center justify-center" style={{ background: suave(accent, 22), color: accent }}>
        <Icon size={22} />
      </div>
      <div>
        <div className="font-display font-bold text-[0.9375rem] leading-tight">{label}</div>
        {sublabel && <div className="text-[0.75rem] text-muted mt-0.5">{sublabel}</div>}
      </div>
    </button>
  );
}

// `amplo`: em tela grande (computador) usa mais colunas. Só o painel do treinador liga isso; o app do
// aluno fica sempre numa coluna de celular.
export function FeatureGrid({ children, cols = 2, className = "", amplo = false }) {
  return <div className={`grid gap-3 ${cols === 3 ? "grid-cols-3" : "grid-cols-2"} ${amplo ? "md:grid-cols-4" : ""} ${className}`}>{children}</div>;
}

// Cartão vertical estilo catálogo: degradê, ícone grande de fundo, título embaixo.
export function Poster({ titulo, subtitulo, icon: Icon, accent = "rgb(var(--c-marca))", selo, onClick, largura = 148, children }) {
  return (
    <button
      onClick={onClick}
      className="relative text-left rounded-[22px] border border-line overflow-hidden active:scale-[0.97] transition-transform shadow-card"
      style={{ width: largura, height: Math.round(largura * 1.32), background: `linear-gradient(165deg, ${suave(accent, 38)}, rgb(var(--c-surface)) 78%)` }}
    >
      {Icon && (
        <span className="absolute -right-3 top-6 opacity-[0.18]" style={{ color: accent }} aria-hidden="true">
          <Icon size={Math.round(largura * 0.8)} />
        </span>
      )}
      {selo && (
        <span className="absolute top-3 left-3 text-[0.75rem] font-extrabold px-2.5 py-1 rounded-full bg-surface/85 text-ink backdrop-blur">{selo}</span>
      )}
      <span className="absolute inset-x-0 bottom-0 p-3.5 bg-gradient-to-t from-surface via-surface/80 to-transparent">
        <span className="block font-display font-bold text-[0.9375rem] leading-tight line-clamp-2">{titulo}</span>
        {subtitulo && <span className="block text-[0.75rem] text-muted mt-1 line-clamp-1">{subtitulo}</span>}
        {children}
      </span>
    </button>
  );
}

// Título de seção + fileira que rola de lado.
export function Fileira({ titulo, acao, children }) {
  return (
    <section className="mt-6">
      <div className="flex items-baseline justify-between mb-2.5">
        <h2 className="font-display font-bold text-[1.0625rem]">{titulo}</h2>
        {acao}
      </div>
      <div className="fileira">{children}</div>
    </section>
  );
}

// Esqueleto de lista: mostra o formato do conteúdo enquanto carrega (em vez de um spinner solto).
export function ListaSkeleton({ linhas = 3 }) {
  return (
    <div className="space-y-2.5 mt-4" role="status" aria-label="Carregando">
      {Array.from({ length: linhas }, (_, i) => (
        <div key={i} className="rounded-[20px] border border-line p-4 animate-pulse" style={{ background: "rgb(var(--c-surface))" }}>
          <div className="h-3 w-1/2 rounded bg-surface2" />
          <div className="h-2.5 w-3/4 rounded bg-surface2 mt-3" />
        </div>
      ))}
    </div>
  );
}

// Chuva de confete para comemorar (treino concluído, meta batida).
export function Confete({ quantidade = 46 }) {
  const pedacos = useMemo(
    () =>
      Array.from({ length: quantidade }, (_, i) => ({
        id: i,
        left: Math.random() * 100,
        dx: `${Math.round((Math.random() - 0.5) * 160)}px`,
        dur: `${(2 + Math.random() * 1.6).toFixed(2)}s`,
        delay: `${(Math.random() * 0.6).toFixed(2)}s`,
        cor: ["#F2B705", "#FFFFFF", "#FF7A45", "#3B9CFF", "#FF5C93", "#A27BFF"][i % 6],
      })),
    [quantidade]
  );
  return (
    <div aria-hidden="true">
      {pedacos.map((p) => (
        <span key={p.id} className="confete" style={{ left: `${p.left}%`, background: p.cor, "--dx": p.dx, "--dur": p.dur, animationDelay: p.delay }} />
      ))}
    </div>
  );
}
