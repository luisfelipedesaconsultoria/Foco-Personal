import React, { useEffect, useState } from "react";
import { NoCampo, Titulo } from "../../components/Campo";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAlunos } from "../../hooks/useData";
import { useAuth } from "../../hooks/useAuth";
import { apiPost } from "../../lib/api";
import { Card, PrimaryButton, OutlineButton } from "../../components/ui";
import { IconChevronLeft } from "../../icons";

const TEMPLATES = {
  motiv: { title: "Segunda de partida", body: "Sua semana começa agora. Mantenha a rotina.", destino: "/aluno/treino" },
  pag: { title: "Lembrete de pagamento", body: "Sua mensalidade vence em breve.", destino: "/aluno/pagamentos" },
  valid: { title: "Validação semanal", body: "Como foi sua semana? Toque para responder.", destino: "/aluno/checkin" },
};

// Para onde o toque no aviso leva o aluno.
const DESTINOS = [
  ["/aluno", "Início"],
  ["/aluno/treino", "Meu treino"],
  ["/aluno/checkin", "Check-in da semana"],
  ["/aluno/avaliacao?aba=avaliacoes", "Avaliações"],
  ["/aluno/avaliacao", "Evolução"],
  ["/aluno/pagamentos", "Pagamentos"],
  ["/aluno/cardio", "Cardio ao vivo"],
];

const AUDIENCES = ["Todos os alunos", "Somente presencial", "Somente consultoria online", "especifico"];

export default function Notificacao() {
  const navigate = useNavigate();
  const { isDemo } = useAuth();
  const { data: alunos } = useAlunos();
  const [audience, setAudience] = useState(AUDIENCES[0]);
  const [alunoEspecifico, setAlunoEspecifico] = useState(null);
  const [params] = useSearchParams();
  // Vindo das ações rápidas (?aluno=ID): já deixa o aluno escolhido como destinatário.
  useEffect(() => {
    const id = params.get("aluno");
    const a = id && (alunos || []).find((x) => x.id === id);
    if (a) {
      setAudience("especifico");
      setAlunoEspecifico(a);
    }
  }, [params, alunos]);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [feedback, setFeedback] = useState("");
  const [destino, setDestino] = useState("/aluno");
  const [confirming, setConfirming] = useState(false);
  const [sending, setSending] = useState(false);

  const applyTemplate = (key) => {
    const t = TEMPLATES[key];
    if (t) {
      setTitle(t.title);
      setBody(t.body);
      setDestino(t.destino || "/aluno");
    }
  };

  const audienceLabel = () => (audience === "especifico" ? alunoEspecifico?.nome || "nenhum aluno selecionado" : audience);

  const requestSend = () => {
    if (!title.trim() || !body.trim()) {
      setFeedback("Preencha título e mensagem.");
      return;
    }
    if (audience === "especifico" && !alunoEspecifico) {
      setFeedback("Escolha um aluno.");
      return;
    }
    setConfirming(true);
  };

  const dispatch = async () => {
    setConfirming(false);
    setSending(true);
    try {
      if (isDemo) {
        setFeedback("Enviado (modo demonstração).");
      } else {
        // Aluno específico vai por ID (nunca por nome); grupos vão pelo rótulo fixo.
        const payload = audience === "especifico" ? { title, body, destino, alunoId: alunoEspecifico.id } : { title, body, destino, audience };
        const res = await apiPost("/api/send-notification", payload);
        setFeedback(res.warning || `Aviso publicado no feed. Push entregue a ${res.sent} de ${res.total} aluno(s).`);
        setTitle("");
        setBody("");
      }
    } catch (err) {
      setFeedback("Erro: " + err.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="px-[18px] pt-6 pb-6 page-enter relative">
      <NoCampo><button onClick={() => navigate(-1)} className="flex items-center gap-1 text-[0.75rem] font-bold text-onGreen opacity-80 mb-4">
        <IconChevronLeft size={16} /> Voltar
      </button></NoCampo>
      <Titulo>Avisar alunos</Titulo>

      <Field label="Destinatários">
        <select className={inputCls} value={audience} onChange={(e) => setAudience(e.target.value)}>
          <option value="Todos os alunos">Todos os alunos</option>
          <option value="Somente presencial">Somente presencial</option>
          <option value="Somente consultoria online">Somente consultoria online</option>
          <option value="especifico">Aluno específico</option>
        </select>
      </Field>
      {audience === "especifico" && (
        <div className="bg-surface border border-line rounded-xl p-1.5 mb-3.5">
          {(alunos || []).map((a) => (
            <button
              key={a.id}
              onClick={() => setAlunoEspecifico(a)}
              className={`w-full text-left px-2.5 py-2.5 rounded-lg text-[0.78125rem] flex justify-between ${
                alunoEspecifico?.id === a.id ? "bg-greenDim text-greenText font-bold" : ""
              }`}
            >
              {a.nome}
              {alunoEspecifico?.id === a.id && <span>✓</span>}
            </button>
          ))}
        </div>
      )}

      <Field label="Modelo">
        <select className={inputCls} onChange={(e) => applyTemplate(e.target.value)} defaultValue="custom">
          <option value="custom">Personalizada</option>
          <option value="motiv">Motivacional de segunda</option>
          <option value="pag">Lembrete de pagamento</option>
          <option value="valid">Validação semanal</option>
        </select>
      </Field>
      <Field label="Título">
        <input className={inputCls} placeholder="Ex: Sua semana começa agora" value={title} onChange={(e) => setTitle(e.target.value)} />
      </Field>
      <Field label="Mensagem">
        <textarea className={inputCls} rows={3} placeholder="Texto que aparece no card e no push" value={body} onChange={(e) => setBody(e.target.value)} />
      </Field>

      <Field label="Ao tocar no aviso, abrir">
        <select className={inputCls} value={destino} onChange={(e) => setDestino(e.target.value)} aria-label="Tela que o aviso abre">
          {DESTINOS.map(([v, r]) => (
            <option key={v} value={v}>{r}</option>
          ))}
        </select>
      </Field>

      <Field label="Pré-visualização — como o aluno vê">
        <Card featured className="!p-4">
          <div className="text-[0.75rem] font-extrabold tracking-wide text-greenText">PRÓXIMO AVISO</div>
          <div className="font-display font-bold text-[1.0625rem] mt-1.5">{title || "Título aparece aqui"}</div>
          <div className="text-[0.75rem] text-muted mt-1">{body || "A mensagem aparece aqui conforme você digita."}</div>
        </Card>
      </Field>

      <PrimaryButton onClick={requestSend} disabled={sending}>Enviar agora</PrimaryButton>
      <OutlineButton onClick={() => navigate("/treinador")}>Cancelar</OutlineButton>
      {feedback && <div className="text-[0.75rem] text-muted mt-3">{feedback}</div>}

      {confirming && (
        <div className="fixed inset-0 bg-black/75 z-50 flex items-end justify-center">
          <div className="w-full max-w-[420px] bg-surface border border-line border-b-0 rounded-t-[22px] p-6 text-center sheet-enter">
            <div className="font-display font-bold text-[1.0625rem]">Confirmar envio</div>
            <div className="text-[0.78125rem] text-muted mt-2">Isso vai enviar agora para {audienceLabel()}. Confirma?</div>
            <PrimaryButton onClick={dispatch}>Confirmar e enviar</PrimaryButton>
            <OutlineButton onClick={() => setConfirming(false)}>Cancelar</OutlineButton>
          </div>
        </div>
      )}
    </div>
  );
}

const inputCls = "w-full bg-surface border border-line rounded-xl px-3.5 py-3 text-ink text-[0.8125rem] outline-none focus:border-green resize-none";

function Field({ label, children }) {
  return (
    <label className="block mb-3.5">
      <span className="block text-[0.75rem] font-extrabold tracking-wide uppercase text-muted mb-1.5">{label}</span>
      {children}
    </label>
  );
}
