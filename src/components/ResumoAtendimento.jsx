import React, { useMemo, useState } from "react";
import { useTreinoAtribuido, useEnviarMensagem } from "../hooks/useData";
import { useToast } from "./Toast";
import { Sheet, PrimaryButton, Spinner, Campo, Chip, inputCls } from "./ui";
import { nomeLimpo } from "../lib/metodos";

const dataHora = (dia, hora) => {
  if (!dia) return "";
  const d = new Date(`${dia}T${hora || "12:00"}:00`);
  if (Number.isNaN(d.getTime())) return "";
  const txt = d.toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "2-digit" });
  return hora ? `${txt} às ${hora}` : txt;
};

// Linhas do que foi feito hoje: só as séries marcadas, agrupadas por exercício com a maior carga.
export function linhasDoTreino(exercicios) {
  const linhas = [];
  for (const e of exercicios || []) {
    const feitas = (e.series || []).filter((s) => s.feita);
    if (!feitas.length) continue;
    const carga = Math.max(...feitas.map((s) => Number(s.carga) || 0));
    const reps = feitas[feitas.length - 1].reps;
    linhas.push(`• ${nomeLimpo(e.nome)}: ${feitas.length}${reps ? `x${reps}` : " séries"}${carga ? ` · ${String(carga).replace(".", ",")} kg` : ""}`);
  }
  return linhas;
}

export function montarResumo({ nome, linhas, proximo, observacao }) {
  const partes = [`Oi, ${String(nome || "").split(" ")[0]}! Resumo do seu atendimento de hoje:`];
  if (linhas.length) partes.push(linhas.join("\n"));
  if (observacao.trim()) partes.push(observacao.trim());
  if (proximo) partes.push(`Próximo atendimento: ${proximo}.`);
  partes.push("Qualquer dúvida, é só responder por aqui.");
  return partes.join("\n\n");
}

// O personal fecha o atendimento presencial com uma mensagem pronta no chat do aluno: o que foi feito, a observação e a próxima vez.
export default function ResumoAtendimento({ aluno, onClose }) {
  const toast = useToast();
  const enviar = useEnviarMensagem(aluno.id);
  const { data: treino } = useTreinoAtribuido();
  const linhas = useMemo(() => linhasDoTreino(treino?.treinoHoje?.exercicios), [treino]);
  const [comTreino, setComTreino] = useState(true);
  const [dia, setDia] = useState("");
  const [hora, setHora] = useState("");
  const [observacao, setObservacao] = useState("");
  const [editado, setEditado] = useState(null); // texto ajustado à mão; null enquanto vale o montado
  const [ocupado, setOcupado] = useState(false);

  const montado = montarResumo({ nome: aluno.nome, linhas: comTreino ? linhas : [], proximo: dataHora(dia, hora), observacao });
  const texto = editado ?? montado;

  const mexer = (fn) => (v) => {
    setEditado(null);
    fn(v);
  };
  const mandar = async () => {
    if (!texto.trim()) return;
    setOcupado(true);
    try {
      await enviar(texto.trim());
      toast("Resumo enviado no chat do aluno.", "ok");
      onClose(true);
    } catch (err) {
      toast(err.message || "Não foi possível enviar o resumo.");
      setOcupado(false);
    }
  };

  return (
    <Sheet title="Enviar resumo ao aluno" onClose={() => onClose(false)}>
      <div className="text-[0.8125rem] text-muted -mt-2 mb-3">A mensagem vai para o chat de {String(aluno.nome).split(" ")[0]}. Você pode ajustar o texto antes de enviar.</div>
      {linhas.length > 0 && (
        <div className="flex gap-2 mb-3">
          <Chip ativo={comTreino} onClick={mexer(() => setComTreino((v) => !v))} data-testid="resumo-com-treino">Incluir o que foi feito ({linhas.length})</Chip>
        </div>
      )}
      <div className="grid grid-cols-2 gap-2.5">
        <Campo rotulo="Próximo dia" dica="Opcional.">
          <input type="date" className={inputCls} aria-label="Próximo dia" value={dia} onChange={(e) => mexer(setDia)(e.target.value)} />
        </Campo>
        <Campo rotulo="Hora" dica="Opcional.">
          <input type="time" className={inputCls} aria-label="Próxima hora" value={hora} onChange={(e) => mexer(setHora)(e.target.value)} />
        </Campo>
      </div>
      <Campo rotulo="Observação" dica="Ex.: cuidar do ombro, aumentar a carga no próximo.">
        <textarea className={`${inputCls} resize-none`} rows={2} maxLength={300} aria-label="Observação" value={observacao} onChange={(e) => mexer(setObservacao)(e.target.value)} />
      </Campo>
      <Campo rotulo="Mensagem">
        <textarea className={`${inputCls} resize-none`} rows={8} maxLength={1800} aria-label="Mensagem do resumo" data-testid="resumo-texto" value={texto} onChange={(e) => setEditado(e.target.value)} />
      </Campo>
      <PrimaryButton onClick={mandar} disabled={ocupado || !texto.trim()} data-testid="resumo-enviar">
        {ocupado ? <Spinner size={18} color="rgb(var(--c-on-marca))" /> : "Enviar resumo"}
      </PrimaryButton>
    </Sheet>
  );
}
