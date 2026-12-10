import React, { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { apiPost } from "../../lib/api";
import { useAuth } from "../../hooks/useAuth";
import { PrimaryButton, Card } from "../../components/ui";
import LinkConvite from "../../components/LinkConvite";
import { IconChevronLeft } from "../../icons";

export default function ComunidadeNovo() {
  const navigate = useNavigate();
  const { isDemo } = useAuth();
  // Vindo de "Quem pediu para treinar": nome, telefone e e-mail já preenchidos.
  const interessado = useLocation().state?.interessado || null;
  const [form, setForm] = useState({ nome: interessado?.nome || "", email: interessado?.email || "", telefone: interessado?.telefone || "", tipo: "Consultoria online" });
  const [link, setLink] = useState("");
  const [feedback, setFeedback] = useState("");
  const [sending, setSending] = useState(false);

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const submit = async () => {
    if (!form.nome.trim() || !form.email.trim()) {
      setFeedback("Preencha nome e e-mail.");
      return;
    }
    setSending(true);
    setFeedback("");
    try {
      if (isDemo) {
        setLink(`${window.location.origin}/?convite=${btoa(form.email)}`);
        setFeedback("Link de demonstração gerado.");
      } else {
        const res = await apiPost("/api/invite-student", form);
        if (interessado) await apiPost("/api/pagina-publica?acao=interessado", { id: interessado.id, status: "aluno" }).catch(() => {});
        setLink(res.link);
        setFeedback("Aluno cadastrado. Envie o link pra ele pelo WhatsApp ou copie.");
      }
    } catch (err) {
      setFeedback("Erro: " + err.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="px-[18px] pt-6 pb-6 page-enter">
      <button onClick={() => navigate(-1)} className="flex items-center gap-1 text-[0.75rem] font-bold text-muted mb-4">
        <IconChevronLeft size={16} /> Voltar
      </button>
      <div className="font-display text-[1.3125rem] font-bold mb-5">Cadastrar aluno</div>

      <Field label="Nome completo"><input className={inputCls} placeholder="Nome do aluno" value={form.nome} onChange={set("nome")} /></Field>
      <Field label="E-mail"><input type="email" className={inputCls} placeholder="email@exemplo.com" value={form.email} onChange={set("email")} /></Field>
      <Field label="Telefone"><input className={inputCls} placeholder="(00) 00000-0000" value={form.telefone} onChange={set("telefone")} /></Field>
      <Field label="Tipo de atendimento">
        <select className={inputCls} value={form.tipo} onChange={set("tipo")}>
          <option>Consultoria online</option>
          <option>Presencial</option>
        </select>
      </Field>

      <PrimaryButton onClick={submit} disabled={sending}>Gerar link de acesso</PrimaryButton>

      {link && (
        <Card className="mt-4">
          <LinkConvite link={link} nome={form.nome.trim()} telefone={form.telefone} />
        </Card>
      )}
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
