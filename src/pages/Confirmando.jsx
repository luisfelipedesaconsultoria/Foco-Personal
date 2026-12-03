import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { Spinner, Logo, PrimaryButton } from "../components/ui";

const DESTINO = { admin: "/admin", treinador: "/treinador", aluno: "/aluno" };

export default function Confirmando() {
  const { completeSignIn } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [precisaEmail, setPrecisaEmail] = useState(false);
  const [email, setEmail] = useState("");
  const [enviando, setEnviando] = useState(false);
  const iniciou = useRef(false);

  const concluir = async (emailInformado) => {
    setEnviando(true);
    setError("");
    const r = await completeSignIn(emailInformado);
    setEnviando(false);

    if (r.needsEmail) {
      // Link aberto em outro aparelho/navegador: não temos o e-mail guardado.
      setPrecisaEmail(true);
      return;
    }
    if (r.me) {
      navigate(DESTINO[r.me.role] || "/", { replace: true });
      return;
    }
    if (!r.ok && !r.error) {
      // Não é um link de acesso (ex.: alguém abriu /confirmando direto).
      navigate("/", { replace: true });
      return;
    }
    // Se foi o e-mail digitado que não confere, deixa tentar de novo na mesma tela.
    setPrecisaEmail(!!r.emailErrado);
    setError(r.error || "Não foi possível concluir o acesso.");
  };

  useEffect(() => {
    // StrictMode roda o efeito duas vezes em desenvolvimento; o link só vale uma vez.
    if (iniciou.current) return;
    iniciou.current = true;
    concluir();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center px-7 flex-col gap-4">
      <Logo size={30} />

      {precisaEmail ? (
        <div className="w-full max-w-[340px]">
          <div className="text-[0.8125rem] text-center mb-1 font-bold">Confirme seu e-mail</div>
          <div className="text-[0.75rem] text-muted text-center mb-4">
            Você abriu o link em outro aparelho. Digite o e-mail que recebeu o link para concluir o acesso.
          </div>
          <input
            className="w-full bg-surface border border-line rounded-xl px-3.5 py-3 text-ink text-[0.8125rem] outline-none focus:border-green"
            type="email"
            autoComplete="email"
            placeholder="seuemail@exemplo.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-label="Seu e-mail"
          />
          <PrimaryButton onClick={() => concluir(email)} disabled={enviando || !email.trim()}>
            {enviando ? <Spinner size={16} color="rgb(var(--c-on-marca))" /> : "Concluir acesso"}
          </PrimaryButton>
          {error && (
            <div role="alert" className="text-[0.75rem] text-coral text-center mt-3">
              {error}
            </div>
          )}
        </div>
      ) : error ? (
        <>
          <div role="alert" className="text-sm text-coral text-center max-w-[320px]">
            {error}
          </div>
          <button className="text-xs text-muted underline" onClick={() => navigate("/", { replace: true })}>
            Voltar ao login
          </button>
        </>
      ) : (
        <>
          <Spinner size={24} color="rgb(var(--c-marca))" />
          <div className="text-[0.78125rem] text-muted">Confirmando acesso…</div>
        </>
      )}
    </div>
  );
}
