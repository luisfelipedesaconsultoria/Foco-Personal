import React, { useState } from "react";
import { youtubeId, miniatura, embedUrl, linkValido } from "../lib/youtube";
import { IconPlay } from "../icons";

// Vídeo de execução de um exercício. Link do YouTube: mostra a miniatura e só
// carrega o player quando a pessoa toca (a página fica leve e sem rastreio
// antes disso). Outro tipo de link: botão que abre em outra aba.
export default function VideoExercicio({ url, titulo = "exercício", onPlay }) {
  const [tocando, setTocando] = useState(false);
  const id = youtubeId(url);

  if (id) {
    return (
      <div className="relative w-full aspect-video rounded-2xl overflow-hidden bg-black border border-line">
        {tocando ? (
          <iframe
            className="absolute inset-0 w-full h-full"
            src={embedUrl(id)}
            title={`Vídeo: ${titulo}`}
            allow="accelerometer; autoplay; encrypted-media; picture-in-picture"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
        ) : (
          <button onClick={() => { setTocando(true); onPlay?.(); }} aria-label={`Assistir ao vídeo: ${titulo}`} className="absolute inset-0 w-full h-full group">
            <img src={miniatura(id)} alt="" loading="lazy" className="w-full h-full object-cover opacity-90" />
            <span className="absolute inset-0 flex items-center justify-center bg-black/25">
              <span className="w-16 h-16 rounded-full bg-green text-onGreen flex items-center justify-center shadow-glow group-active:scale-95 transition-transform">
                <IconPlay size={26} color="rgb(var(--c-on-marca))" filled />
              </span>
            </span>
          </button>
        )}
      </div>
    );
  }

  if (linkValido(url)) {
    return (
      <a href={url} target="_blank" rel="noopener noreferrer" className="block w-full rounded-2xl border-2 border-line px-4 py-3.5 text-center text-[0.875rem] font-bold text-greenText">
        Abrir vídeo em outra aba
      </a>
    );
  }
  return null;
}
