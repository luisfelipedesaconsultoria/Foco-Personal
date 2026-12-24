import React, { useState } from "react";
import { BotaoPequeno } from "./ui";
import { sendEmailVerification } from "firebase/auth";
import { useAuth } from "../hooks/useAuth";
import { useToast } from "./Toast";
import { auth } from "../lib/firebase";
import { CORES } from "../lib/cores";
import { suave } from "../lib/tema";

// Faixa persistente "confirme seu e-mail" no painel do personal, até a conta ter o e-mail confirmado (`emailVerified`).
// Não bloqueia nada nem o teste: um e-mail digitado errado não pode virar uma conta fantasma sem ninguém perceber (A5).
export default function AvisoEmail() {
  const { firebaseUser, isDemo } = useAuth();
  const toast = useToast();
  const [, forcar] = useState(0);
  const [ocupado, setOcupado] = useState(false);
  if (isDemo || !firebaseUser || !firebaseUser.email || firebaseUser.emailVerified) return null;

  const reenviar = async () => {
    setOcupado(true);
    try {
      await sendEmailVerification(auth.currentUser);
      toast(`Mandamos um novo link para ${firebaseUser.email}.`, "ok");
    } catch (err) {
      toast(err?.code === "auth/too-many-requests" ? "Já mandamos há pouco. Espere alguns minutos e tente de novo." : "Não foi possível reenviar agora.");
    } finally {
      setOcupado(false);
    }
  };
  // Depois de tocar no link do e-mail, o aparelho só sabe disso ao reler a conta.
  const jaConfirmei = async () => {
    setOcupado(true);
    try {
      await auth.currentUser.reload();
      if (auth.currentUser.emailVerified) toast("E-mail confirmado. Obrigado!", "ok");
      else toast("Ainda não apareceu como confirmado. Toque no link do e-mail e tente de novo.");
      forcar((n) => n + 1);
    } catch {
      toast("Não foi possível conferir agora.");
    } finally {
      setOcupado(false);
    }
  };

  return (
    <div role="status" data-testid="aviso-email" className="mx-[18px] mt-4 rounded-cartao border p-3.5" style={{ borderColor: suave(CORES.alerta, 40), background: suave(CORES.alerta, 8) }}>
      <div className="font-bold text-legenda" style={{ color: CORES.alerta }}>Confirme seu e-mail</div>
      <div className="text-legenda text-texto-2 mt-1 leading-relaxed break-words">Mandamos um link para <b>{firebaseUser.email}</b>. Se o endereço estiver errado, você pode ficar sem os avisos da sua conta.</div>
      <div className="flex flex-wrap gap-2 mt-2.5">
        <BotaoPequeno type="button" onClick={reenviar} disabled={ocupado}>Reenviar e-mail</BotaoPequeno>
        <BotaoPequeno type="button" onClick={jaConfirmei} disabled={ocupado}>Já confirmei</BotaoPequeno>
      </div>
    </div>
  );
}
