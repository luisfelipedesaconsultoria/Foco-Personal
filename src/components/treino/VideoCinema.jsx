import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { youtubeId, ehVertical, embedCinema, comandoYT, ouvirYT, linkValido } from "../../lib/youtube";
import { IconClose, IconPlay, IconPause } from "../../icons";
import { Spinner } from "../ui";

// Modo cinema: o vídeo do exercício em tela cheia, do tamanho máximo que cabe, com controles do próprio app.
// Por que existe: o player do YouTube esconde os botões quando o quadro é pequeno (Shorts na tela do treino) e a tela
// cheia dele nem sempre abre no iPhone. Aqui o quadro ocupa a tela toda e os botões são grandes, no polegar:
// reproduzir/pausar (toque no vídeo também), reiniciar, velocidade (câmera lenta para ver a técnica) e som.
// Se o vídeo não puder ser incorporado, o link "Abrir no YouTube" resolve.

const VELOCIDADES = [1, 0.5, 0.75];
const rotuloVel = (v) => `${String(v).replace(".", ",")}×`;

function Botao({ rotulo, onClick, children, ativo = false, grande = false }) {
  return (
    <button
      onClick={onClick}
      aria-label={rotulo}
      className={`flex flex-col items-center justify-center gap-0.5 rounded-cartao font-extrabold text-selo min-w-[64px] ${grande ? "h-[64px] w-[88px] bg-marca text-sobre-marca" : `h-[56px] border border-white/15 ${ativo ? "bg-white/25 text-white" : "bg-white/10 text-white"}`}`}
    >
      {children}
      {!grande && <span className="leading-none">{rotulo}</span>}
    </button>
  );
}

export default function VideoCinema({ url, titulo, onFechar }) {
  const id = youtubeId(url);
  const vertical = ehVertical(url);
  const palco = useRef(null);
  const frame = useRef(null);
  const [caixa, setCaixa] = useState(null);
  const [carregou, setCarregou] = useState(false); // até o player abrir, o quadro mostra "Carregando", não um retângulo preto vazio
  const [tocando, setTocando] = useState(true);
  const [mudo, setMudo] = useState(true);
  const [vel, setVel] = useState(1);
  const [pos, setPos] = useState({ t: 0, d: 0 });

  // Sem rolagem por trás, e Esc fecha.
  useEffect(() => {
    const anterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const tecla = (e) => e.key === "Escape" && onFechar();
    document.addEventListener("keydown", tecla);
    return () => {
      document.body.style.overflow = anterior;
      document.removeEventListener("keydown", tecla);
    };
  }, [onFechar]);

  // O maior quadro (9:16 ou 16:9) que cabe no palco.
  useLayoutEffect(() => {
    const el = palco.current;
    if (!el) return undefined;
    const razao = vertical ? 9 / 16 : 16 / 9;
    const medir = () => {
      const l = Math.min(el.clientWidth, el.clientHeight * razao);
      setCaixa({ largura: Math.floor(l), altura: Math.floor(l / razao) });
    };
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => ro.disconnect();
  }, [vertical]);

  // Estado do player (tempo, duração, tocando) para a barra de progresso e o botão de pausa.
  useEffect(() => {
    const ouvir = (e) => {
      if (e.origin !== "https://www.youtube-nocookie.com") return;
      let d = e.data;
      if (typeof d === "string") {
        try { d = JSON.parse(d); } catch { return; }
      }
      const info = d?.info;
      if (!info) return;
      if (typeof info.playerState === "number") setTocando(info.playerState === 1 || info.playerState === 3);
      if (typeof info.currentTime === "number" || typeof info.duration === "number") {
        setPos((p) => ({ t: info.currentTime ?? p.t, d: info.duration ?? p.d }));
      }
    };
    window.addEventListener("message", ouvir);
    return () => window.removeEventListener("message", ouvir);
  }, []);

  const cmd = (f, a) => comandoYT(frame.current, f, a);
  const alternar = () => {
    cmd(tocando ? "pauseVideo" : "playVideo");
    setTocando(!tocando);
  };
  const reiniciar = () => {
    cmd("seekTo", [0, true]);
    cmd("playVideo");
    setTocando(true);
  };
  const trocarVel = () => {
    const prox = VELOCIDADES[(VELOCIDADES.indexOf(vel) + 1) % VELOCIDADES.length];
    cmd("setPlaybackRate", [prox]);
    setVel(prox);
  };
  const trocarSom = () => {
    cmd(mudo ? "unMute" : "mute");
    setMudo(!mudo);
  };
  const irPara = (e) => {
    if (!pos.d) return;
    const r = e.currentTarget.getBoundingClientRect();
    const pct = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    cmd("seekTo", [pct * pos.d, true]);
  };

  const pct = pos.d ? Math.min(100, (pos.t / pos.d) * 100) : 0;
  const aberto = !id && linkValido(url) ? url : id ? `https://www.youtube.com/watch?v=${id}` : null;

  return (
    <div role="dialog" aria-modal="true" aria-label={`Vídeo: ${titulo}`} data-testid="video-cinema" className="fixed inset-0 z-[70] bg-black text-white flex flex-col pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
      <div className="flex items-center gap-1 px-2 h-[52px] flex-shrink-0">
        <button onClick={onFechar} aria-label="Fechar o vídeo" data-testid="cinema-fechar" className="w-12 h-12 flex items-center justify-center rounded-controle bg-white/10">
          <IconClose size={22} color="#fff" />
        </button>
        <div className="flex-1 min-w-0 px-2 text-corpo font-bold truncate">{titulo}</div>
        {aberto && (
          <a href={aberto} target="_blank" rel="noopener noreferrer" className="text-legenda font-bold text-white/70 px-3 min-h-[44px] flex items-center">
            Abrir no YouTube
          </a>
        )}
      </div>

      <div ref={palco} className="flex-1 min-h-0 flex items-center justify-center px-2">
        {id && caixa && (
          <div className="relative overflow-hidden bg-black rounded-cartao" style={{ width: caixa.largura, height: caixa.altura }}>
            <iframe
              ref={frame}
              key={id}
              className="absolute inset-0 w-full h-full"
              src={`${embedCinema(id)}&origin=${encodeURIComponent(window.location.origin)}`}
              title={`Vídeo: ${titulo}`}
              allow="autoplay; encrypted-media; picture-in-picture"
              referrerPolicy="strict-origin-when-cross-origin"
              onLoad={() => { setCarregou(true); ouvirYT(frame.current); }}
            />
            {!carregou && (
              <div role="status" data-testid="video-carregando" className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-superficie text-texto-2 pointer-events-none">
                <Spinner size={22} color="rgb(var(--cor-marca))" />
                <span className="text-apoio font-semibold">Carregando o vídeo…</span>
              </div>
            )}
            {/* O toque no vídeo reproduz/pausa (o iframe sozinho engoliria o toque). */}
            <button onClick={alternar} aria-label={tocando ? "Pausar" : "Reproduzir"} className="absolute inset-0 w-full h-full flex items-center justify-center">
              {!tocando && (
                <span className="w-16 h-16 rounded-cartao bg-black/55 flex items-center justify-center"><IconPlay size={28} color="#fff" filled /></span>
              )}
            </button>
          </div>
        )}
        {!id && aberto && <a href={aberto} target="_blank" rel="noopener noreferrer" className="rounded-cartao bg-marca text-sobre-marca font-extrabold px-5 py-3">Abrir vídeo em outra aba</a>}
      </div>

      <div className="flex-shrink-0 px-4 pt-2 pb-3">
        <button onClick={irPara} aria-label="Barra de progresso do vídeo" className="block w-full h-6 relative">
          <span className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-[5px] rounded-full bg-white/20 overflow-hidden">
            <span className="block h-full bg-marca" style={{ width: `${pct}%` }} />
          </span>
        </button>
        <div className="flex items-center justify-center gap-3 mt-1.5">
          <Botao rotulo="Reiniciar" onClick={reiniciar}><span className="text-numero-medio leading-none" aria-hidden="true">↺</span></Botao>
          <Botao rotulo={tocando ? "Pausar" : "Reproduzir"} onClick={alternar} grande>
            {tocando ? <IconPause size={28} color="rgb(var(--cor-on-marca))" /> : <IconPlay size={28} color="rgb(var(--cor-on-marca))" filled />}
          </Botao>
          <Botao rotulo="Velocidade" onClick={trocarVel} ativo={vel !== 1}><span className="font-num text-secao leading-none">{rotuloVel(vel)}</span></Botao>
          <Botao rotulo="Som" onClick={trocarSom} ativo={!mudo}><span className="font-num text-secao leading-none">{mudo ? "OFF" : "ON"}</span></Botao>
        </div>
      </div>
    </div>
  );
}
