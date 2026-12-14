import React, { useEffect, useRef, useState } from "react";
import { useRecados, useRecadoAcoes } from "../hooks/useData";
import VideoExercicio from "./VideoExercicio";
import { Spinner } from "./ui";
import { suave } from "../lib/tema";
import { youtubeId } from "../lib/youtube";
import { IconPlay } from "../icons";

const quando = (iso) => {
  const dias = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
  if (dias <= 0) return "hoje";
  if (dias === 1) return "ontem";
  if (dias < 30) return `há ${dias} dias`;
  return new Date(iso).toLocaleDateString("pt-BR");
};

// Vídeo gravado pelo próprio treinador (arquivo no Storage): pede um link
// temporário à API só quando a pessoa toca em assistir.
function PlayerArquivo({ recadoId, titulo, onPlay }) {
  const { linkDoArquivo } = useRecadoAcoes();
  const [url, setUrl] = useState(null);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState("");

  const abrir = async () => {
    setCarregando(true);
    setErro("");
    try {
      const r = await linkDoArquivo(recadoId);
      if (!r?.url) throw new Error("Vídeo indisponível no modo demonstração.");
      setUrl(r.url);
      onPlay?.();
    } catch (err) {
      setErro(err.message || "Não foi possível abrir o vídeo agora.");
    } finally {
      setCarregando(false);
    }
  };

  if (url) {
    return <video className="w-full aspect-video rounded-2xl bg-black border border-line" src={url} controls autoPlay playsInline preload="metadata" aria-label={`Vídeo: ${titulo}`} />;
  }
  return (
    <>
      <button onClick={abrir} disabled={carregando} aria-label={`Assistir ao recado: ${titulo}`} className="relative w-full aspect-video rounded-2xl overflow-hidden border border-line bg-black group">
        <span className="absolute inset-0" style={{ background: "linear-gradient(135deg, rgb(var(--c-marca) / 0.55), rgb(0 0 0 / 0.9))" }} />
        <span className="absolute inset-0 flex items-center justify-center">
          <span className="w-16 h-16 rounded-full bg-green text-onGreen flex items-center justify-center shadow-glow group-active:scale-95 transition-transform">
            {carregando ? <Spinner size={22} color="rgb(var(--c-on-marca))" /> : <IconPlay size={26} color="rgb(var(--c-on-marca))" filled />}
          </span>
        </span>
      </button>
      {erro && <div className="text-[0.8125rem] text-coral mt-2">{erro}</div>}
    </>
  );
}

// Card da tela inicial do aluno: o recado em vídeo do treinador (boas-vindas,
// explicação, correção). Mostra o mais novo; os anteriores ficam numa fileira.
export default function RecadoCard() {
  const { data } = useRecados();
  const { marcarVisto } = useRecadoAcoes();
  const lista = data?.recados || [];
  const [indice, setIndice] = useState(0);
  const [vistosAgora, setVistosAgora] = useState({});
  const jaMarcou = useRef(new Set());

  // Abre no mais novo que ainda não foi visto (senão no mais recente).
  useEffect(() => {
    const primeiroNovo = lista.findIndex((r) => !r.visto);
    setIndice(primeiroNovo >= 0 ? primeiroNovo : 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lista.length]);

  if (!lista.length) return null;
  const r = lista[Math.min(indice, lista.length - 1)];
  const novo = !r.visto && !vistosAgora[r.id];

  const aoAssistir = () => {
    if (jaMarcou.current.has(r.id)) return;
    jaMarcou.current.add(r.id);
    setVistosAgora((v) => ({ ...v, [r.id]: true }));
    marcarVisto(r.id).catch(() => jaMarcou.current.delete(r.id));
  };

  return (
    <section
      aria-label="Recado do seu treinador"
      className="mt-4 rounded-[26px] border border-line p-4 shadow-card"
      style={{ background: `linear-gradient(150deg, ${suave("rgb(var(--c-marca))", 26)}, rgb(var(--c-surface)) 70%)` }}
    >
      <div className="flex items-center gap-2 mb-3">
        <span className="text-[0.75rem] font-extrabold tracking-wider uppercase px-2.5 py-1 rounded-full bg-surface/80 text-ink">Do seu treinador</span>
        {novo && <span className="text-[0.75rem] font-extrabold px-2.5 py-1 rounded-full bg-green text-onGreen">Novo</span>}
        {r.pessoal && <span className="text-[0.75rem] font-bold px-2.5 py-1 rounded-full bg-surface/80 text-greenText">Para você</span>}
        <span className="text-[0.75rem] text-muted ml-auto">{quando(r.criadoEm)}</span>
      </div>

      {/* key: ao trocar de recado o player volta ao estado inicial */}
      {r.youtubeUrl && youtubeId(r.youtubeUrl) ? (
        <VideoExercicio key={r.id} url={r.youtubeUrl} titulo={r.titulo} onPlay={aoAssistir} />
      ) : r.temArquivo ? (
        <PlayerArquivo key={r.id} recadoId={r.id} titulo={r.titulo} onPlay={aoAssistir} />
      ) : null}

      <h2 className="font-display font-bold text-[1.125rem] leading-tight mt-3.5">{r.titulo}</h2>
      {r.mensagem && <p className="text-[0.875rem] text-muted leading-relaxed mt-1.5">{r.mensagem}</p>}

      {lista.length > 1 && (
        <div className="mt-3.5">
          <div className="text-[0.75rem] font-extrabold tracking-wider uppercase text-muted mb-2">Outros recados</div>
          <div className="fileira">
            {lista.map((x, i) =>
              i === indice ? null : (
                <button key={x.id} onClick={() => setIndice(i)} className="flex-shrink-0 max-w-[200px] text-left rounded-2xl border border-line bg-surface px-3.5 py-2.5 min-h-[44px]">
                  <span className="block text-[0.8125rem] font-bold break-words">{x.titulo}</span>
                  <span className="block text-[0.75rem] text-muted">{quando(x.criadoEm)}{!x.visto && !vistosAgora[x.id] ? " · novo" : ""}</span>
                </button>
              )
            )}
          </div>
        </div>
      )}
    </section>
  );
}
