import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useAlunos, useRegistrarContato } from "../../hooks/useData";
import { useAuth } from "../../hooks/useAuth";
import { apiPost } from "../../lib/api";
import { Card, Chip, PrimaryButton, ConfirmarSheet, ErrorState } from "../../components/ui";
import { whatsappUrl } from "../../lib/format";

const TEMPLATES = {
  motiv: { title: "Segunda de partida", body: "Sua semana começa agora. Mantenha a rotina.", destino: "/aluno/treino" },
  pag: { title: "Lembrete de pagamento", body: "Sua mensalidade vence em breve.", destino: "/aluno/pagamentos" },
  valid: { title: "Balanço do mês", body: "Como foi o seu período? Toque para responder.", destino: "/aluno/checkin" },
};

// Para onde o toque no aviso leva o aluno.
const DESTINOS = [
  ["/aluno", "Início"],
  ["/aluno/treino", "Meu treino"],
  ["/aluno/checkin", "Balanço do mês"],
  ["/aluno/avaliacao?aba=avaliacoes", "Avaliações"],
  ["/aluno/avaliacao", "Evolução"],
  ["/aluno/pagamentos", "Pagamentos"],
  ["/aluno/cardio", "Aula ao vivo"],
];

const AUDIENCES = ["Todos os alunos", "Somente presencial", "Somente consultoria online", "Somente avulso", "especifico"];

// Formato "Aviso" do Enviar (Mensagens, vídeos e avisos). Para um aluno só, o canal é escolha do personal dentro do compositor: no app (push + feed)
// ou no WhatsApp, e o que vai pelo WhatsApp também fica registrado como contato (aparece no "último contato" da Atenção).
export default function Notificacao() {
  const { isDemo } = useAuth();
  const registrarContato = useRegistrarContato();
  // O passo "falar com o aluno" da ficha chega aqui já com o canal e o texto (?canal=whatsapp&texto=...).
  const [canal, setCanal] = useState(() => (new URLSearchParams(window.location.search).get("canal") === "whatsapp" ? "whatsapp" : "app"));
  const { data: alunos, error: erroAlunos, refetch: refazerAlunos } = useAlunos();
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
  const [body, setBody] = useState(() => new URLSearchParams(window.location.search).get("texto") || "");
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

  const porWhatsApp = audience === "especifico" && canal === "whatsapp";
  const abrirWhatsApp = async () => {
    if (!alunoEspecifico) return setFeedback("Escolha um aluno.");
    if (!body.trim()) return setFeedback("Escreva a mensagem.");
    window.open(whatsappUrl(alunoEspecifico.telefone, `${title.trim() ? `${title.trim()}\n` : ""}${body.trim()}`), "_blank", "noopener,noreferrer");
    try {
      await registrarContato(alunoEspecifico.id, "whatsapp", "mensagem");
      setFeedback("WhatsApp aberto. O contato ficou registrado.");
    } catch {
      setFeedback("WhatsApp aberto, mas não consegui registrar o contato.");
    }
  };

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
    <div className="pb-6 relative" data-testid="enviar-aviso">
      {erroAlunos && alunos == null && <ErrorState message={`Não consegui carregar seus alunos. ${erroAlunos}`} onRetry={refazerAlunos} />}

      <Field label="Destinatários">
        <select className={inputCls} value={audience} onChange={(e) => setAudience(e.target.value)}>
          <option value="Todos os alunos">Todos os alunos</option>
          <option value="Somente presencial">Somente presencial</option>
          <option value="Somente consultoria online">Somente consultoria online</option>
          <option value="Somente avulso">Somente avulso</option>
          <option value="especifico">Aluno específico</option>
        </select>
      </Field>
      {audience === "especifico" && (
        <div className="bg-superficie border border-linha rounded-controle p-1.5 mb-3.5">
          {(alunos || []).map((a) => (
            <button
              key={a.id}
              onClick={() => setAlunoEspecifico(a)}
              className={`w-full text-left px-2.5 py-2.5 rounded-selo text-legenda flex justify-between ${
                alunoEspecifico?.id === a.id ? "bg-marca-fraca text-marca-texto font-bold" : ""
              }`}
            >
              {a.nome}
              {alunoEspecifico?.id === a.id && <span>✓</span>}
            </button>
          ))}
        </div>
      )}

      {audience === "especifico" && (
        <Field label="Canal">
          <div className="flex gap-2" role="group" aria-label="Canal do aviso">
            <Chip ativo={canal === "app"} onClick={() => setCanal("app")} data-testid="canal-app">No app</Chip>
            <Chip ativo={canal === "whatsapp"} onClick={() => setCanal("whatsapp")} data-testid="canal-whatsapp">WhatsApp</Chip>
          </div>
          {canal === "whatsapp" && !alunoEspecifico?.telefone && alunoEspecifico && <span className="block text-legenda text-texto-2 mt-1.5">Este aluno não tem telefone cadastrado.</span>}
        </Field>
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
          <div className="text-legenda font-extrabold tracking-wide text-marca-texto">PRÓXIMO AVISO</div>
          <div className="font-display font-bold text-secao mt-1.5">{title || "Título aparece aqui"}</div>
          <div className="text-legenda text-texto-2 mt-1">{body || "A mensagem aparece aqui conforme você digita."}</div>
        </Card>
      </Field>

      {porWhatsApp ? (
        <PrimaryButton onClick={abrirWhatsApp} disabled={!alunoEspecifico?.telefone} data-testid="enviar-whatsapp">Abrir no WhatsApp</PrimaryButton>
      ) : (
        <PrimaryButton onClick={requestSend} disabled={sending}>Enviar agora</PrimaryButton>
      )}
      {feedback && <div className="text-legenda text-texto-2 mt-3">{feedback}</div>}

      {confirming && (
        <ConfirmarSheet titulo="Confirmar envio" texto={`Isso vai enviar agora para ${audienceLabel()}. Confirma?`} confirmar="Confirmar e enviar" onConfirmar={dispatch} onCancelar={() => setConfirming(false)} />
      )}
    </div>
  );
}

const inputCls = "w-full bg-superficie border border-linha rounded-controle px-3.5 py-3 text-texto text-apoio outline-none focus:border-marca resize-none";

function Field({ label, children }) {
  return (
    <label className="block mb-3.5">
      <span className="block text-legenda font-extrabold tracking-wide uppercase text-texto-2 mb-1.5">{label}</span>
      {children}
    </label>
  );
}
