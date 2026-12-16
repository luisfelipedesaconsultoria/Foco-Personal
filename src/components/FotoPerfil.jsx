import React, { useRef, useState } from "react";
import { Avatar, Spinner } from "./ui";
import { useAuth } from "../hooks/useAuth";
import { useToast } from "./Toast";
import { enviarFoto, removerFoto } from "../lib/foto";
import { IconCamera } from "../icons";

// Foto de perfil de qualquer papel: toque para escolher da galeria ou tirar uma
// foto na hora. No modo demonstração a foto só aparece nesta tela (não é salva).
export default function FotoPerfil({ nome, fotoUrl, tamanho = 84, onMudou, detalhe }) {
  const { isDemo, refreshProfile } = useAuth();
  const toast = useToast();
  const inputRef = useRef(null);
  const [enviando, setEnviando] = useState(false);
  const [local, setLocal] = useState(undefined); // undefined = usa a do perfil; null = removida
  const atual = local === undefined ? fotoUrl : local;
  const iniciais = String(nome || "?").trim().split(/\s+/).slice(0, 2).map((p) => p[0]).join("").toUpperCase();

  const aplicar = async (url) => {
    setLocal(url);
    onMudou?.(url);
    if (!isDemo) await refreshProfile?.();
  };

  const escolher = async (e) => {
    const arquivo = e.target.files?.[0];
    e.target.value = "";
    if (!arquivo) return;
    setEnviando(true);
    try {
      if (isDemo) {
        await aplicar(URL.createObjectURL(arquivo));
        toast("Modo demonstração: a foto aparece só aqui e não é salva.", "ok");
      } else {
        await aplicar(await enviarFoto(arquivo));
        toast("Foto atualizada.", "ok");
      }
    } catch (err) {
      toast(err.message || "Não foi possível atualizar a foto.");
    } finally {
      setEnviando(false);
    }
  };

  const remover = async () => {
    setEnviando(true);
    try {
      if (!isDemo) await removerFoto();
      await aplicar(null);
      toast("Foto removida.", "ok");
    } catch (err) {
      toast(err.message || "Não foi possível remover a foto.");
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="flex items-center gap-4">
      <div className="relative flex-shrink-0">
        <Avatar initials={iniciais} src={atual} size={tamanho} />
        <button
          onClick={() => inputRef.current?.click()}
          disabled={enviando}
          aria-label={atual ? "Trocar foto de perfil" : "Adicionar foto de perfil"}
          className="absolute -bottom-1 -right-1 w-9 h-9 rounded-[12px] bg-green text-onGreen border-2 border-bg flex items-center justify-center disabled:opacity-60"
        >
          {enviando ? <Spinner size={15} color="rgb(var(--c-on-marca))" /> : <IconCamera size={16} color="rgb(var(--c-on-marca))" />}
        </button>
        <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={escolher} aria-label="Escolher foto de perfil" />
      </div>
      <div className="min-w-0">
        <div className="font-bold text-[0.9375rem] break-words">{nome}</div>
        {detalhe && <div className="text-[0.75rem] text-muted capitalize">{detalhe}</div>}
        <div className="flex items-center gap-3 mt-1">
          <button onClick={() => inputRef.current?.click()} disabled={enviando} className="min-h-[36px] text-[0.8125rem] font-bold text-greenText">
            {atual ? "Trocar foto" : "Adicionar foto"}
          </button>
          {atual && (
            <button onClick={remover} disabled={enviando} className="min-h-[36px] text-[0.8125rem] font-bold text-muted">
              Remover
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
