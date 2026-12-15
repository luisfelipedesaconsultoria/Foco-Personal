import React, { useEffect, useRef, useState } from "react";
import { useMensagens, useEnviarMensagem, useMarcarMensagensLidas } from "../hooks/useData";
import { Spinner, EmptyState, ErrorState, Chip, inputCls } from "./ui";
import { IconSend, IconMegaphone } from "../icons";

// Frases prontas: tocar preenche o campo (dá para editar antes de enviar). Cada lado tem as suas.
const RESPOSTAS = {
  aluno: [
    ["Cheguei atrasado", "Vou chegar um pouco atrasado hoje."],
    ["Preciso remarcar", "Preciso remarcar minha aula. Podemos combinar outro horário?"],
    ["Estou com dor", "Estou com uma dor e queria te avisar antes de treinar."],
    ["Dúvida no treino", "Tenho uma dúvida sobre o treino."],
  ],
  treinador: [
    ["Bom treino", "Bom treino! Qualquer dúvida é só chamar."],
    ["Confirmar horário", "Passando para confirmar o nosso horário. Está tudo certo?"],
    ["Mandar vídeo", "Pode me mandar um vídeo da execução desse exercício?"],
    ["Parabéns", "Ótimo resultado, continue assim!"],
  ],
};

// A conversa aberta confere se chegou mensagem nova a cada poucos segundos (só com a tela visível).
const INTERVALO_MS = 8000;

function quando(iso) {
  return new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
}

// Thread de chat reutilizável — usada tanto na tela do aluno (sem alunoId: fala com o
// próprio treinador) quanto na ficha do aluno pelo treinador (com alunoId). `meuPapel`
// decide o lado das bolhas: a mensagem de quem está vendo fica à direita.
export default function Chat({ alunoId, meuPapel, respostasRapidas = true }) {
  const { data, loading, error, refetch, reload } = useMensagens(alunoId);
  const enviar = useEnviarMensagem(alunoId);
  const marcarLidas = useMarcarMensagensLidas(alunoId);
  const [texto, setTexto] = useState("");
  const [enviando, setEnviando] = useState(false);
  const fimRef = useRef(null);
  const campoRef = useRef(null);

  // Abriu a conversa: marca como lidas as mensagens do outro lado (o servidor decide quais, pelo token).
  useEffect(() => {
    marcarLidas().catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [alunoId]);

  useEffect(() => {
    fimRef.current?.scrollIntoView({ block: "end" });
  }, [data?.length]);

  // Atualiza sozinho. Chegou mensagem do outro lado com a conversa aberta: já conta como lida.
  useEffect(() => {
    const t = setInterval(() => {
      if (document.visibilityState === "visible") refetch();
    }, INTERVALO_MS);
    return () => clearInterval(t);
  }, [refetch]);
  const ultimaDoOutro = (data || []).filter((m) => m.remetente !== meuPapel).length;
  useEffect(() => {
    if (ultimaDoOutro > 0) marcarLidas().catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ultimaDoOutro]);

  const usarResposta = (frase) => {
    setTexto(frase);
    campoRef.current?.focus();
  };

  const handleEnviar = async () => {
    const t = texto.trim();
    if (!t || enviando) return;
    setEnviando(true);
    try {
      await enviar(t);
      setTexto("");
      refetch();
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="flex flex-col">
      <div className="space-y-2 min-h-[140px]">
        {loading ? (
          <div className="flex justify-center py-8">
            <Spinner size={20} color="rgb(var(--c-marca))" />
          </div>
        ) : error && !data ? (
          <ErrorState message={error} onRetry={reload} />
        ) : !data?.length ? (
          <EmptyState icon={IconMegaphone} title="Nenhuma mensagem ainda" description="Mande o primeiro oi." />
        ) : (
          data.map((m) => (
            <div key={m.id} className={`max-w-[80%] rounded-2xl px-3.5 py-2.5 text-[0.8125rem] leading-relaxed ${m.remetente === meuPapel ? "ml-auto bg-green text-onGreen" : "bg-surface2"}`}>
              <div className="whitespace-pre-wrap break-words">{m.texto}</div>
              <div className={`text-[0.625rem] mt-1 ${m.remetente === meuPapel ? "text-onGreen/70" : "text-muted"}`}>{quando(m.enviadoEm)}</div>
            </div>
          ))
        )}
        <div ref={fimRef} />
      </div>

      {respostasRapidas && !texto && (RESPOSTAS[meuPapel] || []).length > 0 && (
        <div className="flex gap-2 overflow-x-auto no-scrollbar mt-3 pb-1" role="group" aria-label="Respostas rápidas" data-testid="respostas-rapidas">
          {RESPOSTAS[meuPapel].map(([rotulo, frase]) => (
            <Chip key={rotulo} onClick={() => usarResposta(frase)}>{rotulo}</Chip>
          ))}
        </div>
      )}

      <div className="flex gap-2 mt-3 sticky bottom-[calc(5.75rem+env(safe-area-inset-bottom))] md:bottom-4">
        <textarea
          ref={campoRef}
          className={`${inputCls} resize-none flex-1`}
          rows={1}
          placeholder="Escreva uma mensagem"
          aria-label="Mensagem"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          maxLength={2000}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              handleEnviar();
            }
          }}
        />
        <button onClick={handleEnviar} disabled={!texto.trim() || enviando} aria-label="Enviar mensagem" className="min-h-[44px] min-w-[44px] rounded-2xl bg-green text-onGreen flex items-center justify-center disabled:opacity-50 flex-shrink-0">
          {enviando ? <Spinner size={16} color="rgb(var(--c-on-marca))" /> : <IconSend size={17} />}
        </button>
      </div>
    </div>
  );
}
