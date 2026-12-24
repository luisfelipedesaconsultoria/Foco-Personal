import React, { useEffect, useRef, useState } from "react";
import { Sheet, Spinner, TextoDestacado } from "./ui";
import { useToast } from "./Toast";
import { gerarImagem, temaDoApp, FORMATOS_IMAGEM } from "../lib/cartaoImagem";
import { entregarArquivo } from "../lib/entregarArquivo";
import { IconSend } from "../icons";

// Botão "Compartilhar imagem": abre uma prévia do PNG, deixa escolher o formato (feed, story, quadrado) e,
// quando a imagem tem números pessoais, se eles aparecem. Depois abre o menu de compartilhar do aparelho.
export default function CompartilharImagem({ tipo, dados, nomeArquivo = "foco-personal", titulo = "Meu progresso", rotulo = "Compartilhar imagem", className = "", sensivel = false }) {
  const [aberto, setAberto] = useState(false);
  return (
    <>
      <button onClick={() => setAberto(true)} aria-label={rotulo || "Compartilhar imagem"} className={className || "inline-flex items-center gap-1.5 min-h-[44px] text-apoio font-bold text-marca-texto"}>
        <IconSend size={14} /> {rotulo}
      </button>
      {aberto && <Previa tipo={tipo} dados={dados} nomeArquivo={nomeArquivo} titulo={titulo} sensivel={sensivel} onClose={() => setAberto(false)} />}
    </>
  );
}

function Previa({ tipo, dados, nomeArquivo, titulo, sensivel, onClose }) {
  const toast = useToast();
  const [formato, setFormato] = useState("feed");
  const [mostrar, setMostrar] = useState(true);
  const [tema, setTema] = useState(temaDoApp);
  const [url, setUrl] = useState(null);
  const [blob, setBlob] = useState(null);
  const [gerando, setGerando] = useState(true);
  const [erro, setErro] = useState("");
  const [fotosOmitidas, setFotosOmitidas] = useState(false);
  const contador = useRef(0);

  useEffect(() => {
    const id = ++contador.current;
    setGerando(true);
    setErro("");
    gerarImagem(tipo, dados, { formato, tema, ocultar: sensivel && !mostrar })
      .then(({ blob: b, fotosOmitidas: omitidas }) => {
        if (id !== contador.current) return;
        setBlob(b);
        setFotosOmitidas(omitidas);
        setUrl((antiga) => {
          if (antiga) URL.revokeObjectURL(antiga);
          return URL.createObjectURL(b);
        });
      })
      .catch(() => id === contador.current && setErro("Não foi possível criar a imagem agora."))
      .finally(() => id === contador.current && setGerando(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formato, mostrar, tema, tipo]);
  useEffect(() => () => url && URL.revokeObjectURL(url), [url]);

  const enviar = async () => {
    if (!blob) return;
    try {
      const r = await entregarArquivo(blob, `${nomeArquivo}-${formato}.png`, titulo);
      if (r === "baixado") toast("Imagem salva. Poste nas suas redes.", "ok");
      if (r !== "cancelado") onClose();
    } catch {
      toast("Não foi possível compartilhar agora.");
    }
  };

  const formatoAtual = FORMATOS_IMAGEM.find((f) => f.id === formato);
  return (
    <Sheet title="Compartilhar imagem" onClose={onClose}>
      <div className="flex gap-2 mb-3" role="radiogroup" aria-label="Formato da imagem">
        {FORMATOS_IMAGEM.map((f) => (
          <button key={f.id} role="radio" aria-checked={formato === f.id} onClick={() => setFormato(f.id)} className={`flex-1 min-h-[44px] rounded-controle text-apoio font-bold ${formato === f.id ? "bg-texto text-fundo" : "bg-superficie-2 text-texto-2"}`}>
            {f.rotulo}
          </button>
        ))}
      </div>
      <div className="flex gap-2 mb-3" role="radiogroup" aria-label="Visual da imagem">
        {[["escuro", "Fundo escuro"], ["claro", "Fundo claro"]].map(([id, nome]) => (
          <button key={id} role="radio" aria-checked={tema === id} onClick={() => setTema(id)} className={`flex-1 min-h-[44px] rounded-controle text-apoio font-bold ${tema === id ? "bg-texto text-fundo" : "bg-superficie-2 text-texto-2"}`}>
            {nome}
          </button>
        ))}
      </div>
      <div className="rounded-cartao bg-superficie-2 flex items-center justify-center overflow-hidden mx-auto" style={{ aspectRatio: `${formatoAtual.largura} / ${formatoAtual.altura}`, maxHeight: "46vh" }}>
        {gerando && !url ? <Spinner size={22} /> : url ? <img src={url} alt="Prévia da imagem para compartilhar" className="w-full h-full object-contain" /> : null}
      </div>
      {erro && <div role="alert" className="text-apoio text-erro mt-3">{erro}</div>}
      {fotosOmitidas && <TextoDestacado compacto className="mt-3" texto={"As fotos não puderam entrar na imagem neste aparelho. O restante foi gerado normalmente."} />}
      {sensivel && (
        <label className="flex items-center gap-3 mt-4 min-h-[44px] text-corpo font-semibold">
          <input type="checkbox" checked={mostrar} onChange={(e) => setMostrar(e.target.checked)} className="w-5 h-5 accent-[rgb(var(--cor-marca))]" />
          Mostrar peso, medidas e valores
        </label>
      )}
      <button onClick={enviar} disabled={!blob || gerando} className="btn-3d w-full mt-4 min-h-[54px] rounded-cartao bg-marca text-sobre-marca font-extrabold text-corpo disabled:opacity-50 flex items-center justify-center gap-2">
        <IconSend size={16} /> Compartilhar ou salvar
      </button>
    </Sheet>
  );
}
