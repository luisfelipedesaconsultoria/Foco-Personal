import React, { useState } from "react";
import { youtubeId, miniatura, embedUrl, embedLoop, embedPalco, linkValido, ehVertical } from "../lib/youtube";
import { IconPlay, IconExpand } from "../icons";

// Vídeo de execução de um exercício.
// - Padrão: mostra a miniatura e só carrega o player quando a pessoa toca (a página fica leve).
// - `autoplay`: a demonstração já aparece rodando, sem som e em repetição (tela de treino).
// Vídeos na vertical (Shorts) ganham um quadro de celular, limitado em altura para caber na tela.
// - `onAmpliar` (só vídeo vertical): o quadro repete sem som e sem os controles do YouTube (num quadro pequeno eles ficam
//   cortados); o toque em qualquer ponto chama onAmpliar, que abre o modo cinema (VideoCinema) com controles do app.
// Link de outro site: botão que abre em outra aba.
export default function VideoExercicio({ url, titulo = "exercício", onPlay, autoplay = false, encaixar = false, onAmpliar }) {
  const [tocando, setTocando] = useState(autoplay);
  const id = youtubeId(url);
  const vertical = ehVertical(url);
  const palco = !!onAmpliar && vertical;

  if (id) {
    // `encaixar` ({ largura, altura }): o quadro já vem do tamanho exato que cabe no espaço reservado pelo pai (a tela do exercício não rola).
    const quadro = encaixar
      ? { width: encaixar.largura, height: encaixar.altura }
      : vertical ? { aspectRatio: "9 / 16", height: "min(46vh, 400px)", margin: "0 auto" } : undefined;
    return (
      <div className={`relative overflow-hidden bg-black border border-linha rounded-cartao ${vertical || encaixar ? "" : "w-full aspect-video"}`} style={quadro}>
        {tocando ? (
          <iframe
            key={id}
            className="absolute inset-0 w-full h-full"
            src={palco ? embedPalco(id) : autoplay ? embedLoop(id) : embedUrl(id)}
            title={`Vídeo: ${titulo}`}
            allow="accelerometer; autoplay; encrypted-media; picture-in-picture"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
        ) : (
          <button onClick={() => { setTocando(true); onPlay?.(); }} aria-label={`Assistir ao vídeo: ${titulo}`} className="absolute inset-0 w-full h-full group">
            <img src={miniatura(id)} alt="" loading="lazy" className="w-full h-full object-cover opacity-90" />
            <span className="absolute inset-0 flex items-center justify-center bg-black/25">
              <span className="w-16 h-16 rounded-controle bg-marca text-sobre-marca flex items-center justify-center group-active:scale-95 transition-transform">
                <IconPlay size={26} color="rgb(var(--cor-on-marca))" filled />
              </span>
            </span>
          </button>
        )}
        {palco && tocando && (
          <button onClick={onAmpliar} aria-label={`Ampliar o vídeo: ${titulo}`} data-testid="ampliar-video" className="absolute inset-0 w-full h-full flex items-start justify-end p-2">
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-controle bg-black/65 text-white"><IconExpand size={16} color="#fff" /></span>
          </button>
        )}
      </div>
    );
  }

  if (linkValido(url)) {
    return (
      <a href={url} target="_blank" rel="noopener noreferrer" className="block w-full rounded-cartao border-2 border-linha px-4 py-3.5 text-center text-corpo font-bold text-marca-texto">
        Abrir vídeo em outra aba
      </a>
    );
  }
  return null;
}
