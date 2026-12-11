import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { isSignInWithEmailLink } from "firebase/auth";
import { PrimaryButton, OutlineButton, Logo, Spinner, inputCls } from "../components/ui";
import { auth, FIREBASE_CONFIGURED } from "../lib/firebase";
import { caminhoInterno } from "../lib/avisos";

// Os botões "demo" só aparecem sem Firebase configurado (ou se alguém ligar de
// propósito com VITE_ENABLE_DEMO=true) — em produção o usuário real não os vê.
const MOSTRAR_DEMO = !FIREBASE_CONFIGURED || import.meta.env.VITE_ENABLE_DEMO === "true";

const DESTINO = { admin: "/admin", treinador: "/treinador", aluno: "/aluno" };

// Destino pedido antes do login (?ir=): só vale se for caminho interno da área da própria pessoa.
function destinoDepoisDoLogin(papel) {
  const raiz = DESTINO[papel];
  const ir = raiz ? caminhoInterno(new URLSearchParams(window.location.search).get("ir"), [raiz]) : null;
  return ir || raiz || "/";
}

export default function Login() {
  const { signInWithPassword, resetPassword, sendMagicLink, enterDemo, loading, role, authError, firebaseUser, recarregarPerfil } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [verSenha, setVerSenha] = useState(false);
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");
  const [entrando, setEntrando] = useState(false);
  const [enviandoEmail, setEnviandoEmail] = useState(false);
  const MOSTRAR_DEMO_ATIVO = MOSTRAR_DEMO && new URLSearchParams(window.location.search).has("demo");

  useEffect(() => {
    // Links de acesso enviados antes da correção apontavam para "/": encaminha
    // para a tela que conclui o login, preservando o código do link.
    if (FIREBASE_CONFIGURED && isSignInWithEmailLink(auth, window.location.href)) {
      navigate(`/confirmando${window.location.search}`, { replace: true });
    }
  }, [navigate]);

  useEffect(() => {
    if (!loading && role) navigate(destinoDepoisDoLogin(role), { replace: true });
  }, [loading, role, navigate]);

  // Atalho de conferência visual (só existe quando a demonstração está ligada).
  useEffect(() => {
    if (!MOSTRAR_DEMO) return;
    const q = new URLSearchParams(window.location.search);
    const papel = q.get("demo");
    if (DESTINO[papel]) {
      enterDemo(papel);
      navigate(q.get("ir") || DESTINO[papel], { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleEntrar = async (e) => {
    e.preventDefault();
    setErro("");
    setAviso("");
    // Lê os campos direto do formulário: o preenchimento automático do iPhone e do Google às vezes
    // coloca o texto sem avisar o React, e o estado ficava vazio mesmo com os campos preenchidos.
    const campos = e.currentTarget.elements;
    const emailDigitado = String(campos.username?.value ?? email).trim();
    const senhaDigitada = String(campos.password?.value ?? senha);
    if (!emailDigitado || !senhaDigitada) {
      setErro("Digite seu e-mail e sua senha.");
      return;
    }
    setEntrando(true);
    const r = await signInWithPassword(emailDigitado, senhaDigitada);
    setEntrando(false);
    if (!r.ok) setErro(r.error || "Não foi possível entrar.");
    // Quando entra, o efeito acima leva a pessoa para a tela do papel dela.
  };

  const handleEsqueci = async () => {
    setErro("");
    setAviso("");
    if (!email.trim()) {
      setErro("Digite seu e-mail acima e toque de novo em \"Esqueci minha senha\".");
      return;
    }
    setEnviandoEmail(true);
    try {
      await resetPassword(email);
      setAviso("Se esse e-mail tiver cadastro, você vai receber um e-mail para criar uma senha nova. Olhe também o spam.");
    } catch (err) {
      setErro(err.message);
    } finally {
      setEnviandoEmail(false);
    }
  };

  const handleLink = async () => {
    setErro("");
    setAviso("");
    if (!email.trim()) {
      setErro("Digite seu e-mail acima para receber o link.");
      return;
    }
    setEnviandoEmail(true);
    try {
      await sendMagicLink(email.trim());
      setAviso("Link enviado. Confira seu e-mail (olhe também o spam) e abra o link neste aparelho.");
    } catch (err) {
      setErro("Não foi possível enviar o link: " + err.message);
    } finally {
      setEnviandoEmail(false);
    }
  };

  const goDemo = (r) => {
    enterDemo(r);
    navigate(DESTINO[r], { replace: true });
  };

  // Sessão salva sendo restaurada (ou já entrando): marca e movimento, nunca o formulário por alguns segundos.
  if (!MOSTRAR_DEMO_ATIVO && (loading || (firebaseUser && role))) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-5" role="status" aria-label="Abrindo o app">
        <Logo size={72} texto={false} />
        <Spinner size={22} color="rgb(var(--c-marca))" />
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden min-h-screen flex items-center px-7 page-enter">
      <div aria-hidden="true" className="pointer-events-none absolute -top-32 -right-24 w-[360px] h-[360px] rounded-full opacity-40 blur-3xl" style={{ background: "rgb(var(--c-marca) / 0.35)" }} />
      <div className="relative w-full max-w-[420px] mx-auto py-10">
        <Logo size={56} />
        <h1 className="font-display text-[2.125rem] font-bold leading-[1.1] mt-8">Seu treino,<br />com foco.</h1>
        <div className="text-[0.9375rem] text-muted mt-3 leading-relaxed">Entre com seu e-mail e sua senha para continuar.</div>

        <form onSubmit={handleEntrar} noValidate>
          <label htmlFor="login-email" className="block text-[0.75rem] font-extrabold tracking-wider uppercase text-muted mt-8 mb-1.5">
            E-mail
          </label>
          <input
            id="login-email"
            className={inputCls}
            type="email"
            name="username"
            autoComplete="username"
            inputMode="email"
            autoCapitalize="none"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="seuemail@exemplo.com"
          />

          <label htmlFor="login-senha" className="block text-[0.75rem] font-extrabold tracking-wider uppercase text-muted mt-4 mb-1.5">
            Senha
          </label>
          <div className="relative">
            <input
              id="login-senha"
              className={`${inputCls} pr-16`}
              type={verSenha ? "text" : "password"}
              name="password"
              autoComplete="current-password"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              placeholder="Sua senha"
            />
            <button
              type="button"
              onClick={() => setVerSenha((v) => !v)}
              aria-label={verSenha ? "Esconder senha" : "Mostrar senha"}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[0.75rem] font-bold text-muted"
            >
              {verSenha ? "Esconder" : "Mostrar"}
            </button>
          </div>

          <button type="button" onClick={handleEsqueci} disabled={enviandoEmail} className="mt-2.5 text-[0.75rem] font-bold text-greenText disabled:opacity-50">
            Esqueci minha senha
          </button>

          <PrimaryButton type="submit" disabled={entrando}>
            {entrando ? <Spinner size={16} color="rgb(var(--c-on-marca))" /> : "Entrar"}
          </PrimaryButton>
        </form>

        {(erro || authError) && (
          <div role="alert" className="text-[0.75rem] text-coral mt-3 leading-relaxed">
            {erro || authError}
          </div>
        )}
        {/* Sessão mantida, mas o perfil não carregou (falha passageira): basta tentar de novo. */}
        {firebaseUser && !role && authError && !loading && (
          <button type="button" onClick={recarregarPerfil} className="mt-3 min-h-[44px] rounded-full border-2 border-green px-5 text-[0.8125rem] font-bold text-greenText">
            Tentar de novo
          </button>
        )}
        {aviso && (
          <div role="status" className="text-[0.75rem] text-muted mt-3 leading-relaxed">
            {aviso}
          </div>
        )}

        <div className="mt-7 pt-5 border-t border-line text-[0.75rem] text-muted leading-relaxed">
          <div className="rounded-2xl border border-line p-3.5 mb-4">
            <div className="font-bold text-ink text-[0.8125rem]">Sou aluno e ainda não tenho conta</div>
            <div className="mt-0.5">Use o código que seu personal te mandou.</div>
            <a href="/cadastro-aluno" data-testid="criar-conta-aluno" className="inline-block mt-1 font-bold text-greenText underline min-h-[32px]">
              Criar minha conta de aluno
            </a>
          </div>
          <div className="font-bold text-ink text-[0.75rem] mb-1">Recebeu um convite por e-mail?</div>
          Abra o link que seu treinador mandou. Nele você cria sua senha. Perdeu o link?{" "}
          <button type="button" onClick={handleLink} disabled={enviandoEmail} className="font-bold text-greenText underline disabled:opacity-50">
            Receber um link por e-mail
          </button>
          .
          <div className="mt-4 rounded-2xl border border-line p-3.5">
            <div className="font-bold text-ink text-[0.8125rem]">É personal trainer?</div>
            <a href="/comecar" className="inline-block mt-1 font-bold text-greenText underline min-h-[32px]">
              Teste grátis por 7 dias, sem cartão
            </a>
          </div>
          <a href="/privacidade" className="block mt-3 font-bold text-muted underline">
            Política de privacidade
          </a>
        </div>

        {MOSTRAR_DEMO && (
          <>
            <div className="flex items-center gap-2.5 my-5 text-muted text-[0.75rem]">
              <span className="flex-1 h-px bg-line" />
              ou
              <span className="flex-1 h-px bg-line" />
            </div>
            <OutlineButton onClick={() => goDemo("aluno")}>Continuar como aluno (demo)</OutlineButton>
            <OutlineButton onClick={() => goDemo("treinador")}>Continuar como treinador (demo)</OutlineButton>
            <OutlineButton onClick={() => goDemo("admin")}>Continuar como admin (demo)</OutlineButton>
          </>
        )}
      </div>
    </div>
  );
}
