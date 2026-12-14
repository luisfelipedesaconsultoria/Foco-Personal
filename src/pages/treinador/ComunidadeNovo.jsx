import React, { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { apiPost } from "../../lib/api";
import { useAuth } from "../../hooks/useAuth";
import { PrimaryButton, OutlineButton, Card, Campo, Spinner, inputCls } from "../../components/ui";
import LinkConvite from "../../components/LinkConvite";
import { IconChevronLeft, IconCheck } from "../../icons";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const VAZIO = { nome: "", email: "", telefone: "", tipo: "Consultoria online" };

// Cadastrar aluno (pré-cadastro): o personal preenche o que sabe e conclui. O aluno entra de duas formas, à escolha dele:
// pelo link de acesso (gerado aqui ou depois, na ficha do aluno) ou criando a conta sozinho com o código do personal e o
// mesmo e-mail. Concluir NÃO obriga a gerar link.
export default function ComunidadeNovo() {
  const navigate = useNavigate();
  const { isDemo } = useAuth();
  // Vindo de "Quem pediu para treinar": nome, telefone e e-mail já preenchidos.
  const interessado = useLocation().state?.interessado || null;
  const [form, setForm] = useState({ ...VAZIO, nome: interessado?.nome || "", email: interessado?.email || "", telefone: interessado?.telefone || "" });
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(null); // "concluir" | "link" | null
  const [feito, setFeito] = useState(null); // { alunoId, nome, telefone, link }
  const [gerandoLink, setGerandoLink] = useState(false);

  const set = (campo) => (e) => setForm((f) => ({ ...f, [campo]: e.target.value }));

  const validar = () => {
    if (form.nome.trim().length < 2) return "Digite o nome completo do aluno.";
    if (!form.email.trim()) return "Digite o e-mail do aluno.";
    if (!EMAIL.test(form.email.trim())) return "Esse e-mail não parece certo. Confira e tente de novo.";
    return "";
  };

  // Salva o pré-cadastro. Com `comLink`, já devolve o link de acesso.
  const cadastrar = async (comLink) => {
    const dados = { nome: form.nome.trim(), email: form.email.trim().toLowerCase(), telefone: form.telefone.trim(), tipo: form.tipo, gerarLink: comLink };
    if (isDemo) {
      const { demoAlunos } = await import("../../lib/demoData");
      const id = `demo-novo-${Date.now()}`;
      demoAlunos.push({ id, treinadorId: "demo-treinador", nome: dados.nome, email: dados.email, telefone: dados.telefone || null, tipo: dados.tipo === "Presencial" ? "presencial" : "consultoria", status: "convite_enviado", comTreino: false, diasSemTreinar: null });
      return { alunoId: id, link: comLink ? `${window.location.origin}/confirmando?demo=1` : null };
    }
    const res = await apiPost("/api/invite-student", dados);
    if (interessado) await apiPost("/api/pagina-publica?acao=interessado", { id: interessado.id, status: "aluno" }).catch(() => {});
    return { alunoId: res.alunoId, link: res.link || null };
  };

  const enviar = async (comLink) => {
    const msg = validar();
    setErro(msg);
    if (msg) return;
    setEnviando(comLink ? "link" : "concluir");
    try {
      const r = await cadastrar(comLink);
      setFeito({ alunoId: r.alunoId, nome: form.nome.trim(), telefone: form.telefone, link: r.link });
    } catch (err) {
      setErro(err.message || "Não foi possível cadastrar agora. Tente de novo.");
    } finally {
      setEnviando(null);
    }
  };

  // Depois de concluir: gera (ou gera de novo) o link de acesso do aluno recém-cadastrado.
  const gerarLink = async () => {
    setGerandoLink(true);
    setErro("");
    try {
      const r = await cadastrar(true);
      setFeito((f) => ({ ...f, link: r.link }));
    } catch (err) {
      setErro(err.message || "Não foi possível gerar o link agora.");
    } finally {
      setGerandoLink(false);
    }
  };

  const outro = () => {
    setFeito(null);
    setForm(VAZIO);
    setErro("");
  };

  if (feito) {
    return (
      <div className="px-[18px] pt-6 pb-8 page-enter" data-testid="aluno-cadastrado">
        <button onClick={() => navigate("/treinador/alunos")} className="min-h-[44px] -ml-1 pr-3 flex items-center gap-1 text-[0.75rem] font-bold text-muted toque">
          <IconChevronLeft size={16} /> Alunos
        </button>
        <div className="flex items-center gap-3 mt-2">
          <div className="w-11 h-11 rounded-full bg-greenDim text-greenText flex items-center justify-center flex-shrink-0" aria-hidden="true">
            <IconCheck size={22} />
          </div>
          <div className="min-w-0">
            <h1 className="font-display text-[1.375rem] font-bold leading-tight">Aluno cadastrado</h1>
            <div className="text-[0.8125rem] text-muted truncate">{feito.nome}</div>
          </div>
        </div>
        <div className="text-[0.8125rem] text-muted mt-3 leading-relaxed">A ficha já está nos seus alunos. Ele vira "Ativo" quando entrar no app pela primeira vez.</div>

        <Card className="mt-5">
          <div className="font-bold text-[0.875rem]">Como ele entra</div>
          {feito.link ? (
            <div className="mt-3">
              <LinkConvite link={feito.link} nome={feito.nome} telefone={feito.telefone} />
            </div>
          ) : (
            <>
              <div className="text-[0.8125rem] text-muted mt-1 leading-relaxed">Mande o link de acesso agora, ou depois pela ficha dele ("Reenviar convite").</div>
              <PrimaryButton type="button" onClick={gerarLink} disabled={gerandoLink} data-testid="gerar-link-depois">
                {gerandoLink ? <Spinner size={16} color="rgb(var(--c-on-marca))" /> : "Gerar link de acesso"}
              </PrimaryButton>
            </>
          )}
          <div className="text-[0.75rem] text-muted mt-4 pt-3 border-t border-line leading-relaxed">
            Se preferir, ele mesmo conclui, sem link e sem código: na tela de entrada do app, digita o e-mail e toca em "Primeiro acesso". O sistema acha este cadastro, ele confirma o WhatsApp e cria a senha.
          </div>
        </Card>
        {erro && (
          <div role="alert" className="text-[0.8125rem] text-coral mt-3 leading-relaxed">
            {erro}
          </div>
        )}

        <PrimaryButton type="button" onClick={() => navigate(`/treinador/alunos/${feito.alunoId}`)} data-testid="ver-aluno-cadastrado">
          Ver o aluno
        </PrimaryButton>
        <OutlineButton type="button" onClick={outro}>
          Cadastrar outro aluno
        </OutlineButton>
      </div>
    );
  }

  return (
    <div className="px-[18px] pt-6 pb-8 page-enter" data-testid="cadastrar-aluno">
      <button onClick={() => navigate(-1)} className="min-h-[44px] -ml-1 pr-3 flex items-center gap-1 text-[0.75rem] font-bold text-muted toque">
        <IconChevronLeft size={16} /> Voltar
      </button>
      <h1 className="font-display text-[1.625rem] font-bold leading-tight">Cadastrar aluno</h1>
      <div className="text-[0.8125rem] text-muted mt-1 mb-5 leading-relaxed">Preencha o que você já sabe. Depois de concluir, você decide como ele entra no app.</div>

      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          enviar(false);
        }}
      >
        <Campo rotulo="Nome completo" className="mb-3.5">
          <input name="nome" className={inputCls} placeholder="Nome do aluno" value={form.nome} onChange={set("nome")} autoComplete="off" maxLength={120} />
        </Campo>
        <Campo rotulo="E-mail" dica="É com ele que o aluno entra no app." className="mb-3.5">
          <input name="email" type="email" inputMode="email" autoCapitalize="none" className={inputCls} placeholder="email@exemplo.com" value={form.email} onChange={set("email")} autoComplete="off" />
        </Campo>
        <Campo rotulo="WhatsApp" dica="Opcional. Com o número, o link já abre a conversa com ele." className="mb-3.5">
          <input name="telefone" type="tel" inputMode="tel" className={inputCls} placeholder="(00) 00000-0000" value={form.telefone} onChange={set("telefone")} autoComplete="off" />
        </Campo>
        <Campo rotulo="Tipo de atendimento" className="mb-1">
          <select name="tipo" className={inputCls} value={form.tipo} onChange={set("tipo")}>
            <option>Consultoria online</option>
            <option>Presencial</option>
          </select>
        </Campo>

        {erro && (
          <div role="alert" className="text-[0.8125rem] text-coral mt-3 leading-relaxed" data-testid="erro-cadastro">
            {erro}
          </div>
        )}

        <PrimaryButton type="submit" disabled={!!enviando} data-testid="concluir-cadastro">
          {enviando === "concluir" ? <Spinner size={16} color="rgb(var(--c-on-marca))" /> : "Concluir cadastro"}
        </PrimaryButton>
        <OutlineButton type="button" onClick={() => enviar(true)} disabled={!!enviando} data-testid="cadastrar-e-gerar-link">
          {enviando === "link" ? <Spinner size={16} /> : "Concluir e gerar link de acesso"}
        </OutlineButton>
      </form>
    </div>
  );
}
