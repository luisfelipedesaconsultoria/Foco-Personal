import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAlunos, usePeriodos } from "../../hooks/useData";
import { useAuth } from "../../hooks/useAuth";
import { apiPost } from "../../lib/api";
import { Card, PrimaryButton, ErrorState, BotaoPequeno } from "../../components/ui";
import { IconMegaphone } from "../../icons";

// Cada relatório tem a sua função: o semanal mostra como foi a semana de treino; o de avaliações compara as medidas.
const TIPOS = {
  semanal: { nome: "Semanal", titulo: "Seu relatório da semana está pronto", corpo: "Veja como foi sua semana de treino: dias, volume e cargas.", funcao: "Como foi a semana de treino: frequência na meta, treinos, volume, cargas que subiram e cardio." },
  avaliacoes: { nome: "Avaliações", titulo: "Seu relatório de avaliações está pronto", corpo: "Veja o que mudou nas suas medidas desde a avaliação anterior.", funcao: "A última avaliação física de cada modelo comparada à anterior: medidas, o que melhorou e o seu comentário." },
  periodo: { nome: "Período", titulo: "Seu relatório está disponível", corpo: "", funcao: "O fechamento de um período (peso, cintura, gordura, engajamento e seu feedback)." },
};

export default function PublicarRelatorio() {
  const navigate = useNavigate();
  const { isDemo } = useAuth();
  const { data: alunos, error: erroAlunos, refetch: refazerAlunos } = useAlunos();
  // Vindo da Evolução do aluno (?aluno=ID): já deixa o aluno escolhido.
  const [alunoId, setAlunoId] = useState(() => new URLSearchParams(window.location.search).get("aluno") || "");
  const [feedback, setFeedback] = useState("");
  const [tipo, setTipo] = useState("semanal");
  const [sending, setSending] = useState(false);

  const aluno = (alunos || []).find((a) => a.id === alunoId);
  const { data: periodos } = usePeriodos(alunoId);
  const [periodoId, setPeriodoId] = useState("");
  const periodo = (periodos || []).find((p) => p.id === periodoId) || periodos?.[periodos.length - 1];

  const publicar = async () => {
    if (!aluno || (tipo === "periodo" && !periodo)) {
      setFeedback(tipo === "periodo" ? "Escolha o aluno e o período." : "Escolha o aluno.");
      return;
    }
    setSending(true);
    try {
      const title = TIPOS[tipo].titulo;
      const body = tipo === "periodo" ? `O relatório de ${periodo.label} já pode ser visto no app.` : TIPOS[tipo].corpo;
      if (isDemo) {
        setFeedback(`Publicado (demo) para ${aluno.nome}.`);
      } else {
        const res = await apiPost("/api/send-notification", { title, body, alunoId: aluno.id, type: "relatorio" });
        setFeedback(res.warning || `Publicado e notificação enviada para ${aluno.nome}.`);
      }
    } catch (err) {
      setFeedback("Erro: " + err.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="pb-6" data-testid="enviar-relatorio">
      {erroAlunos && alunos == null && <ErrorState message={`Não consegui carregar seus alunos. ${erroAlunos}`} onRetry={refazerAlunos} />}

      <Field label="Aluno">
        <select className={inputCls} value={alunoId} onChange={(e) => { setAlunoId(e.target.value); setPeriodoId(""); }}>
          <option value="">Selecione</option>
          {(alunos || []).map((a) => (
            <option key={a.id} value={a.id}>{a.nome}</option>
          ))}
        </select>
      </Field>

      <Field label="Qual relatório">
        <div className="flex gap-2" role="radiogroup" aria-label="Qual relatório">
          {Object.entries(TIPOS).map(([id, t]) => (
            <button key={id} type="button" role="radio" aria-checked={tipo === id} onClick={() => setTipo(id)} data-testid={`publicar-${id}`} className={`flex-1 min-h-[44px] rounded-controle text-apoio font-bold ${tipo === id ? "bg-texto text-fundo" : "bg-superficie text-texto-2"}`}>
              {t.nome}
            </button>
          ))}
        </div>
        <div className="text-legenda text-texto-2 mt-2 leading-relaxed">{TIPOS[tipo].funcao}</div>
      </Field>

      {tipo === "periodo" && (
        <Field label="Período">
          <select className={inputCls} value={periodoId} onChange={(e) => setPeriodoId(e.target.value)} disabled={!alunoId}>
            {(periodos || []).map((p) => (
              <option key={p.id} value={p.id}>{p.label}</option>
            ))}
          </select>
        </Field>
      )}

      <Card featured className="mt-4 !p-4">
        <div className="text-legenda font-extrabold tracking-wide text-marca-texto">PUSH AUTOMÁTICO</div>
        <div className="font-display font-bold text-corpo mt-1.5">{TIPOS[tipo].titulo}</div>
        <div className="text-legenda text-texto-2 mt-1">{tipo === "periodo" ? `O relatório de ${periodo?.label || "—"} já pode ser visto no app. Toque para abrir.` : `${TIPOS[tipo].corpo} Toque para abrir.`}</div>
      </Card>
      {alunoId && (
        <BotaoPequeno type="button" onClick={() => navigate(`/treinador/alunos/${alunoId}/relatorio`)} data-testid="publicar-ver-relatorio" className="w-full mt-3">
          Ver o relatório de {aluno?.nome?.split(" ")[0] || "aluno"} antes de enviar
        </BotaoPequeno>
      )}

      <PrimaryButton onClick={publicar} disabled={sending}>
        <IconMegaphone size={16} color="rgb(var(--cor-on-marca))" /> Publicar e notificar
      </PrimaryButton>
      {feedback && <div className="text-legenda text-texto-2 mt-3">{feedback}</div>}
    </div>
  );
}

const inputCls = "w-full bg-superficie border border-linha rounded-controle px-3.5 py-3 text-texto text-apoio outline-none focus:border-marca";

function Field({ label, children }) {
  return (
    <label className="block mb-3.5">
      <span className="block text-legenda font-extrabold tracking-wide uppercase text-texto-2 mb-1.5">{label}</span>
      {children}
    </label>
  );
}
