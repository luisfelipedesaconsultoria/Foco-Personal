import React, { useRef, useState } from "react";
import { useAuth } from "../hooks/useAuth";
import { prepararFoto, enviarFotoAvaliacao } from "../lib/fotosAvaliacao";
import { Spinner } from "./ui";
import { IconCamera } from "../icons";

// Um espaço de foto da avaliação (frente, lado, costas...): abre a câmera do celular ou a galeria,
// reduz a imagem e sobe para a pasta de quem está enviando. Devolve { path, previa } ao formulário.
export default function CampoFoto({ rotulo, valor, onChange }) {
  const { isDemo } = useAuth();
  const entrada = useRef(null);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");

  const escolher = async (e) => {
    const arquivo = e.target.files?.[0];
    e.target.value = "";
    if (!arquivo) return;
    setErro("");
    setEnviando(true);
    try {
      const blob = await prepararFoto(arquivo);
      const previa = URL.createObjectURL(blob);
      const path = isDemo ? `demo/${Date.now()}.jpg` : await enviarFotoAvaliacao(blob);
      onChange({ path, previa });
    } catch (err) {
      setErro(err.message || "Não foi possível enviar a foto.");
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div>
      <div className="text-legenda font-bold text-texto-2 mb-1">{rotulo}</div>
      <button type="button" onClick={() => entrada.current?.click()} disabled={enviando} aria-label={`Foto: ${rotulo}`} className="relative w-full aspect-[3/4] max-h-64 rounded-cartao border-2 border-dashed border-linha bg-superficie-2 flex items-center justify-center overflow-hidden">
        {valor?.previa ? (
          <img src={valor.previa} alt={`Prévia: ${rotulo}`} className="w-full h-full object-cover" />
        ) : enviando ? (
          <Spinner size={22} color="rgb(var(--cor-marca))" />
        ) : (
          <span className="flex flex-col items-center gap-1.5 text-texto-2 text-apoio font-bold">
            <IconCamera size={24} /> Tirar ou escolher foto
          </span>
        )}
        {valor?.previa && !enviando && <span className="absolute bottom-2 right-2 text-legenda font-bold bg-black/60 text-white px-2.5 py-1 rounded-controle">Trocar</span>}
      </button>
      {/* Sem "capture": o celular pergunta se é câmera ou galeria. Com "capture" ele abre só a câmera. */}
      <input ref={entrada} type="file" accept="image/*" className="hidden" onChange={escolher} aria-hidden="true" tabIndex={-1} />
      {erro && <div role="alert" className="text-legenda text-erro font-bold mt-1">{erro}</div>}
    </div>
  );
}
