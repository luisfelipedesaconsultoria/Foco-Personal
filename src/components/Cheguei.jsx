import React, { useState } from "react";
import { useApiPost } from "../hooks/useData";
import { useToast } from "./Toast";
import { Spinner } from "./ui";
import { IconCheck, IconPin } from "../icons";

// "Cheguei": o aluno avisa que está no local. A presença de hoje fica marcada e o personal recebe o aviso (se quiser).
// `variante="heroi"`: botão escuro para ficar sobre o bloco na cor da marca (Início do aluno); o padrão é o botão cheio da Agenda.
export default function Cheguei({ variante = "cheio", className = "" }) {
  const post = useApiPost();
  const toast = useToast();
  const [feito, setFeito] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const chegar = async () => {
    setOcupado(true);
    try {
      const r = await post("/api/presenca?acao=cheguei");
      setFeito(true);
      toast(r?.jaTinha ? "Você já está marcado hoje." : "Presença marcada. Seu personal foi avisado.", "ok");
    } catch (err) {
      toast(err.message || "Não foi possível marcar agora.");
    } finally {
      setOcupado(false);
    }
  };
  const heroi = variante === "heroi";
  return (
    <button
      onClick={chegar}
      disabled={ocupado || feito}
      data-testid="cheguei"
      className={`btn-3d w-full rounded-[14px] flex items-center justify-center gap-2.5 font-extrabold bg-green text-onGreen disabled:opacity-80 ${heroi ? "min-h-[54px] text-[0.9375rem]" : "mt-4 min-h-[60px] font-display text-[1.0625rem]"} ${className}`}
    >
      {ocupado ? <Spinner size={20} color="rgb(var(--c-on-marca))" /> : <>{heroi && !feito ? <IconPin size={20} /> : <IconCheck size={20} />} {feito ? "Presença de hoje marcada" : heroi ? "Cheguei" : "Cheguei para o treino"}</>}
    </button>
  );
}
