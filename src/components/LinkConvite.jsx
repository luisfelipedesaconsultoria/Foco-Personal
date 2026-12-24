import React, { useState } from "react";
import { PrimaryButton, OutlineButton } from "./ui";
import { useToast } from "./Toast";
import { whatsappUrl } from "../lib/format";
import { IconCopy, IconCheck, IconSend } from "../icons";

// Mostra o link de acesso gerado e oferece copiar ou mandar pelo WhatsApp
// (o canal que treinador e aluno realmente usam). O link é uma credencial de
// login: só aparece aqui, para quem acabou de gerá-lo.
export default function LinkConvite({ link, nome, telefone, papel = "aluno" }) {
  const toast = useToast();
  const [copiado, setCopiado] = useState(false);

  const mensagem = `Oi${nome ? `, ${String(nome).split(" ")[0]}` : ""}! Aqui está seu acesso ao Foco Personal ${papel === "treinador" ? "(painel do treinador)" : "(seu acompanhamento)"}. Toque no link para entrar e criar sua senha. Depois é só usar seu e-mail e a senha que você escolher: ${link}`;

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 1500);
    } catch {
      toast("Não foi possível copiar. Selecione o link e copie manualmente.");
    }
  };

  return (
    <div>
      <div className="text-legenda text-texto-2 mb-2">Link de acesso gerado. Ele vale para um único acesso: envie só para {nome || "a pessoa certa"}. No primeiro acesso, a pessoa cria a própria senha.</div>
      <div className="bg-superficie border border-linha rounded-controle p-3 text-legenda break-all mb-3 select-all">{link}</div>
      <a href={whatsappUrl(telefone, mensagem)} target="_blank" rel="noopener noreferrer" className="block">
        <PrimaryButton type="button" tabIndex={-1}>
          <IconSend size={16} color="rgb(var(--cor-on-marca))" /> Enviar pelo WhatsApp
        </PrimaryButton>
      </a>
      <OutlineButton onClick={copiar}>
        {copiado ? <IconCheck size={16} /> : <IconCopy size={16} />} {copiado ? "Copiado" : "Copiar link"}
      </OutlineButton>
    </div>
  );
}
