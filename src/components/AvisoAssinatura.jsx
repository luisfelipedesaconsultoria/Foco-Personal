import React, { useState } from "react";
import { useApiPost } from "../hooks/useData";
import { useToast } from "./Toast";
import { diasAte } from "../lib/format";

// Faixa no topo do painel do treinador:
//  - trial vencido: o painel fica só para consulta e o treinador é convidado a assinar;
//  - trial nos últimos 3 dias: aviso de que está acabando.
// O botão só registra o pedido; o admin ativa o plano e o treinador volta a editar.
export default function AvisoAssinatura({ treinador }) {
  const post = useApiPost();
  const toast = useToast();
  const [pedido, setPedido] = useState(!!treinador?.assinaturaSolicitada);
  const [enviando, setEnviando] = useState(false);

  if (!treinador || treinador.plano === "ativo") return null;

  const vencido = !!treinador.somenteLeitura;
  const dias = diasAte(treinador.trialTerminaEm);
  const acabando = !vencido && dias != null && dias <= 3;
  if (!vencido && !acabando) return null;

  const pedirAssinatura = async () => {
    setEnviando(true);
    try {
      await post("/api/assinatura", {});
      setPedido(true);
      toast("Pedido enviado. Você será avisado quando o plano for ativado.", "ok");
    } catch (err) {
      toast(err.message || "Não foi possível enviar o pedido.");
    } finally {
      setEnviando(false);
    }
  };

  const cor = vencido ? "#FF7A45" : "#E8A23D";

  return (
    <div role={vencido ? "alert" : "status"} className="mx-[18px] mt-4 rounded-2xl border p-3.5" style={{ borderColor: `${cor}66`, background: `${cor}14` }}>
      <div className="font-bold text-[0.78125rem]" style={{ color: cor }}>
        {vencido ? "Seu período de teste terminou" : dias <= 0 ? "Seu teste termina hoje" : `Seu teste termina em ${dias} ${dias === 1 ? "dia" : "dias"}`}
      </div>
      <div className="text-[0.75rem] text-muted mt-1 leading-relaxed">
        {vencido
          ? "Você pode consultar tudo, mas não cadastrar nem alterar nada até assinar. Seus alunos continuam com acesso normal."
          : "Assine para continuar cadastrando alunos e montando treinos sem interrupção."}
      </div>
      {pedido ? (
        <div className="text-[0.75rem] font-bold mt-2.5 text-greenText">Pedido de assinatura enviado. Aguarde o contato.</div>
      ) : (
        <button onClick={pedirAssinatura} disabled={enviando} className="mt-2.5 text-[0.75rem] font-extrabold rounded-full px-4 py-2 disabled:opacity-60" style={{ background: cor, color: "rgb(var(--c-surface2))" }}>
          {enviando ? "Enviando…" : "Quero assinar"}
        </button>
      )}
    </div>
  );
}
