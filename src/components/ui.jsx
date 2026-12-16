import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { IconLoader, IconClose, IconArrowRight, IconChevronRight } from "../icons";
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
        className="w-full max-w-[420px] bg-surface rounded-t-[28px] px-5 pt-3 pb-[calc(2rem+env(safe-area-inset-bottom))] sheet-enter max-h-[90vh] overflow-y-auto overscroll-contain"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1.5 rounded-full bg-line mx-auto mb-3" aria-hidden="true" />
        <div className="flex items-center justify-between mb-4">
          <div className="titulo-atleta text-[1.375rem]">{title}</div>
          <button onClick={onClose} aria-label="Fechar" className="w-10 h-10 -mr-2 flex items-center justify-center text-muted rounded-[12px]">
            <IconClose size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export const inputCls =
  "w-full bg-surface2 border-[1.5px] border-line rounded-[14px] px-4 py-3.5 text-ink text-[0.9375rem] outline-none placeholder:text-muted focus:border-green transition-colors";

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

// Selo da marca do personal: o logo (sobre um tile branco, que funciona nos dois temas), ou a foto, ou as iniciais do nome.
// `sistema` mostra o logo do Foco Personal (admin e telas em que ainda não se sabe de quem é a conta).
export function MarcaTile({ nome, logo, foto, sistema = false, size = 44, sobreCampo = false }) {
  const origem = sistema ? "/logo.png" : logo || foto || null;
  const [falhou, setFalhou] = useState(false);
  useEffect(() => setFalhou(false), [origem]);
  const iniciais = String(nome || "").trim().split(/\s+/).slice(0, 2).map((p) => p[0]).join("").toUpperCase() || "F";
  const ehLogo = sistema || (!!logo && origem === logo);
  const comImagem = origem && !falhou;
  return (
    <span
      className="flex items-center justify-center flex-shrink-0 overflow-hidden font-extrabold"
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.27),
        fontSize: size * 0.36,
        fontFamily: "Archivo, Figtree, sans-serif",
        ...(comImagem && ehLogo
          ? { background: "#fff", padding: Math.round(size * 0.09) }
          : sobreCampo
            ? { background: "rgb(var(--c-on-marca) / 0.16)", color: "rgb(var(--c-on-marca))" }
            : { background: "rgb(var(--c-surface2))", color: "rgb(var(--c-marca-texto))" }),
      }}
      aria-hidden="true"
    >
      {comImagem ? <img src={origem} alt="" className={`w-full h-full ${ehLogo ? "object-contain" : "object-cover"}`} onError={() => setFalhou(true)} /> : iniciais}
    </span>
  );
}

// Selo + nome da marca do personal (telas de entrada do aluno).
export function MarcaPersonal({ identidade, size = 36 }) {
  if (!identidade) return <Logo size={size} />;
  return (
    <div className="flex items-center gap-2.5 min-w-0">
      <MarcaTile nome={identidade.nome} logo={identidade.logo} foto={identidade.foto} size={size} />
      <span className="font-display font-bold uppercase tracking-[0.08em] text-ink truncate" style={{ fontSize: Math.max(12, size * 0.4) }}>{identidade.nome}</span>
    </div>
  );
}

// Rodapé discreto que identifica o sistema: a marca em primeiro plano é a do personal; o Foco Personal aparece só aqui.
export function RodapeSistema({ className = "" }) {
  return (
    <div className={`flex items-center justify-center gap-2 text-[0.6875rem] text-muted ${className}`} data-testid="rodape-sistema">
      <span className="inline-flex items-center justify-center bg-white flex-shrink-0" style={{ width: 20, height: 20, borderRadius: 6, padding: 1.5 }}>
        <img src="/logo.png" alt="" width={20} height={20} className="w-full h-full select-none" draggable={false} />
      </span>
      <span>Plataforma <b className="font-extrabold text-ink">Foco Personal</b></span>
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
          strokeLinecap="butt"
          strokeDasharray={c}
          strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 1s cubic-bezier(.16,.9,.3,1)" }}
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
      className="w-full rounded-[4px] overflow-hidden bg-surface2"
      style={{ height: altura }}
    >
      <div className="h-full rounded-[4px] transition-all duration-700" style={{ width: `${Math.min(100, Math.max(0, pct))}%`, background: cor }} />
    </div>
  );
}

export function SectionLabel({ children }) {
  return (
    <div className="f-secao mt-7 mb-2.5">
      <h2>{children}</h2>
    </div>
  );
}

export function Badge({ children, color = "rgb(var(--c-marca-texto))", bg = "rgb(var(--c-marca) / 0.14)" }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[0.6875rem] font-extrabold tracking-[0.02em] px-2.5 py-1 rounded-[7px] whitespace-nowrap" style={{ color, background: bg }}>
      <span className="foco-ponto" aria-hidden="true" />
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
      className={`flex-shrink-0 min-h-[42px] px-4 rounded-[12px] border-[1.5px] text-[0.8125rem] font-bold transition-colors ${ativo ? "bg-green border-green text-onGreen" : "border-line text-muted bg-surface"} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

export function Card({ children, dark = true, featured = false, className = "", ...rest }) {
  return (
    <div
      className={`rounded-[14px] p-4 ${featured ? "border border-green/30" : ""} ${className}`}
      style={{ background: featured ? "color-mix(in srgb, rgb(var(--c-marca)) 12%, rgb(var(--c-surface)))" : dark ? "rgb(var(--c-surface))" : "rgb(var(--c-surface2))" }}
      {...rest}
    >
      {children}
    </div>
  );
}

// Botão principal: plano, na cor da marca; encolhe um pouco ao toque.
// `seta`: o texto à esquerda e uma seta à direita (ação principal de tela).
export function PrimaryButton({ children, className = "", seta = false, ...rest }) {
  return (
    <button
      className={`btn-3d w-full mt-2.5 min-h-[54px] bg-green text-onGreen font-extrabold text-[0.9375rem] tracking-[-0.005em] rounded-[14px] disabled:opacity-50 flex items-center gap-2 ${seta ? "justify-between px-5" : "justify-center"} ${className}`}
      {...rest}
    >
      {seta ? <><span className="flex items-center gap-2">{children}</span><IconArrowRight size={18} /></> : children}
    </button>
  );
}

export function OutlineButton({ children, className = "", ...rest }) {
  return (
    <button
      className={`btn-3d w-full mt-2.5 min-h-[50px] bg-surface2 text-ink font-extrabold text-[0.875rem] tracking-[-0.005em] rounded-[14px] disabled:opacity-50 flex items-center justify-center gap-2 ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

export function EmptyState({ icon: Icon, title, description, acao }) {
  return (
    <div className="bg-surface rounded-[14px] p-7 text-center">
      {Icon && (
        <div className="w-12 h-12 rounded-[12px] bg-greenDim text-greenText flex items-center justify-center mx-auto mb-3.5">
          <Icon size={22} duo />
        </div>
      )}
      <div className="titulo-atleta text-[1.25rem] mb-1.5">{title}</div>
      <div className="text-[0.8125rem] text-muted leading-relaxed">{description}</div>
      {acao}
    </div>
  );
}

// Mostrado quando a API falha — no lugar do EmptyState, que fazia um erro
// parecer "ainda não há nada cadastrado".
export function ErrorState({ message, onRetry }) {
  return (
    <div role="alert" className="bg-surface border border-coral/40 rounded-[14px] p-6 text-center mt-4">
      <div className="font-bold text-sm mb-1.5 text-coral">Não foi possível carregar</div>
      <div className="text-[0.8125rem] text-muted leading-relaxed">{message || "Verifique sua conexão e tente de novo."}</div>
      {onRetry && (
        <button onClick={onRetry} className="mt-4 min-h-[44px] text-[0.8125rem] font-bold text-greenText border-[1.5px] border-green rounded-[12px] px-5">
          Tentar de novo
        </button>
      )}
    </div>
  );
}

// Foto de perfil quando houver (src); senão as iniciais. Se a imagem falhar, volta às iniciais.
// Quadrado de cantos arredondados (não círculo). `sobreCampo`: versão para o topo na cor do personal.
export function Avatar({ initials, size = 36, color = "rgb(var(--c-marca-texto))", src, sobreCampo = false }) {
  const [falhou, setFalhou] = useState(false);
  useEffect(() => setFalhou(false), [src]);
  return (
    <div
      className="flex items-center justify-center font-extrabold flex-shrink-0 overflow-hidden"
      style={{
        width: size,
        height: size,
        fontSize: size * 0.36,
        borderRadius: Math.round(size * 0.27),
        fontFamily: "Archivo, Figtree, sans-serif",
        ...(sobreCampo ? { background: "rgb(var(--c-on-marca) / 0.16)", color: "rgb(var(--c-on-marca))" } : { background: suave(color, 14), color }),
      }}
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
      className="relative flex flex-col items-start gap-3 rounded-[14px] bg-surface p-4 text-left min-h-[116px] active:scale-[0.98] transition-transform overflow-hidden"
    >
      {badge != null && badge > 0 && (
        <span className="absolute top-3 right-3 bg-green text-onGreen text-[0.75rem] font-extrabold rounded-[6px] min-w-[22px] h-[22px] px-1.5 flex items-center justify-center">
          {badge}
        </span>
      )}
      <div className="w-11 h-11 rounded-[12px] flex items-center justify-center" style={{ background: suave(accent, 18), color: accent }}>
        <Icon size={22} duo />
      </div>
      <div>
        <div className="font-bold text-[1rem] leading-tight">{label}</div>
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
      className="relative text-left rounded-[14px] bg-surface overflow-hidden active:scale-[0.98] transition-transform"
      style={{ width: largura, height: Math.round(largura * 1.32) }}
    >
      {Icon && (
        <span className="absolute -right-3 top-6 opacity-[0.18]" style={{ color: accent }} aria-hidden="true">
          <Icon size={Math.round(largura * 0.8)} />
        </span>
      )}
      {selo && (
        <span className="absolute top-3 left-3 text-[0.6875rem] font-extrabold px-2.5 py-1 rounded-[7px] bg-surface2 text-ink">{selo}</span>
      )}
      <span className="absolute inset-x-0 bottom-0 p-3.5">
        <span className="block font-display font-bold text-[0.9375rem] leading-tight break-words">{titulo}</span>
        {subtitulo && <span className="block text-[0.75rem] text-muted mt-1 line-clamp-1">{subtitulo}</span>}
        {children}
      </span>
    </button>
  );
}

// Título de seção + fileira que rola de lado.
// Com `recolhivel`, o título vira um botão: a fileira só aparece ao toque (`forcarAberto` abre à força, p.ex. numa busca).
export function Fileira({ titulo, acao, children, recolhivel = false, defaultAberto = false, forcarAberto = false }) {
  const [abre, setAbre] = useState(defaultAberto);
  if (recolhivel) {
    const aberta = abre || forcarAberto;
    return (
      <section className="mt-3">
        <div className="f-secao !mb-0 min-h-[48px] !items-center">
          <button type="button" onClick={() => setAbre((v) => !v)} aria-expanded={aberta} className="flex-1 min-w-0 flex items-center gap-2 text-left min-h-[48px] toque !text-ink">
            <h2 className="truncate">{titulo}</h2>
            <span className="flex-shrink-0 flex" style={{ transform: aberta ? "rotate(90deg)" : "none", transition: "transform .2s" }}><IconChevronRight size={15} color="rgb(var(--c-muted))" /></span>
          </button>
          {acao}
        </div>
        {aberta && <div className="fileira mt-1 page-enter">{children}</div>}
      </section>
    );
  }
  return (
    <section className="mt-6">
      <div className="f-secao mb-2.5">
        <h2>{titulo}</h2>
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
        <div key={i} className="rounded-[14px] p-4 animate-pulse" style={{ background: "rgb(var(--c-surface))" }}>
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

// Bloco recolhível: uma linha com o título (e o resumo do que há dentro); só abre ao toque. Serve para telas com muita
// informação que o personal/aluno só consulta às vezes. Controlado (aberto + onToggle) ou solto (defaultAberto).
export function Recolhe({ titulo, resumo, contagem, icon: Icon, aberto, onToggle, defaultAberto = false, semMargem = false, semPadding = false, className = "", children, ...rest }) {
  const [interno, setInterno] = useState(defaultAberto);
  const controlado = typeof aberto === "boolean";
  const abre = controlado ? aberto : interno;
  const corpo = useId();
  const alternar = () => (controlado ? onToggle?.() : setInterno((v) => !v));
  return (
    <section className={`rounded-[14px] bg-surface overflow-hidden ${semMargem ? "" : "mt-3"} ${className}`} {...rest}>
      <button type="button" onClick={alternar} aria-expanded={abre} aria-controls={corpo} className="w-full min-h-[56px] px-3.5 py-3 flex items-center gap-3 text-left toque">
        {Icon && (
          <span className="w-10 h-10 rounded-[10px] bg-greenDim text-greenText flex items-center justify-center flex-shrink-0">
            <Icon size={20} duo />
          </span>
        )}
        <span className="flex-1 min-w-0">
          <span className="block font-extrabold text-[0.9375rem] leading-snug">{titulo}</span>
          {resumo && <span className="block text-[0.75rem] text-muted mt-0.5 line-clamp-1">{resumo}</span>}
        </span>
        {contagem > 0 && <span className="min-w-[20px] h-5 px-1.5 rounded-[6px] bg-coral text-white text-[0.6875rem] font-extrabold flex items-center justify-center">{contagem}</span>}
        <span className="flex-shrink-0 flex" style={{ transform: abre ? "rotate(90deg)" : "none", transition: "transform .2s" }}>
          <IconChevronRight size={16} color="rgb(var(--c-muted))" />
        </span>
      </button>
      {abre && (
        <div id={corpo} className={`border-t border-line page-enter ${semPadding ? "" : "px-3.5 pb-3.5 pt-3"}`}>
          {children}
        </div>
      )}
    </section>
  );
}

// Lista em linhas: um bloco só, com filete entre os itens (em vez de um cartão por item).
export function ListaLinhas({ children, className = "" }) {
  return <div className={`rounded-[14px] bg-surface overflow-hidden linhas ${className}`}>{children}</div>;
}

// Linha de atalho: quadrado com o glifo, título, apoio e a seta.
export function LinhaLink({ icon: Icon, titulo, sub, onClick, badge, ...rest }) {
  return (
    <button type="button" onClick={onClick} className="w-full text-left flex items-center gap-3 px-3.5 py-3 min-h-[56px] toque" {...rest}>
      {Icon && (
        <span className="w-10 h-10 rounded-[10px] bg-greenDim text-greenText flex items-center justify-center flex-shrink-0">
          <Icon size={20} duo />
        </span>
      )}
      <span className="flex-1 min-w-0">
        <span className="block font-bold text-[0.9375rem] leading-snug">{titulo}</span>
        {sub && <span className="block text-[0.75rem] text-muted mt-0.5">{sub}</span>}
      </span>
      {badge > 0 && <span className="min-w-[20px] h-5 px-1.5 rounded-[6px] bg-coral text-white text-[0.6875rem] font-extrabold flex items-center justify-center">{badge}</span>}
      <IconChevronRight size={16} color="rgb(var(--c-muted))" />
    </button>
  );
}
