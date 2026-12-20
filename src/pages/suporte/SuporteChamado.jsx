import React from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Titulo } from "../../components/Campo";
import BotaoVoltar from "../../components/BotaoVoltar";
import Chat, { CANAL_SUPORTE } from "../../components/Chat";
import { OutlineButton, PrimaryButton, Spinner, ErrorState } from "../../components/ui";
import { useToast } from "../../components/Toast";
import { useSuporteChamado, useStatusChamado } from "../../hooks/useData";
import { categoriaDe, contextoLinhas, situacaoRotulo } from "../../lib/suporte";

// Um chamado: quem pediu e em que situação está, a conversa e o botão de resolver (ou reabrir). Serve ao personal e à administração.
export default function SuporteChamado({ papel }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { data, loading, error, reload, refetch } = useSuporteChamado(id);
  const mudar = useStatusChamado(id);
  const raiz = papel === "admin" ? "/admin/suporte" : "/treinador/suporte";
  const c = data?.chamado;

  const definir = async (status) => {
    try {
      await mudar(status);
      await refetch();
      toast(status === "resolvido" ? "Chamado resolvido." : "Chamado reaberto.", "ok");
    } catch (err) {
      toast(err?.message || "Não foi possível mudar o chamado.");
    }
  };

  if (loading && !data) return <div className="min-h-[50vh] flex items-center justify-center"><Spinner size={24} color="rgb(var(--c-marca))" /></div>;
  if (error && !data) return <div className="px-[18px] pt-4"><ErrorState message={error} onRetry={reload} /></div>;
  if (!c) return <div className="px-[18px] pt-6 text-sm text-muted">Chamado não encontrado.</div>;

  const { rotulo, tom } = situacaoRotulo(papel, c.situacao);
  const resolvido = c.situacao === "resolvido";
  const linhas = papel === "admin" ? contextoLinhas(c.contexto) : [];

  return (
    <div className="px-[18px] pt-4 pb-4 page-enter" data-testid="suporte-chamado">
      <BotaoVoltar onClick={() => navigate(raiz, { replace: true })}>Suporte</BotaoVoltar>
      <Titulo>{categoriaDe(c.categoria).rotulo}</Titulo>
      <div className="mt-1 mb-3">
        <div className="font-bold text-[0.9375rem] leading-snug break-words">{c.titulo}</div>
        <div className="text-[0.75rem] text-muted mt-0.5">
          {papel === "admin" && c.treinador ? `${c.treinador.nome}${c.treinador.marca ? ` · ${c.treinador.marca}` : ""} · ` : ""}
          <span className={tom === "novo" ? "font-extrabold text-ink" : ""} data-testid="situacao-chamado">{rotulo}</span>
        </div>
        {linhas.length > 0 && (
          <div className="text-[0.75rem] text-muted mt-1" data-testid="contexto-chamado">{linhas.map(([k, v]) => `${k}: ${v}`).join(" · ")}</div>
        )}
      </div>

      {papel === "treinador" && !resolvido && c.ultimaMsgPor === "admin" && (
        <PrimaryButton className="!mt-0 !min-h-[48px] mb-3" onClick={() => definir("resolvido")} data-testid="resolvido-obrigado">Resolvido, obrigado</PrimaryButton>
      )}
      {papel === "admin" && !resolvido && (
        <OutlineButton className="!mt-0 !min-h-[48px] mb-3" onClick={() => definir("resolvido")} data-testid="marcar-resolvido">Marcar como resolvido</OutlineButton>
      )}
      {resolvido && (
        <OutlineButton className="!mt-0 !min-h-[48px] mb-3" onClick={() => definir("aberto")} data-testid="reabrir-chamado">{papel === "admin" ? "Reabrir chamado" : "Ainda não resolveu? Reabrir"}</OutlineButton>
      )}

      <Chat key={id} alunoId={id} meuPapel={papel} canal={CANAL_SUPORTE} aoEnviar={refetch} />
    </div>
  );
}
