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

// Modal de baixo para cima. Fecha com Escape, clicando fora, no X ou arrastando a alça (ou o título) para baixo; sai com animação
// (a folha desce e o fundo esmaece) em vez de sumir de uma vez. É anunciado como diálogo para leitores de tela: o foco entra na
// folha, fica preso nela enquanto está aberta e volta ao botão de origem ao fechar.
const SAIDA_MS = 200;
const semMovimento = () => typeof window !== "undefined" && !!window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const ehCampoTexto = (el) => !!el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
const FOCAVEIS = 'a[href], button:not(:disabled), input:not(:disabled):not([type="hidden"]), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])';

export function Sheet({ title, onClose, children }) {
  const fechar = useRef(onClose);
  fechar.current = onClose;
  const folha = useRef(null);
  const fundo = useRef(null);
  const montada = useRef(true);
  const saindo = useRef(false);
  const arrasto = useRef(null); // { y0, t0, dy, ultimoY, ultimoT, v }

  // Anima a saída e só então avisa quem abriu. Se quem abriu recusar o fechamento (ex.: "salvando…"), a folha volta ao lugar.
  const sair = (ms = SAIDA_MS) => {
    if (saindo.current) return;
    const el = folha.current;
    const bg = fundo.current;
    if (semMovimento() || !el || !bg) {
      fechar.current();
      return;
    }
    saindo.current = true;
    el.style.animation = "none";
    el.style.transition = `transform ${ms}ms cubic-bezier(0.4, 0, 1, 1)`;
    el.style.transform = "translateY(105%)";
    bg.style.transition = `opacity ${ms}ms ease-in`;
    bg.style.opacity = "0";
    setTimeout(() => {
      if (!montada.current) return; // a tela já tirou a folha por outro caminho
      fechar.current();
      setTimeout(() => {
        if (!montada.current) return;
        saindo.current = false;
        el.style.transition = "transform 0.2s cubic-bezier(0.2, 0.8, 0.2, 1)";
        el.style.transform = "";
        bg.style.transition = "opacity 0.2s ease-out";
        bg.style.opacity = "";
      }, 60);
    }, ms);
  };

  useEffect(() => {
    montada.current = true;
    const origem = document.activeElement;
    const el = folha.current;
    if (el && !el.contains(document.activeElement)) el.focus({ preventScroll: true });
    const onKey = (e) => {
      if (e.key === "Escape") {
        sair();
        return;
      }
      if (e.key !== "Tab" || !el) return;
      const itens = [...el.querySelectorAll(FOCAVEIS)].filter((n) => n.offsetParent !== null);
      if (itens.length === 0) {
        e.preventDefault();
        return;
      }
      const primeiro = itens[0];
      const ultimo = itens[itens.length - 1];
      if (e.shiftKey && (document.activeElement === primeiro || document.activeElement === el)) {
        e.preventDefault();
        ultimo.focus();
      } else if (!e.shiftKey && document.activeElement === ultimo) {
        e.preventDefault();
        primeiro.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    travarRolagem();
    return () => {
      montada.current = false;
      document.removeEventListener("keydown", onKey);
      destravarRolagem();
      // Devolve o foco ao botão que abriu a folha (menos a um campo de texto, para não abrir o teclado sozinho).
      if (origem && origem !== document.body && document.contains(origem) && !ehCampoTexto(origem)) origem.focus({ preventScroll: true });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Arrastar a alça (ou o título) para baixo: a folha acompanha o dedo e o fundo clareia. Passou de 90 px ou foi rápido, fecha;
  // senão volta ao lugar. O movimento é feito direto no elemento (sem redesenhar a tela a cada pixel).
  const arrastar = {
    onPointerDown: (e) => {
      if (saindo.current || (e.pointerType === "mouse" && e.button !== 0)) return;
      e.currentTarget.setPointerCapture?.(e.pointerId);
      arrasto.current = { y0: e.clientY, dy: 0, ultimoY: e.clientY, ultimoT: e.timeStamp, v: 0 };
      if (folha.current) {
        folha.current.style.animation = "none";
        folha.current.style.transition = "none";
      }
      if (fundo.current) fundo.current.style.transition = "none";
    },
    onPointerMove: (e) => {
      const a = arrasto.current;
      if (!a || !folha.current) return;
      a.dy = Math.max(0, e.clientY - a.y0);
      const dt = e.timeStamp - a.ultimoT;
      if (dt > 0) a.v = (e.clientY - a.ultimoY) / dt;
      a.ultimoY = e.clientY;
      a.ultimoT = e.timeStamp;
      folha.current.style.transform = `translateY(${a.dy}px)`;
      if (fundo.current) fundo.current.style.opacity = String(Math.max(0.2, 1 - a.dy / 420));
    },
    onPointerUp: () => {
      const a = arrasto.current;
      arrasto.current = null;
      if (!a || !folha.current) return;
      if (a.dy > 90 || (a.dy > 24 && a.v > 0.6)) {
        sair(160);
      } else {
        folha.current.style.transition = "transform 0.22s cubic-bezier(0.34, 1.3, 0.64, 1)";
        folha.current.style.transform = "";
        if (fundo.current) {
          fundo.current.style.transition = "opacity 0.2s ease-out";
          fundo.current.style.opacity = "";
        }
      }
    },
  };
  arrastar.onPointerCancel = arrastar.onPointerUp;

  return (
    <div ref={fundo} className="fixed inset-0 bg-black/60 backdrop-blur-[2px] z-50 flex items-end justify-center backdrop-fade" onClick={() => sair()}>
      <div
        ref={folha}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className="w-full max-w-[420px] bg-surface rounded-t-[28px] px-5 pt-3 pb-[calc(2rem+env(safe-area-inset-bottom))] sheet-enter max-h-[90vh] overflow-y-auto overscroll-contain outline-none"
        onClick={(e) => e.stopPropagation()}
      >
        <div {...arrastar} className="-mt-3 pt-3.5 pb-3 cursor-grab touch-none select-none" data-testid="alca-da-folha">
          <div className="w-10 h-1.5 rounded-full bg-line mx-auto" aria-hidden="true" />
        </div>
        <div className="flex items-center justify-between mb-4">
          <div {...arrastar} className="titulo-atleta text-[1.375rem] flex-1 min-w-0 touch-none select-none">{title}</div>
          <button onClick={() => sair()} aria-label="Fechar" className="toque w-11 h-11 -mr-2.5 flex items-center justify-center text-muted rounded-[12px]">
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

// Título de um grupo de campos: barra da marca e texto forte, para o olho achar onde cada escolha começa.
export function RotuloCampo({ children, className = "" }) {
  return (
    <div className={`flex items-center gap-2 text-[0.9375rem] font-extrabold leading-snug mb-2 ${className}`}>
      <span className="w-1 h-4 rounded-full bg-green flex-shrink-0" aria-hidden="true" />
      <span>{children}</span>
    </div>
  );
}

// Destaca o que importa num texto corrido: a primeira frase vira o título do trecho e os números com unidade, os dias da semana
// e as palavras-chave do treino ficam em negrito. `ate`: quantas frases mostrar. `compacto`: o mesmo, em tamanho de dica (cartões e listas).
const DESTAQUE = /((?<![\p{L}\d])\d+(?:[.,]\d+)?\s?(?:km|min|bpm|%|semanas?|dias?)(?![\p{L}])|(?<![\p{L}])(?:segunda|terça|quarta|quinta|sexta|sábado|domingo|longão|ladeira)(?![\p{L}]))/giu;
export const frases = (texto) => String(texto || "").split(/(?<=[.!?])\s+(?=[\p{Lu}])/u).filter(Boolean);
const comDestaque = (frase) => frase.split(DESTAQUE).map((p, i) => (i % 2 ? <b key={i} className="text-ink">{p}</b> : p));

export function TextoDestacado({ texto, ate = null, titulo = true, compacto = false, className = "" }) {
  const todas = frases(texto);
  if (!todas.length) return null;
  const vistas = ate ? todas.slice(0, ate) : todas;
  const [primeira, ...resto] = vistas;
  const comTitulo = titulo && todas.length > 1;
  const tituloCls = compacto ? "text-[0.8125rem] font-bold leading-snug" : "text-[0.9375rem] font-bold leading-snug";
  const corpoCls = compacto ? "text-[0.75rem] leading-snug text-muted" : "text-[0.8125rem] leading-relaxed text-muted";
  return (
    <div className={`space-y-1 ${className}`}>
      <p className={comTitulo ? tituloCls : compacto ? "text-[0.75rem] leading-snug" : "text-[0.8125rem] leading-relaxed"}>{comTitulo ? primeira : comDestaque(primeira)}</p>
      {resto.map((f, i) => <p key={i} className={corpoCls}>{comDestaque(f)}</p>)}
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
        {contagem > 0 && <span className="min-w-[20px] h-5 px-1.5 rounded-[6px] bg-coral text-bg text-[0.6875rem] font-extrabold flex items-center justify-center">{contagem}</span>}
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
      {badge > 0 && <span className="min-w-[20px] h-5 px-1.5 rounded-[6px] bg-coral text-bg text-[0.6875rem] font-extrabold flex items-center justify-center">{badge}</span>}
      <IconChevronRight size={16} color="rgb(var(--c-muted))" />
    </button>
  );
}
