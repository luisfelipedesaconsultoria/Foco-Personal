import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { isSignInWithEmailLink } from "firebase/auth";
import { PrimaryButton, OutlineButton, Logo, Spinner, inputCls } from "../components/ui";
import { auth, FIREBASE_CONFIGURED } from "../lib/firebase";

// Os botões "demo" só aparecem sem Firebase configurado (ou se alguém ligar de
// propósito com VITE_ENABLE_DEMO=true) — em produção o usuário real não os vê.
const MOSTRAR_DEMO = !FIREBASE_CONFIGURED || import.meta.env.VITE_ENABLE_DEMO === "true";

const DESTINO = { admin: "/admin", treinador: "/treinador", aluno: "/aluno" };

export default function Login() {
  const { signInWithPassword, resetPassword, sendMagicLink, enterDemo, loading, role, authError } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [verSenha, setVerSenha] = useState(false);
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");
  const [entrando, setEntrando] = useState(false);
  const [enviandoEmail, setEnviandoEmail] = useState(false);

  useEffect(() => {
    // Links de acesso enviados antes da correção apontavam para "/": encaminha
    // para a tela que conclui o login, preservando o código do link.
    if (FIREBASE_CONFIGURED && isSignInWithEmailLink(auth, window.location.href)) {
      navigate(`/confirmando${window.location.search}`, { replace: true });
    }
  }, [navigate]);

  useEffect(() => {
    if (!loading && role) navigate(DESTINO[role] || "/", { replace: true });
  }, [loading, role, navigate]);

  const handleEntrar = async (e) => {
    e.preventDefault();
    setErro("");
    setAviso("");
    if (!email.trim() || !senha) {
      setErro("Digite seu e-mail e sua senha.");
      return;
    }
    setEntrando(true);
    const r = await signInWithPassword(email, senha);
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

  return (
    <div className="min-h-screen flex items-center px-7 page-enter">
      <div className="w-full max-w-[420px] mx-auto">
        <Logo size={30} />
        <div className="font-display text-[1.875rem] font-bold mt-5">Entrar</div>
        <div className="text-[0.78125rem] text-muted mt-2 leading-relaxed">Use seu e-mail e sua senha.</div>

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

          <button type="button" onClick={handleEsqueci} disabled={enviandoEmail} className="mt-2.5 text-[0.75rem] font-bold text-green disabled:opacity-50">
            Esqueci minha senha
          </button>

          <PrimaryButton type="submit" disabled={entrando}>
            {entrando ? <Spinner size={16} color="#04140A" /> : "Entrar"}
          </PrimaryButton>
        </form>

        {(erro || authError) && (
          <div role="alert" className="text-[0.75rem] text-coral mt-3 leading-relaxed">
            {erro || authError}
          </div>
        )}
        {aviso && (
          <div role="status" className="text-[0.75rem] text-muted mt-3 leading-relaxed">
            {aviso}
          </div>
        )}

        <div className="mt-7 pt-5 border-t border-line text-[0.75rem] text-muted leading-relaxed">
          <div className="font-bold text-ink text-[0.75rem] mb-1">Primeiro acesso?</div>
          Abra o link que seu treinador (ou o admin) mandou. Nele você cria sua senha. Perdeu o link?{" "}
          <button type="button" onClick={handleLink} disabled={enviandoEmail} className="font-bold text-green underline disabled:opacity-50">
            Receber um link por e-mail
          </button>
          .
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
