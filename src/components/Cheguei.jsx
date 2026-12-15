import React, { useState } from "react";
import { useApiPost } from "../hooks/useData";
import { useToast } from "./Toast";
import { Spinner } from "./ui";
import { IconCheck } from "../icons";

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
      className={`btn-3d w-full rounded-[20px] flex items-center justify-center gap-2.5 font-extrabold disabled:opacity-80 ${heroi ? "min-h-[54px] text-[0.875rem] uppercase tracking-[0.04em]" : "mt-4 min-h-[60px] bg-green text-onGreen font-display text-[1.0625rem]"} ${className}`}
      style={heroi ? { background: "rgb(var(--c-on-marca))", color: "rgb(var(--c-marca-texto))" } : undefined}
    >
      {ocupado ? <Spinner size={20} color={heroi ? "rgb(var(--c-marca-texto))" : "rgb(var(--c-on-marca))"} /> : <><IconCheck size={20} color={heroi ? "rgb(var(--c-marca-texto))" : "rgb(var(--c-on-marca))"} /> {feito ? "Presença de hoje marcada" : heroi ? "Cheguei" : "Cheguei para o treino"}</>}
    </button>
  );
}
