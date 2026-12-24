import React, { useState } from "react";
import { useAutomacoes, useApiPost } from "../hooks/useData";
import { useAuth } from "../hooks/useAuth";
import { useToast } from "./Toast";
import { Sheet, PrimaryButton } from "./ui";
import Interruptor from "./Interruptor";
import { IconChevronRight } from "../icons";

// As três escolhas que mais seguram aluno e que vinham desligadas: o lembrete do treino, o aviso a quem sumiu e a regra de falta e reposição.
// Todas já têm teto anti-spam. Aqui o personal vê o que cada uma faz e liga com uma confirmação (A5). Cada uma continua nos lugares de sempre
// (Avisos e automações, Regras e combinados) e pode ser desligada a qualquer momento.
export const OPCOES = [
  { id: "treino", titulo: "Lembrete do treino", texto: "Avisa o aluno que ainda não treinou na semana. No máximo 3 avisos por semana." },
  { id: "sumiu", titulo: "Aviso a quem sumiu", texto: "Manda uma mensagem a quem ficou dias sem treinar. Uma por vez, com intervalo entre elas." },
  { id: "falta", titulo: "Faltas e reposição", texto: "O aluno avisa pelo app que não vai e sugere outro horário; você aceita com um toque." },
];

// Quais das três ainda estão desligadas.
export function useRecomendadasPendentes(treinador) {
  const { data } = useAutomacoes();
  if (!data || !treinador) return [];
  const estado = {
    treino: !!data.regras?.find((r) => r.id === "treino")?.ativo,
    sumiu: !!data.sumiu?.ativo,
    falta: !!treinador.regras?.falta?.ativo,
  };
  return OPCOES.filter((o) => !estado[o.id]).map((o) => o.id);
}

export default function Recomendadas({ treinador, pendentes, aoLigar }) {
  const post = useApiPost();
  const toast = useToast();
  const { isDemo } = useAuth();
  const [aberto, setAberto] = useState(false);
  const [escolhidas, setEscolhidas] = useState(pendentes);
  const [salvando, setSalvando] = useState(false);
  const { refetch } = useAutomacoes();

  const confirmar = async () => {
    setSalvando(true);
    try {
      if (escolhidas.includes("treino")) await post("/api/automacoes", { ativo: { treino: true } });
      if (escolhidas.includes("sumiu")) await post("/api/config-treinador", { lembretesAuto: true });
      if (escolhidas.includes("falta")) {
        await post("/api/config-treinador", { regras: { falta: { ativo: true } } });
        if (treinador) treinador.regras = { ...(treinador.regras || {}), falta: { ...(treinador.regras?.falta || {}), ativo: true } };
      }
      toast(isDemo ? "Ligado na demonstração." : "Pronto. Você pode desligar cada uma quando quiser.", "ok");
      setAberto(false);
      refetch();
      aoLigar?.();
    } catch (err) {
      toast(err.message || "Não foi possível ligar agora.");
    } finally {
      setSalvando(false);
    }
  };
  const alternar = (id) => setEscolhidas((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id]));

  return (
    <>
      <button type="button" onClick={() => { setEscolhidas(pendentes); setAberto(true); }} data-testid="recomendadas" className="w-full flex items-center gap-3 min-h-[56px] text-left toque">
        <span className="flex-1 min-w-0">
          <span className="block text-corpo font-bold break-words">{pendentes.length === 1 ? "1 ajuste recomendado desligado" : `${pendentes.length} ajustes recomendados desligados`}</span>
          <span className="block text-legenda text-texto-2 mt-0.5 truncate">Lembrete do treino, quem sumiu e faltas e reposição</span>
        </span>
        <IconChevronRight size={16} color="rgb(var(--cor-texto-2))" />
      </button>
      {aberto && (
        <Sheet title="Ajustes recomendados" onClose={() => setAberto(false)}>
          <p className="text-apoio text-texto-2 leading-relaxed mb-3">Deixam o sistema segurando seus alunos sem você lembrar. Já vêm marcados; desmarque o que não quiser.</p>
          <div className="divide-y divide-linha border-y border-linha" data-testid="recomendadas-lista">
            {OPCOES.filter((o) => pendentes.includes(o.id)).map((o) => (
              <div key={o.id} className="flex items-center gap-3 py-3 min-h-[64px]">
                <div className="flex-1 min-w-0">
                  <div className="text-corpo font-bold">{o.titulo}</div>
                  <div className="text-legenda text-texto-2 leading-snug mt-0.5">{o.texto}</div>
                </div>
                <Interruptor ligado={escolhidas.includes(o.id)} onChange={() => alternar(o.id)} rotulo={o.titulo} />
              </div>
            ))}
          </div>
          <PrimaryButton onClick={confirmar} disabled={salvando || !escolhidas.length} data-testid="recomendadas-confirmar">
            {salvando ? "Ligando…" : escolhidas.length ? `Ligar ${escolhidas.length === 1 ? "esta" : `estas ${escolhidas.length}`}` : "Escolha ao menos uma"}
          </PrimaryButton>
        </Sheet>
      )}
    </>
  );
}
