import React, { useEffect, useRef, useState } from "react";
import { useMensagens, useEnviarMensagem, useMarcarMensagensLidas, useSuporteMensagens, useResponderChamado, useLerChamado } from "../hooks/useData";
import { RESPOSTAS_PRONTAS } from "../lib/suporte";
import { Spinner, EmptyState, ErrorState, inputCls } from "./ui";
import { useToast } from "./Toast";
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

// De onde vem a conversa: o chat com o aluno (padrão) ou o chamado de suporte. Cada canal diz como ler, enviar, marcar como lida
// e quais frases prontas oferece; o desenho da conversa (bolhas, dias, envio com nova tentativa) é um só.
const CANAL_ALUNO = { usarLista: useMensagens, usarEnviar: useEnviarMensagem, usarLer: useMarcarMensagensLidas, respostas: RESPOSTAS, vazio: ["Nenhuma mensagem ainda", "Mande o primeiro oi."], placeholder: "Escreva uma mensagem" };
export const CANAL_SUPORTE = { usarLista: useSuporteMensagens, usarEnviar: useResponderChamado, usarLer: useLerChamado, respostas: RESPOSTAS_PRONTAS, vazio: ["Nenhuma mensagem ainda", "Conte o que aconteceu."], placeholder: "Escreva sua resposta" };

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
// próprio treinador) quanto na ficha do aluno pelo treinador (com alunoId) e nos chamados de suporte (`canal` = CANAL_SUPORTE,
// com o id do chamado em `alunoId`). `meuPapel` decide o lado das bolhas: a mensagem de quem está vendo fica à direita.
export default function Chat({ alunoId, meuPapel, respostasRapidas = true, canal = CANAL_ALUNO, aoEnviar }) {
  const { data, loading, error, refetch, reload } = canal.usarLista(alunoId);
  const enviar = canal.usarEnviar(alunoId);
  const marcarLidas = canal.usarLer(alunoId);
  const toast = useToast();
  const [texto, setTexto] = useState("");
  // Mensagens que já saíram da caixa de texto e ainda não foram confirmadas pelo servidor (estado: "enviando" ou "falhou").
  const [pendentes, setPendentes] = useState([]);
  const fila = useRef(Promise.resolve()); // uma de cada vez, para a ordem da conversa não se misturar
  const fimRef = useRef(null);
  const campoRef = useRef(null);

  // Abriu a conversa: marca como lidas as mensagens do outro lado (o servidor decide quais, pelo token).
  useEffect(() => {
    marcarLidas().catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [alunoId]);

  useEffect(() => {
    fimRef.current?.scrollIntoView({ block: "end" });
  }, [data?.length, pendentes.length]);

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

  // A mensagem aparece na hora, ainda "enviando", e o campo já fica livre para a próxima. Quando o servidor confirma, a conversa é
  // recarregada e a bolha provisória some (a de verdade já está lá). Se falhar, a bolha fica marcada e um toque tenta de novo.
  const despachar = (id, t) => {
    fila.current = fila.current.then(async () => {
      setPendentes((l) => l.map((p) => (p.id === id ? { ...p, estado: "enviando" } : p)));
      try {
        await enviar(t);
        await refetch();
        if (aoEnviar) aoEnviar(); // quem mostra o estado da conversa (ex.: o cabeçalho do chamado) atualiza junto
        setPendentes((l) => l.filter((p) => p.id !== id));
      } catch (err) {
        setPendentes((l) => l.map((p) => (p.id === id ? { ...p, estado: "falhou" } : p)));
        toast(err?.message || "Não foi possível enviar a mensagem.");
      }
    });
  };
  const handleEnviar = () => {
    const t = texto.trim();
    if (!t) return;
    const id = `pendente-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setPendentes((l) => [...l, { id, texto: t, enviadoEm: new Date().toISOString(), remetente: meuPapel, estado: "enviando" }]);
    setTexto("");
    campoRef.current?.focus();
    despachar(id, t);
  };
  const tentarDeNovo = (p) => despachar(p.id, p.texto);
  const conversa = [...(data || []), ...pendentes];

  return (
    <div className="flex flex-col">
      <div className="flex flex-col gap-3 min-h-[140px]">
        {loading ? (
          <div className="flex justify-center py-8">
            <Spinner size={20} color="rgb(var(--c-marca))" />
          </div>
        ) : error && !data ? (
          <ErrorState message={error} onRetry={reload} />
        ) : !conversa.length ? (
          <EmptyState icon={IconMegaphone} title={canal.vazio[0]} description={canal.vazio[1]} />
        ) : (
          conversa.map((m, i) => {
            const meu = m.remetente === meuPapel;
            const novoDia = i === 0 || rotuloDia(conversa[i - 1].enviadoEm) !== rotuloDia(m.enviadoEm);
            const falhou = m.estado === "falhou";
            const provisoria = !!m.estado;
            const bolha = `max-w-[80%] px-3.5 py-[11px] text-[0.9rem] leading-[1.35] ${meu ? "ml-auto bg-green text-onGreen font-semibold rounded-[16px_16px_4px_16px]" : "bg-surface2 rounded-[16px_16px_16px_4px]"}`;
            return (
              <React.Fragment key={m.id}>
                {novoDia && <div className="text-center text-[0.6875rem] font-extrabold tracking-[0.12em] uppercase text-muted">{rotuloDia(m.enviadoEm)}</div>}
                {falhou ? (
                  <button type="button" onClick={() => tentarDeNovo(m)} data-testid="mensagem-falhou" className="max-w-[80%] px-3.5 py-[11px] text-[0.9rem] leading-[1.35] ml-auto text-left toque min-h-[44px] bg-surface2 text-ink border-2 border-coral rounded-[16px_16px_4px_16px]">
                    <div className="whitespace-pre-wrap break-words">{m.texto}</div>
                    <small className="block text-[0.6875rem] font-extrabold text-coral mt-1">Não enviada · toque para tentar de novo</small>
                  </button>
                ) : (
                  <div className={`${bolha} ${provisoria ? "opacity-70" : ""}`} data-testid={provisoria ? "mensagem-enviando" : undefined}>
                    <div className="whitespace-pre-wrap break-words">{m.texto}</div>
                    <small className="block text-[0.6875rem] font-bold opacity-75 mt-1">{provisoria ? "enviando…" : hora(m.enviadoEm)}</small>
                  </div>
                )}
              </React.Fragment>
            );
          })
        )}
        <div ref={fimRef} />
      </div>

      {respostasRapidas && !texto && (canal.respostas[meuPapel] || []).length > 0 && (
        <div className="flex flex-wrap gap-2 mt-4" role="group" aria-label="Respostas rápidas" data-testid="respostas-rapidas">
          {canal.respostas[meuPapel].map(([rotulo, frase]) => (
            <button key={rotulo} type="button" onClick={() => usarResposta(frase)} className="f-tecla toque">{rotulo}</button>
          ))}
        </div>
      )}

      <div className="flex gap-2 mt-3 sticky bottom-[calc(4.75rem+env(safe-area-inset-bottom))] md:bottom-4">
        <textarea
          ref={campoRef}
          className={`${inputCls} resize-none flex-1`}
          rows={1}
          placeholder={canal.placeholder}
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
        <button onClick={handleEnviar} disabled={!texto.trim()} aria-label="Enviar mensagem" className="min-h-[48px] min-w-[48px] rounded-[12px] bg-green text-onGreen flex items-center justify-center disabled:opacity-50 flex-shrink-0">
          <IconSend size={17} />
        </button>
      </div>
    </div>
  );
}
