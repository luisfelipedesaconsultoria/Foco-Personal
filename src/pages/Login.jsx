import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { isSignInWithEmailLink } from "firebase/auth";
import { PrimaryButton, OutlineButton, Logo, Spinner } from "../components/ui";
import { auth, FIREBASE_CONFIGURED } from "../lib/firebase";

// Os botões "demo" só aparecem sem Firebase configurado (ou se alguém ligar de
// propósito com VITE_ENABLE_DEMO=true) — em produção o usuário real não os vê.
const MOSTRAR_DEMO = !FIREBASE_CONFIGURED || import.meta.env.VITE_ENABLE_DEMO === "true";

export default function Login() {
  const { sendMagicLink, enterDemo, loading, role, authError } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [feedback, setFeedback] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    // Links de acesso enviados antes da correção apontavam para "/": encaminha
    // para a tela que conclui o login, preservando o código do link.
    if (FIREBASE_CONFIGURED && isSignInWithEmailLink(auth, window.location.href)) {
      navigate(`/confirmando${window.location.search}`, { replace: true });
    }
  }, [navigate]);

  useEffect(() => {
    if (!loading && role) {
      navigate(role === "admin" ? "/admin" : role === "treinador" ? "/treinador" : "/aluno", { replace: true });
    }
  }, [loading, role, navigate]);

  const handleSend = async () => {
    if (!email.trim()) {
      setFeedback("Digite um e-mail válido.");
      return;
    }
    if (!FIREBASE_CONFIGURED) {
      setFeedback("Firebase ainda não configurado — use o modo demonstração por enquanto.");
      return;
    }
    setSending(true);
    setFeedback("");
    try {
      await sendMagicLink(email.trim());
      setFeedback("Link enviado — confira seu e-mail (olhe também o spam).");
    } catch (err) {
      setFeedback("Erro ao enviar: " + err.message);
    } finally {
      setSending(false);
    }
  };

  const goDemo = (role) => {
    enterDemo(role);
    navigate(role === "admin" ? "/admin" : role === "treinador" ? "/treinador" : "/aluno", { replace: true });
  };

  return (
    <div className="min-h-screen flex items-center px-7 page-enter">
      <div className="w-full">
        <Logo size={30} />
        <div className="font-display text-[30px] font-bold mt-5">Entrar</div>
        <div className="text-[12.5px] text-muted mt-2 leading-relaxed">
          Sem senha. Você recebe um link de acesso no seu e-mail.
        </div>

        <div className="text-[10.5px] font-extrabold tracking-wider uppercase text-muted mt-8 mb-1.5">E-mail</div>
        <input
          className="w-full bg-surface border border-line rounded-xl px-3.5 py-3 text-ink text-[13px] outline-none focus:border-green"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="seuemail@exemplo.com"
        />
        <PrimaryButton onClick={handleSend} disabled={sending}>
          {sending ? <Spinner size={16} color="#04140A" /> : "Enviar link de acesso"}
        </PrimaryButton>
        {authError && (
          <div role="alert" className="text-[12px] text-coral mt-3 leading-relaxed">
            {authError}
          </div>
        )}
        {feedback && (
          <div role="status" className="text-[11.5px] text-muted mt-3 leading-relaxed">
            {feedback}
          </div>
        )}

        {MOSTRAR_DEMO && (
          <>
            <div className="flex items-center gap-2.5 my-5 text-muted text-[11px]">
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
