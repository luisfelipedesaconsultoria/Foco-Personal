import React, { useState } from "react";
import { NoCampo, Titulo } from "../../components/Campo";
import { useNavigate } from "react-router-dom";
import { useAlunos, usePeriodos } from "../../hooks/useData";
import { useAuth } from "../../hooks/useAuth";
import { apiPost } from "../../lib/api";
import { Card, PrimaryButton } from "../../components/ui";
import { IconChevronLeft, IconMegaphone } from "../../icons";

// Cada relatório tem a sua função: o semanal mostra como foi a semana de treino; o de avaliações compara as medidas.
const TIPOS = {
  semanal: { nome: "Semanal", titulo: "Seu relatório da semana está pronto", corpo: "Veja como foi sua semana de treino: dias, volume e cargas.", funcao: "Como foi a semana de treino: frequência na meta, treinos, volume, cargas que subiram e cardio." },
  avaliacoes: { nome: "Avaliações", titulo: "Seu relatório de avaliações está pronto", corpo: "Veja o que mudou nas suas medidas desde a avaliação anterior.", funcao: "A última avaliação física de cada modelo comparada à anterior: medidas, o que melhorou e o seu comentário." },
  periodo: { nome: "Período", titulo: "Seu relatório está disponível", corpo: "", funcao: "O fechamento de um período (peso, cintura, gordura, engajamento e seu feedback)." },
};

export default function PublicarRelatorio() {
  const navigate = useNavigate();
  const { isDemo } = useAuth();
  const { data: alunos } = useAlunos();
  const [alunoId, setAlunoId] = useState("");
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
    <div className="px-[18px] pt-6 pb-6 page-enter">
      <NoCampo><button onClick={() => navigate(-1)} className="flex items-center gap-1 text-[0.75rem] font-bold text-onGreen opacity-80 mb-4">
        <IconChevronLeft size={16} /> Voltar
      </button></NoCampo>
      <Titulo>Publicar relatório</Titulo>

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
            <button key={id} type="button" role="radio" aria-checked={tipo === id} onClick={() => setTipo(id)} data-testid={`publicar-${id}`} className={`flex-1 min-h-[44px] rounded-[12px] text-[0.8125rem] font-bold ${tipo === id ? "bg-ink text-bg" : "bg-surface text-muted"}`}>
              {t.nome}
            </button>
          ))}
        </div>
        <div className="text-[0.75rem] text-muted mt-2 leading-relaxed">{TIPOS[tipo].funcao}</div>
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
        <div className="text-[0.75rem] font-extrabold tracking-wide text-greenText">PUSH AUTOMÁTICO</div>
        <div className="font-display font-bold text-[1rem] mt-1.5">{TIPOS[tipo].titulo}</div>
        <div className="text-[0.75rem] text-muted mt-1">{tipo === "periodo" ? `O relatório de ${periodo?.label || "—"} já pode ser visto no app. Toque para abrir.` : `${TIPOS[tipo].corpo} Toque para abrir.`}</div>
      </Card>
      {alunoId && (
        <button type="button" onClick={() => navigate(`/treinador/alunos/${alunoId}/relatorio`)} data-testid="publicar-ver-relatorio" className="w-full min-h-[44px] mt-3 text-[0.8125rem] font-bold text-greenText underline">
          Ver o relatório de {aluno?.nome?.split(" ")[0] || "aluno"} antes de enviar
        </button>
      )}

      <PrimaryButton onClick={publicar} disabled={sending}>
        <IconMegaphone size={16} color="rgb(var(--c-on-marca))" /> Publicar e notificar
      </PrimaryButton>
      {feedback && <div className="text-[0.75rem] text-muted mt-3">{feedback}</div>}
    </div>
  );
}

const inputCls = "w-full bg-surface border border-line rounded-xl px-3.5 py-3 text-ink text-[0.8125rem] outline-none focus:border-green";

function Field({ label, children }) {
  return (
    <label className="block mb-3.5">
      <span className="block text-[0.75rem] font-extrabold tracking-wide uppercase text-muted mb-1.5">{label}</span>
      {children}
    </label>
  );
}
