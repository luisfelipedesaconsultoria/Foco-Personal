import React, { useEffect, useRef, useState } from "react";
import { useMensagens, useEnviarMensagem, useMarcarMensagensLidas } from "../hooks/useData";
import { Spinner, EmptyState, ErrorState, inputCls } from "./ui";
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

function hora(iso) {
  return new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}

// Divisor de dia: "Hoje", "Ontem" ou a data.
function rotuloDia(iso) {
  const d = new Date(iso);
  const dia = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const dif = Math.round((dia(new Date()) - dia(d)) / 86400000);
  if (dif === 0) return "Hoje";
  if (dif === 1) return "Ontem";
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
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
      <div className="flex flex-col gap-3 min-h-[140px]">
        {loading ? (
          <div className="flex justify-center py-8">
            <Spinner size={20} color="rgb(var(--c-marca))" />
          </div>
        ) : error && !data ? (
          <ErrorState message={error} onRetry={reload} />
        ) : !data?.length ? (
          <EmptyState icon={IconMegaphone} title="Nenhuma mensagem ainda" description="Mande o primeiro oi." />
        ) : (
          data.map((m, i) => {
            const meu = m.remetente === meuPapel;
            const novoDia = i === 0 || rotuloDia(data[i - 1].enviadoEm) !== rotuloDia(m.enviadoEm);
            return (
              <React.Fragment key={m.id}>
                {novoDia && <div className="text-center text-[0.6875rem] font-extrabold tracking-[0.12em] uppercase text-muted">{rotuloDia(m.enviadoEm)}</div>}
                <div className={`max-w-[80%] px-3.5 py-[11px] text-[0.9rem] leading-[1.35] ${meu ? "ml-auto bg-green text-onGreen font-semibold rounded-[16px_16px_4px_16px]" : "bg-surface2 rounded-[16px_16px_16px_4px]"}`}>
                  <div className="whitespace-pre-wrap break-words">{m.texto}</div>
                  <small className="block text-[0.6875rem] font-bold opacity-60 mt-1">{hora(m.enviadoEm)}</small>
                </div>
              </React.Fragment>
            );
          })
        )}
        <div ref={fimRef} />
      </div>

      {respostasRapidas && !texto && (RESPOSTAS[meuPapel] || []).length > 0 && (
        <div className="flex flex-wrap gap-2 mt-4" role="group" aria-label="Respostas rápidas" data-testid="respostas-rapidas">
          {RESPOSTAS[meuPapel].map(([rotulo, frase]) => (
            <button key={rotulo} type="button" onClick={() => usarResposta(frase)} className="f-tecla toque">{rotulo}</button>
          ))}
        </div>
      )}

      <div className="flex gap-2 mt-3 sticky bottom-[calc(4.75rem+env(safe-area-inset-bottom))] md:bottom-4">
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
        <button onClick={handleEnviar} disabled={!texto.trim() || enviando} aria-label="Enviar mensagem" className="min-h-[48px] min-w-[48px] rounded-[12px] bg-green text-onGreen flex items-center justify-center disabled:opacity-50 flex-shrink-0">
          {enviando ? <Spinner size={16} color="rgb(var(--c-on-marca))" /> : <IconSend size={17} />}
        </button>
      </div>
    </div>
  );
}
