import React, { useEffect, useRef, useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { sendEmailVerification } from "firebase/auth";
import { useAuth } from "../hooks/useAuth";
import { useSempreEscuro } from "../hooks/useSempreEscuro";
import { apiGet, apiPost } from "../lib/api";
import { auth } from "../lib/firebase";
import { formatBRL } from "../lib/format";
import { Logo, PrimaryButton, Spinner, ErrorState, inputCls } from "../components/ui";
import { IconCheck } from "../icons";

const DESTINO = { admin: "/admin", treinador: "/treinador", aluno: "/aluno" };

// Cadastro público do personal trainer: escolhe o plano, cria a conta e começa o teste grátis, sem convite
// e sem cartão. Endereço para divulgar: /comecar (ou /comecar?plano=completo).
export default function Comecar() {
  useSempreEscuro(); // decisão de 24/12/2026: o app segue o tema do aparelho; só a página de venda é sempre escura
  const { signInWithPassword, loading, role } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [oferta, setOferta] = useState(null);
  const [erroOferta, setErroOferta] = useState("");
  const [plano, setPlano] = useState(params.get("plano") || "");
  const [form, setForm] = useState({ nome: "", marca: "", email: "", senha: "", site: "" });
  const [verSenha, setVerSenha] = useState(false);
  const [aceito, setAceito] = useState(false);
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);
  const emCadastro = useRef(false); // segura o redirecionamento automático enquanto a conta é criada e a tela de boas-vindas não abre

  const carregar = () => {
    setErroOferta("");
    apiGet("/api/cadastro-treinador")
      .then((o) => {
        setOferta(o);
        setPlano((atual) => (o.planos.some((p) => p.id === atual) ? atual : (o.planos.find((p) => p.destaque) || o.planos[0]).id));
      })
      .catch((err) => setErroOferta(err.message || "Não foi possível carregar os planos."));
  };
  useEffect(carregar, []);

  if (!loading && role && !emCadastro.current) return <Navigate to={DESTINO[role] || "/"} replace />;

  const set = (campo) => (e) => setForm((f) => ({ ...f, [campo]: e.target.value }));
  const dias = oferta?.trialDias || 7;

  const enviar = async (e) => {
    e.preventDefault();
    // Lê os campos direto do formulário: o preenchimento automático nem sempre avisa o React.
    const campos = e.currentTarget.elements;
    const dados = {
      nome: String(campos.nome?.value ?? form.nome).trim(),
      marca: String(campos.marca?.value ?? form.marca).trim(),
      email: String(campos.username?.value ?? form.email).trim(),
      senha: String(campos.password?.value ?? form.senha),
    };
    setErro("");
    if (!dados.nome) return setErro("Digite seu nome.");
    if (!dados.email) return setErro("Digite seu e-mail.");
    if (dados.senha.length < 8) return setErro("A senha precisa ter pelo menos 8 caracteres.");
    if (!aceito) return setErro("Aceite a política de privacidade para continuar.");
    setEnviando(true);
    emCadastro.current = true;
    try {
      await apiPost("/api/cadastro-treinador", { ...dados, plano, aceito: true, site: form.site });
    } catch (err) {
      setEnviando(false);
      emCadastro.current = false;
      setErro(err.message || "Não foi possível criar a conta agora.");
      return;
    }
    // Conta criada: entra com a senha que acabou de escolher.
    const r = await signInWithPassword(dados.email, dados.senha);
    setEnviando(false);
    if (!r.ok) {
      emCadastro.current = false;
      setErro(`Sua conta foi criada, mas o login falhou: ${r.error || "tente entrar pela tela inicial."}`);
      return;
    }
    try {
      if (auth?.currentUser) await sendEmailVerification(auth.currentUser); // melhor esforço: não trava o cadastro
    } catch (err) {
      /* sem e-mail de confirmação: a conta funciona do mesmo jeito */
    }
    navigate("/boas-vindas", { replace: true });
  };

  return (
    <div className="min-h-screen px-[18px] py-8 page-enter max-w-[480px] mx-auto">
      <Logo size={36} />
      <h1 className="font-display text-numero-grande font-bold leading-[1.1] mt-6">Teste grátis por {dias} dias</h1>
      <p className="text-corpo text-texto-2 mt-3 leading-relaxed">
        Monte treinos, cadastre alunos e cobre por Pix pelo celular. Sem cartão e com tudo liberado. Quando o teste acabar, você decide se quer assinar por {formatBRL(oferta?.preco ?? 2990)} por mês.
      </p>

      {erroOferta ? (
        <div className="mt-6">
          <ErrorState message={erroOferta} onRetry={carregar} />
        </div>
      ) : !oferta ? (
        <div className="flex justify-center py-10">
          <Spinner size={22} color="rgb(var(--cor-marca))" />
        </div>
      ) : (
        <form onSubmit={enviar} noValidate className="mt-6">
          <div className="text-legenda font-extrabold tracking-wider uppercase text-texto-2 mb-2">O plano</div>
          <div className="space-y-2.5">
            {oferta.planos.map((p) => (
              <div key={p.id} className="w-full rounded-cartao border-2 border-marca bg-marca-fraca p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="font-display font-bold text-secao">{p.nome}</div>
                    <div className="text-apoio text-texto-2 mt-1">{p.descricao}</div>
                  </div>
                  {p.preco != null && (
                    <div className="text-right flex-shrink-0">
                      <div className="font-num text-titulo text-marca-texto leading-none">{formatBRL(p.preco)}</div>
                      <div className="text-legenda text-texto-2 mt-1">por mês</div>
                    </div>
                  )}
                </div>
                <ul className="mt-3 space-y-1.5">
                  {p.recursos.map((r) => (
                    <li key={r} className="flex items-start gap-2 text-apoio">
                      <IconCheck size={14} className="mt-0.5 flex-shrink-0 text-marca-texto" />
                      {r}
                    </li>
                  ))}
                </ul>
                <div className="text-legenda font-bold text-texto-2 mt-3">{p.preco != null ? `Grátis nos primeiros ${dias} dias. Depois, ${formatBRL(p.preco)} por mês, sem fidelidade.` : "Valor informado antes do fim do teste"}</div>
              </div>
            ))}
          </div>

          <div className="f-secao mt-6 mb-1"><h2>Crie sua conta</h2></div>

          <label htmlFor="cad-nome" className="block text-legenda font-extrabold tracking-wider uppercase text-texto-2 mt-3 mb-1.5">
            Seu nome
          </label>
          <input id="cad-nome" name="nome" className={inputCls} value={form.nome} onChange={set("nome")} autoComplete="name" maxLength={120} placeholder="Como seus alunos te chamam" />

          <label htmlFor="cad-marca" className="block text-legenda font-extrabold tracking-wider uppercase text-texto-2 mt-4 mb-1.5">
            Nome da sua marca <span className="normal-case font-semibold">(opcional)</span>
          </label>
          <input id="cad-marca" name="marca" className={inputCls} value={form.marca} onChange={set("marca")} maxLength={120} placeholder="Ex.: Rafa Fit Consultoria" />

          <label htmlFor="cad-email" className="block text-legenda font-extrabold tracking-wider uppercase text-texto-2 mt-4 mb-1.5">
            E-mail
          </label>
          <input id="cad-email" name="username" type="email" className={inputCls} value={form.email} onChange={set("email")} autoComplete="username" inputMode="email" autoCapitalize="none" placeholder="seuemail@exemplo.com" />

          <label htmlFor="cad-senha" className="block text-legenda font-extrabold tracking-wider uppercase text-texto-2 mt-4 mb-1.5">
            Senha
          </label>
          <div className="relative">
            <input id="cad-senha" name="password" type={verSenha ? "text" : "password"} className={`${inputCls} pr-20`} value={form.senha} onChange={set("senha")} autoComplete="new-password" placeholder="Pelo menos 8 caracteres" />
            <button type="button" onClick={() => setVerSenha((v) => !v)} aria-label={verSenha ? "Esconder senha" : "Mostrar senha"} className="absolute right-3 top-1/2 -translate-y-1/2 text-legenda font-bold text-texto-2 min-h-[44px]">
              {verSenha ? "Esconder" : "Mostrar"}
            </button>
          </div>

          {/* Campo escondido: só robô preenche. */}
          <div aria-hidden="true" style={{ position: "absolute", left: "-9999px", height: 0, overflow: "hidden" }}>
            <label htmlFor="cad-site">Não preencha</label>
            <input id="cad-site" name="site" tabIndex={-1} autoComplete="off" value={form.site} onChange={set("site")} />
          </div>

          <label className="flex items-start gap-3 mt-5 text-apoio leading-relaxed cursor-pointer">
            <input type="checkbox" checked={aceito} onChange={(e) => setAceito(e.target.checked)} className="mt-1 w-5 h-5 accent-[rgb(var(--cor-marca))] flex-shrink-0" />
            <span>
              Li e aceito a{" "}
              <a href="/privacidade" target="_blank" rel="noopener noreferrer" className="font-bold text-marca-texto underline">
                política de privacidade
              </a>
              .
            </span>
          </label>

          {erro && (
            <div role="alert" className="text-apoio text-erro mt-3 leading-relaxed">
              {erro}
            </div>
          )}

          <PrimaryButton type="submit" disabled={enviando || !plano}>
            {enviando ? <Spinner size={16} color="rgb(var(--cor-on-marca))" /> : `Começar meu teste de ${dias} dias`}
          </PrimaryButton>
          <div className="text-legenda text-texto-2 text-center mt-3">Sem cartão de crédito. Seus alunos continuam com acesso se o teste acabar.</div>
        </form>
      )}

      <div className="text-center mt-8 text-apoio text-texto-2">
        Já tem conta?{" "}
        <Link to="/" className="font-bold text-marca-texto underline">
          Entrar
        </Link>
      </div>
    </div>
  );
}
