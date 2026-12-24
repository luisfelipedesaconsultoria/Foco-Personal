import React, { useState } from "react";
import { PrimaryButton, OutlineButton } from "./ui";
import { useToast } from "./Toast";
import { whatsappUrl } from "../lib/format";
import { IconCopy, IconCheck, IconSend } from "../icons";

// Acesso pronto do aluno cadastrado pelo personal: endereço do app, e-mail e senha provisória, com a mensagem já
// escrita para mandar pelo WhatsApp (o canal que personal e aluno realmente usam). A senha só aparece aqui, para quem
// acabou de gerá-la: no primeiro acesso o aluno troca por uma dele.
export function mensagemDeAcesso({ nome, email, senha, appUrl, marca }) {
  const primeiro = String(nome || "").trim().split(/\s+/)[0];
  return [
    `Oi${primeiro ? `, ${primeiro}` : ""}! Seu acesso ao ${marca || "Foco Personal"} está pronto.`,
    "",
    `1. Abra: ${appUrl}`,
    `2. Entre com o e-mail: ${email}`,
    `3. Senha provisória: ${senha}`,
    "",
    "No primeiro acesso você cria a sua própria senha.",
  ].join("\n");
}

function Linha({ rotulo, valor, grande = false, onCopiar, copiado, testid }) {
  return (
    <div className="flex items-center gap-3 py-2.5 border-b border-linha last:border-0">
      <div className="min-w-0 flex-1">
        <div className="text-selo font-extrabold tracking-wider uppercase text-texto-2">{rotulo}</div>
        <div data-testid={testid} className={`select-all break-all ${grande ? "font-num text-numero-grande leading-tight tracking-[0.08em] text-texto" : "text-corpo font-semibold"}`}>
          {valor}
        </div>
      </div>
      <button type="button" onClick={onCopiar} aria-label={`Copiar ${rotulo.toLowerCase()}`} className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-controle text-texto-2 toque">
        {copiado ? <IconCheck size={18} color="rgb(var(--cor-marca-texto))" /> : <IconCopy size={18} />}
      </button>
    </div>
  );
}

export default function AcessoAluno({ nome, email, telefone, senha, appUrl, marca }) {
  const toast = useToast();
  const [copiado, setCopiado] = useState("");
  const mensagem = mensagemDeAcesso({ nome, email, senha, appUrl, marca });

  const copiar = (chave, texto) => async () => {
    try {
      await navigator.clipboard.writeText(texto);
      setCopiado(chave);
      setTimeout(() => setCopiado((c) => (c === chave ? "" : c)), 1500);
    } catch {
      toast("Não foi possível copiar. Selecione o texto e copie manualmente.");
    }
  };

  return (
    <div data-testid="acesso-aluno">
      <div className="rounded-cartao bg-superficie border border-linha px-3.5">
        <Linha rotulo="Endereço" valor={String(appUrl).replace(/^https?:\/\//, "")} onCopiar={copiar("url", appUrl)} copiado={copiado === "url"} testid="acesso-endereco" />
        <Linha rotulo="E-mail" valor={email} onCopiar={copiar("email", email)} copiado={copiado === "email"} testid="acesso-email" />
        <Linha rotulo="Senha provisória" valor={senha} grande onCopiar={copiar("senha", senha)} copiado={copiado === "senha"} testid="acesso-senha" />
      </div>
      <div className="text-legenda text-texto-2 mt-2.5 leading-relaxed">No primeiro acesso, o aluno troca esta senha por uma dele. Mande só para {nome ? String(nome).trim().split(/\s+/)[0] : "a pessoa certa"}.</div>
      <a href={whatsappUrl(telefone, mensagem)} target="_blank" rel="noopener noreferrer" className="block">
        <PrimaryButton type="button" tabIndex={-1} data-testid="enviar-whatsapp">
          <IconSend size={16} color="rgb(var(--cor-on-marca))" /> {telefone ? "Enviar pelo WhatsApp" : "Escolher contato no WhatsApp"}
        </PrimaryButton>
      </a>
      <OutlineButton type="button" onClick={copiar("msg", mensagem)} data-testid="copiar-mensagem">
        {copiado === "msg" ? <IconCheck size={16} /> : <IconCopy size={16} />} {copiado === "msg" ? "Mensagem copiada" : "Copiar mensagem pronta"}
      </OutlineButton>
    </div>
  );
}
