import React, { useState } from "react";
import { useAuth } from "../hooks/useAuth";
import { useToast } from "./Toast";
import { OutlineButton, Spinner } from "./ui";

// Botão do perfil: manda para o e-mail da própria conta um link para criar
// uma senha nova. Não aparece no modo demonstração (não há conta de verdade).
export default function RedefinirSenha() {
  const { firebaseUser, resetPassword, isDemo } = useAuth();
  const toast = useToast();
  const [enviando, setEnviando] = useState(false);

  if (isDemo || !firebaseUser?.email) return null;

  const enviar = async () => {
    setEnviando(true);
    try {
      await resetPassword(firebaseUser.email);
      toast(`Enviamos um e-mail para ${firebaseUser.email} para você criar uma senha nova.`, "ok");
    } catch (err) {
      toast(err.message || "Não foi possível enviar o e-mail.");
    } finally {
      setEnviando(false);
    }
  };

  return (
    <OutlineButton onClick={enviar} disabled={enviando}>
      {enviando ? <Spinner size={15} /> : null} Redefinir minha senha por e-mail
    </OutlineButton>
  );
}
