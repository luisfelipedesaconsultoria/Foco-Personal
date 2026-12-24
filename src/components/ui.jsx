import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { IconLoader, IconClose, IconArrowRight, IconChevronRight } from "../icons";
import { suave } from "../lib/tema";
import { textoVersao } from "../lib/versao";
import { CORES } from "../lib/cores";

// Trava a rolagem da página enquanto há folha aberta. Com duas folhas ao mesmo tempo (ou uma abrindo enquanto outra fecha),
// guardar e devolver o valor anterior deixava a página presa sem rolar; por isso é um contador: a última a fechar destrava.
let travasDeRolagem = 0;
function travarRolagem() {
  travasDeRolagem += 1;
  if (import.meta.env?.DEV && travasDeRolagem > 1) console.warn("Folha sobre folha: só uma folha por vez (feche a primeira antes de abrir a segunda).");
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
    <div ref={fundo} className="fixed inset-0 bg-black/60 z-50 flex items-end md:items-center justify-center backdrop-fade" onClick={() => sair()}>
      <div
        ref={folha}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className="w-full max-w-[420px] md:max-w-[520px] bg-superficie rounded-t-folha md:rounded-folha md:shadow-flutuante px-5 pt-3 pb-[calc(2rem+env(safe-area-inset-bottom))] md:pb-8 sheet-enter max-h-[90vh] max-h-[90dvh] overflow-y-auto overscroll-contain outline-none"
        onClick={(e) => e.stopPropagation()}
      >
        <div {...arrastar} className="-mt-3 pt-3.5 pb-3 cursor-grab touch-none select-none" data-testid="alca-da-folha">
          <div className="w-10 h-1.5 rounded-full bg-linha mx-auto" aria-hidden="true" />
        </div>
        <div className="flex items-center justify-between mb-4">
          <h2 {...arrastar} className="titulo-atleta text-titulo flex-1 min-w-0 touch-none select-none">{title}</h2>
          <button onClick={() => sair()} aria-label="Fechar" className="toque w-11 h-11 -mr-2.5 flex items-center justify-center text-texto-2 rounded-controle">
            <IconClose size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export const inputCls =
  "w-full bg-superficie-2 border-[1.5px] border-linha rounded-cartao px-4 py-3.5 text-texto text-corpo outline-none placeholder:text-texto-2 focus:border-marca transition-colors";

// Rótulo de campo: sempre visível acima do campo (o placeholder some quando a pessoa digita), em um estilo só.
export const rotuloCls = "block text-legenda font-extrabold tracking-wide uppercase text-texto-2 mb-1.5";

// Campo de formulário: rótulo em cima, o campo embaixo e, se precisar, uma dica pequena. O <label> envolve o campo,
// então tocar no rótulo foca o campo e o leitor de tela lê o nome certo. Use em popups e telas de cadastro.
export function Campo({ rotulo, dica, className = "", children }) {
  return (
    <label className={`block ${className}`}>
      <span className={rotuloCls}>{rotulo}</span>
      {children}
      {dica && <span className="block text-selo text-texto-2 mt-1.5 leading-relaxed">{dica}</span>}
    </label>
  );
}

// Marca do app: a logo (círculo com as duas figuras) sobre um tile branco, igual ao ícone do app, com o
// nome ao lado. O fundo branco garante contraste nos dois temas (a logo original é transparente).
export function Logo({ size = 28, texto = true }) {
  return (
    <div className="flex items-center gap-2.5 font-display font-bold text-texto" style={{ fontSize: Math.max(12, size * 0.46) }}>
      <span className="inline-flex flex-shrink-0 items-center justify-center bg-white" style={{ width: size, height: size, borderRadius: size * 0.26, padding: size * 0.07 }}>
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
            ? { background: "rgb(var(--cor-on-marca) / 0.16)", color: "rgb(var(--cor-on-marca))" }
            : { background: "rgb(var(--cor-superficie-2))", color: "rgb(var(--cor-marca-texto))" }),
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
      <span className="font-display font-bold uppercase tracking-[0.08em] text-texto truncate" style={{ fontSize: Math.max(12, size * 0.4) }}>{identidade.nome}</span>
    </div>
  );
}

// Rodapé discreto que identifica o sistema: a marca em primeiro plano é a do personal; o Foco Personal aparece só aqui.
export function RodapeSistema({ className = "", comVersao = false }) {
  return (
    <div className={`flex items-center justify-center gap-2 text-selo text-texto-2 ${className}`} data-testid="rodape-sistema">
      <span className="inline-flex items-center justify-center bg-white flex-shrink-0" style={{ width: 20, height: 20, borderRadius: 6, padding: 1.5 }}>
        <img src="/logo.png" alt="" width={20} height={20} className="w-full h-full select-none" draggable={false} />
      </span>
      <span>Plataforma <b className="font-extrabold text-texto">Foco Personal</b>{comVersao ? <span data-testid="versao-app"> · versão {textoVersao()}</span> : null}</span>
    </div>
  );
}

export function ProgressRing({ pct = 0, size = 104, stroke = 9, color = "rgb(var(--cor-marca))", track = "rgb(var(--cor-superficie-2))", children }) {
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
export function BarraProgresso({ pct = 0, altura = 10, cor = "rgb(var(--cor-marca))", rotulo }) {
  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={rotulo}
      className="w-full rounded-segmento overflow-hidden bg-superficie-2"
      style={{ height: altura }}
    >
      <div className="h-full rounded-segmento transition-all duration-folha" style={{ width: `${Math.min(100, Math.max(0, pct))}%`, background: cor }} />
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
    <div className={`flex items-center gap-2 text-corpo font-extrabold leading-snug mb-2 ${className}`}>
      <span className="w-1 h-4 rounded-full bg-marca flex-shrink-0" aria-hidden="true" />
      <span>{children}</span>
    </div>
  );
}

// Destaca o que importa num texto corrido: a primeira frase vira o título do trecho e os números com unidade, os dias da semana
// e as palavras-chave do treino ficam em negrito. `ate`: quantas frases mostrar. `compacto`: o mesmo, em tamanho de dica (cartões e listas).
const DESTAQUE = /((?<![\p{L}\d])\d+(?:[.,]\d+)?\s?(?:km|min|bpm|%|semanas?|dias?)(?![\p{L}])|(?<![\p{L}])(?:segunda|terça|quarta|quinta|sexta|sábado|domingo|longão|ladeira)(?![\p{L}]))/giu;
export const frases = (texto) => String(texto || "").split(/(?<=[.!?])\s+(?=[\p{Lu}])/u).filter(Boolean);
const comDestaque = (frase) => frase.split(DESTAQUE).map((p, i) => (i % 2 ? <b key={i} className="text-texto">{p}</b> : p));

export function TextoDestacado({ texto, ate = null, titulo = true, compacto = false, className = "" }) {
  const todas = frases(texto);
  if (!todas.length) return null;
  const vistas = ate ? todas.slice(0, ate) : todas;
  const [primeira, ...resto] = vistas;
  const comTitulo = titulo && todas.length > 1;
  const tituloCls = compacto ? "text-apoio font-bold leading-snug" : "text-corpo font-bold leading-snug";
  const corpoCls = compacto ? "text-legenda leading-snug text-texto-2" : "text-apoio leading-relaxed text-texto-2";
  return (
    <div className={`space-y-1 ${className}`}>
      <p className={comTitulo ? tituloCls : compacto ? "text-legenda leading-snug" : "text-apoio leading-relaxed"}>{comTitulo ? primeira : comDestaque(primeira)}</p>
      {resto.map((f, i) => <p key={i} className={corpoCls}>{comDestaque(f)}</p>)}
    </div>
  );
}

export function Badge({ children, color = "rgb(var(--cor-marca-texto))", bg = "rgb(var(--cor-marca) / 0.14)" }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-selo font-extrabold tracking-[0.02em] px-2.5 py-1 rounded-selo whitespace-nowrap" style={{ color, background: bg }}>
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
      className={`flex-shrink-0 min-h-[42px] px-4 rounded-controle border-[1.5px] text-apoio font-bold transition-colors ${ativo ? "bg-marca border-marca text-sobre-marca" : "border-linha text-texto-2 bg-superficie"} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

export function Card({ children, dark = true, featured = false, className = "", ...rest }) {
  return (
    <div
      className={`rounded-cartao p-4 ${featured ? "border border-marca/30" : ""} ${className}`}
      style={{ background: featured ? "color-mix(in srgb, rgb(var(--cor-marca)) 12%, rgb(var(--cor-superficie)))" : dark ? "rgb(var(--cor-superficie))" : "rgb(var(--cor-superficie-2))" }}
      {...rest}
    >
      {children}
    </div>
  );
}

// Botões fechados. Estados de todos: normal, pressionado (afunda na hora, ver .btn-3d), foco com anel de 2px, desabilitado a 45%
// (`motivo` diz por quê, para quem toca e para leitor de tela) e carregando (`carregando` + `verbo` no gerúndio, mesmo tamanho).
function Conteudo({ carregando, verbo, children }) {
  return carregando ? <><Spinner size={16} /> {verbo || "Salvando…"}</> : children;
}
function Motivo({ id, motivo, desabilitado }) {
  return desabilitado && motivo ? <span id={id} className="sr-only">{motivo}</span> : null;
}
const BASE = "btn-3d w-full mt-2.5 font-extrabold text-corpo tracking-[-0.005em] rounded-cartao disabled:opacity-[0.45] flex items-center gap-2";

// Primário (54 px): um por tela. `seta`: texto à esquerda e seta à direita (ação principal de tela).
export function PrimaryButton({ children, className = "", seta = false, carregando = false, verbo, motivo, disabled, ...rest }) {
  const id = useId();
  const off = !!disabled || carregando;
  return (
    <>
      <button
        className={`${BASE} min-h-[54px] bg-marca text-sobre-marca ${seta && !carregando ? "justify-between px-5" : "justify-center"} ${className}`}
        disabled={off}
        title={disabled ? motivo : undefined}
        aria-describedby={disabled && motivo ? id : undefined}
        aria-busy={carregando || undefined}
        {...rest}
      >
        {seta && !carregando ? <><span className="flex items-center gap-2">{children}</span><IconArrowRight size={18} /></> : <Conteudo carregando={carregando} verbo={verbo}>{children}</Conteudo>}
      </button>
      <Motivo id={id} motivo={motivo} desabilitado={disabled} />
    </>
  );
}

// Secundário (50 px): preenchido neutro, para a segunda ação da tela.
export function OutlineButton({ children, className = "", carregando = false, verbo, motivo, disabled, ...rest }) {
  const id = useId();
  const off = !!disabled || carregando;
  return (
    <>
      <button
        className={`${BASE} min-h-[50px] bg-superficie-2 text-texto justify-center ${className}`}
        disabled={off}
        title={disabled ? motivo : undefined}
        aria-describedby={disabled && motivo ? id : undefined}
        aria-busy={carregando || undefined}
        {...rest}
      >
        <Conteudo carregando={carregando} verbo={verbo}>{children}</Conteudo>
      </button>
      <Motivo id={id} motivo={motivo} desabilitado={disabled} />
    </>
  );
}

// Contorno (48 px): ação alternativa ao lado do primário, sem peso de preenchimento.
export function BotaoContorno({ children, className = "", ...rest }) {
  return (
    <button className={`${BASE} min-h-[48px] border-[1.5px] border-marca text-marca-texto justify-center ${className}`} {...rest}>
      {children}
    </button>
  );
}

// Texto: ação discreta (cancelar, pular). Alvo de 44 px.
export function BotaoTexto({ children, className = "", ...rest }) {
  return (
    <button className={`btn-3d min-h-[44px] px-3 text-apoio font-bold text-marca-texto rounded-controle disabled:opacity-[0.45] ${className}`} {...rest}>
      {children}
    </button>
  );
}

// Destrutivo: só dentro de uma confirmação (ver ConfirmarSheet), nunca solto na tela.
export function BotaoDestrutivo({ children, className = "", carregando = false, verbo, disabled, ...rest }) {
  return (
    <button
      className={`${BASE} min-h-[54px] bg-erro-fill text-fundo justify-center ${className}`}
      disabled={!!disabled || carregando}
      aria-busy={carregando || undefined}
      {...rest}
    >
      <Conteudo carregando={carregando} verbo={verbo}>{children}</Conteudo>
    </button>
  );
}

// Pequeno (40 px visuais, alvo de 44): ações dentro de linhas e cartões. `variante`: secundario | primario | destrutivo (texto em erro).
export function BotaoPequeno({ variante = "secundario", como: Tag = "button", className = "", children, ...rest }) {
  return (
    <Tag className={`f-btn-sm ${variante === "primario" ? "f-btn-p" : "f-btn-s"} btn-3d min-h-[44px] justify-center disabled:opacity-[0.45] ${variante === "destrutivo" ? "!text-erro" : ""} ${className}`} {...rest}>
      {children}
    </Tag>
  );
}

// Tecla de escolha: uma entre poucas opções grandes (ex.: esforço de 1 a 5, sim/não). `ativa` pinta na marca.
export function Tecla({ ativa, children, className = "", ...rest }) {
  return (
    <button
      type="button"
      aria-pressed={!!ativa}
      className={`btn-3d min-h-[52px] min-w-[52px] px-3 rounded-controle border-[1.5px] font-extrabold text-corpo ${ativa ? "bg-marca border-marca text-sobre-marca" : "border-linha bg-superficie text-texto"} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

// Confirmação padronizada (nunca confirm() do navegador): título, uma frase do que acontece, confirmar e cancelar.
// `destrutivo` usa o botão de erro. A folha é a de sempre: foco preso, Escape cancela, o foco volta a quem abriu.
export function ConfirmarSheet({ titulo, texto, confirmar = "Confirmar", cancelar = "Cancelar", destrutivo = false, ocupado = false, verbo, onConfirmar, onCancelar }) {
  const Acao = destrutivo ? BotaoDestrutivo : PrimaryButton;
  return (
    <Sheet title={titulo} onClose={onCancelar}>
      {texto && <div className="text-corpo text-texto-2 leading-relaxed">{texto}</div>}
      <Acao onClick={onConfirmar} carregando={ocupado} verbo={verbo}>{confirmar}</Acao>
      <OutlineButton onClick={onCancelar} disabled={ocupado}>{cancelar}</OutlineButton>
    </Sheet>
  );
}

export function EmptyState({ icon: Icon, title, description, acao }) {
  return (
    <div className="bg-superficie rounded-cartao p-7 text-center">
      {Icon && (
        <div className="w-12 h-12 rounded-controle bg-marca-fraca text-marca-texto flex items-center justify-center mx-auto mb-3.5">
          <Icon size={22} duo />
        </div>
      )}
      <div className="titulo-atleta text-numero-medio mb-1.5">{title}</div>
      <div className="text-apoio text-texto-2 leading-relaxed">{description}</div>
      {acao}
    </div>
  );
}

// Mostrado quando a API falha — no lugar do EmptyState, que fazia um erro
// parecer "ainda não há nada cadastrado".
export function ErrorState({ message, onRetry }) {
  return (
    <div role="alert" className="bg-superficie border border-erro/40 rounded-cartao p-6 text-center mt-4">
      <div className="font-bold text-sm mb-1.5 text-erro">Não foi possível carregar</div>
      <div className="text-apoio text-texto-2 leading-relaxed">{message || "Verifique sua conexão e tente de novo."}</div>
      {onRetry && (
        <button onClick={onRetry} className="mt-4 min-h-[44px] text-apoio font-bold text-marca-texto border-[1.5px] border-marca rounded-controle px-5">
          Tentar de novo
        </button>
      )}
    </div>
  );
}

// Foto de perfil quando houver (src); senão as iniciais. Se a imagem falhar, volta às iniciais.
// Quadrado de cantos arredondados (não círculo). `sobreCampo`: versão para o topo na cor do personal.
export function Avatar({ initials, size = 36, color = "rgb(var(--cor-marca-texto))", src, sobreCampo = false }) {
  const [falhou, setFalhou] = useState(false);
  useEffect(() => setFalhou(false), [src]);
  return (
    <div
      className="flex items-center justify-center font-extrabold flex-shrink-0 overflow-hidden"
      style={{
        width: size,
        height: size,
        fontSize: Math.max(11, size * 0.36), // piso de 11 px também nas iniciais do avatar pequeno (30 px do topo)
        borderRadius: Math.round(size * 0.27),
        fontFamily: "Archivo, Figtree, sans-serif",
        ...(sobreCampo ? { background: "rgb(var(--cor-on-marca) / 0.16)", color: "rgb(var(--cor-on-marca))" } : { background: suave(color, 14), color }),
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
        <div key={i} className="rounded-cartao p-4 animate-pulse" style={{ background: "rgb(var(--cor-superficie))" }}>
          <div className="h-3 w-1/2 rounded bg-superficie-2" />
          <div className="h-2.5 w-3/4 rounded bg-superficie-2 mt-3" />
        </div>
      ))}
    </div>
  );
}

// Estouro curto de confete (450ms), só nas cores da marca, para a conquista rara (subir de nível). Com movimento reduzido some.
export function Confete({ quantidade = 22 }) {
  const pedacos = useMemo(
    () =>
      Array.from({ length: quantidade }, (_, i) => {
        const ang = (i / quantidade) * Math.PI * 2 + Math.random() * 0.4;
        const raio = 90 + Math.random() * 110;
        return {
          id: i,
          dx: `${Math.round(Math.cos(ang) * raio)}px`,
          dy: `${Math.round(Math.sin(ang) * raio)}px`,
          cor: ["rgb(var(--cor-marca))", "rgb(var(--cor-marca-suave))", "rgb(var(--cor-texto))"][i % 3],
        };
      }),
    [quantidade]
  );
  return (
    <div aria-hidden="true">
      {pedacos.map((p) => (
        <span key={p.id} className="confete" style={{ background: p.cor, "--dx": p.dx, "--dy": p.dy }} />
      ))}
    </div>
  );
}

// Dinheiro (em centavos) em numeral tabular e neutro: o "R$" fica menor e em texto-2, o valor nunca é pintado de verde ou vermelho
// (atraso é um selo com a palavra, não uma cor no número). Sem valor mostra "—".
export function Dinheiro({ valor, className = "" }) {
  if (valor == null || valor === "") return <span className={className}>—</span>;
  const [moeda, ...resto] = (Number(valor) / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" }).split(/\s| /);
  return (
    <span className={`numeral whitespace-nowrap ${className}`}>
      <span className="text-texto-2 font-bold" style={{ fontSize: "max(0.6875rem, 0.55em)" }}>{moeda}</span> {resto.join(" ")}
    </span>
  );
}

// Abas: o único componente de abas do app (no campo ou na folha). `abas` = [[valor, rótulo, contagem?], ...], no máximo 5.
// role=tablist/tab + aria-selected; setas, Home e End navegam (o foco e a seleção andam juntos); a fileira rola na horizontal
// com esmaecimento na ponta; a contagem é um sobrescrito tabular e o nome acessível da aba a inclui.
export const MAX_ABAS = 5;
export function Abas({ abas, valor, onChange, rotulo, onde = "folha", testidPrefixo, className = "" }) {
  const ref = useRef(null);
  if (import.meta.env?.DEV && abas.length > MAX_ABAS) console.warn(`Abas: ${abas.length} abas em "${rotulo}"; o teto é ${MAX_ABAS}.`);
  const andar = (e) => {
    const chaves = abas.map((a) => a[0]);
    const i = chaves.indexOf(valor);
    let j = null;
    if (e.key === "ArrowRight") j = (i + 1) % chaves.length;
    else if (e.key === "ArrowLeft") j = (i - 1 + chaves.length) % chaves.length;
    else if (e.key === "Home") j = 0;
    else if (e.key === "End") j = chaves.length - 1;
    if (j === null) return;
    e.preventDefault();
    onChange(chaves[j]);
    requestAnimationFrame(() => ref.current?.querySelectorAll('[role="tab"]')[j]?.focus());
  };
  return (
    <div ref={ref} role="tablist" aria-label={rotulo} onKeyDown={andar} className={`${onde === "campo" ? "abas-campo mt-2" : "f-abas-folha"} ${className}`}>
      {abas.map(([v, r, n]) => (
        <button
          key={v}
          type="button"
          role="tab"
          aria-selected={valor === v}
          tabIndex={valor === v ? 0 : -1}
          aria-label={n != null ? `${r}, ${n}` : undefined}
          onClick={() => onChange(v)}
          data-testid={testidPrefixo ? `${testidPrefixo}${v}` : undefined}
        >
          {r}
          {n != null && <sup className="tabular-nums" aria-hidden="true">{n}</sup>}
        </button>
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
    <section className={`rounded-cartao bg-superficie overflow-hidden ${semMargem ? "" : "mt-3"} ${className}`} {...rest}>
      <button type="button" onClick={alternar} aria-expanded={abre} aria-controls={corpo} className="w-full min-h-[56px] px-3.5 py-3 flex items-center gap-3 text-left toque">
        {Icon && (
          <span className="w-10 h-10 rounded-controle bg-marca-fraca text-marca-texto flex items-center justify-center flex-shrink-0">
            <Icon size={20} duo />
          </span>
        )}
        <span className="flex-1 min-w-0">
          <span className="block font-extrabold text-corpo leading-snug">{titulo}</span>
          {resumo && <span className="block text-legenda text-texto-2 mt-0.5 line-clamp-1">{resumo}</span>}
        </span>
        {contagem > 0 && <span className="min-w-[20px] h-5 px-1.5 rounded-selo bg-erro-fill text-fundo text-selo font-extrabold flex items-center justify-center">{contagem}</span>}
        <span className="flex-shrink-0 flex" style={{ transform: abre ? "rotate(90deg)" : "none", transition: "transform .2s" }}>
          <IconChevronRight size={16} color="rgb(var(--cor-texto-2))" />
        </span>
      </button>
      {abre && (
        <div id={corpo} className={`border-t border-linha page-enter ${semPadding ? "" : "px-3.5 pb-3.5 pt-3"}`}>
          {children}
        </div>
      )}
    </section>
  );
}

// Lista em linhas: um bloco só, com filete entre os itens (em vez de um cartão por item).
export function ListaLinhas({ children, className = "" }) {
  return <div className={`rounded-cartao bg-superficie overflow-hidden linhas ${className}`}>{children}</div>;
}

// Linha de atalho: quadrado com o glifo, título, apoio e a seta.
export function LinhaLink({ icon: Icon, titulo, sub, onClick, badge, className = "", ...rest }) {
  return (
    <button type="button" onClick={onClick} className={`w-full text-left flex items-center gap-3 px-3.5 py-3 min-h-[var(--linha,56px)] toque ${className}`} {...rest}>
      {Icon && (
        <span className="w-10 h-10 rounded-controle bg-marca-fraca text-marca-texto flex items-center justify-center flex-shrink-0">
          <Icon size={20} duo />
        </span>
      )}
      <span className="flex-1 min-w-0">
        <span className="block font-bold text-corpo leading-snug">{titulo}</span>
        {sub && <span className="block text-legenda text-texto-2 mt-0.5">{sub}</span>}
      </span>
      {badge > 0 && <span className="min-w-[20px] h-5 px-1.5 rounded-selo bg-erro-fill text-fundo text-selo font-extrabold flex items-center justify-center">{badge}</span>}
      <IconChevronRight size={16} color="rgb(var(--cor-texto-2))" />
    </button>
  );
}
