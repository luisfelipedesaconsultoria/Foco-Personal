import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from "react";
import { onAuthStateChanged, isSignInWithEmailLink, signInWithEmailLink, sendSignInLinkToEmail, signOut } from "firebase/auth";
import { auth, FIREBASE_CONFIGURED } from "../lib/firebase";
import { apiGet } from "../lib/api";

const AuthContext = createContext(null);

const MSG_GENERICA = "Não foi possível entrar agora. Tente de novo em instantes.";

// Traduz os erros do Firebase ao concluir o link mágico.
function mensagemErroLink(err) {
  switch (err?.code) {
    case "auth/invalid-action-code":
      return "Esse link já foi usado ou é inválido. Peça um novo link de acesso.";
    case "auth/expired-action-code":
      return "Esse link expirou. Peça um novo link de acesso.";
    case "auth/invalid-email":
      return "O e-mail digitado não confere com o do link.";
    case "auth/network-request-failed":
      return "Sem conexão. Verifique sua internet e tente de novo.";
    default:
      return "Não foi possível concluir o acesso: " + (err?.message || "erro desconhecido");
  }
}

export function AuthProvider({ children }) {
  const [firebaseUser, setFirebaseUser] = useState(null);
  const [profile, setProfile] = useState(null); // { role, treinador?, aluno? }
  const [loading, setLoading] = useState(true);
  const [demoRole, setDemoRole] = useState(null); // "treinador" | "aluno" | null
  const [authError, setAuthError] = useState("");
  // Evita buscar /api/me duas vezes para o mesmo login (listener + conclusão do link).
  const emAndamento = useRef({ uid: null, promise: null });

  // Busca o perfil. Se falhar (e-mail não cadastrado, servidor fora do ar...),
  // guarda a mensagem em `authError` e encerra a sessão — antes a pessoa
  // voltava à tela de login sem nenhuma explicação.
  const loadProfile = useCallback((u) => {
    if (emAndamento.current.uid === u.uid && emAndamento.current.promise) return emAndamento.current.promise;
    const promise = (async () => {
      try {
        const me = await apiGet("/api/me");
        setProfile(me);
        setAuthError("");
        return { me };
      } catch (err) {
        const msg = err.status === 403 ? err.message : MSG_GENERICA;
        setProfile(null);
        setAuthError(msg);
        try {
          await signOut(auth);
        } catch {
          /* sessão já encerrada */
        }
        return { error: msg };
      }
    })();
    emAndamento.current = { uid: u.uid, promise };
    return promise;
  }, []);

  useEffect(() => {
    if (!FIREBASE_CONFIGURED) {
      setLoading(false);
      return;
    }
    const unsub = onAuthStateChanged(auth, async (u) => {
      if (!u) {
        emAndamento.current = { uid: null, promise: null };
        setFirebaseUser(null);
        setProfile(null);
        setLoading(false);
        return;
      }
      setLoading(true);
      setFirebaseUser(u);
      await loadProfile(u);
      setLoading(false);
    });
    return unsub;
  }, [loadProfile]);

  const sendMagicLink = useCallback(async (email) => {
    if (!FIREBASE_CONFIGURED) throw new Error("Firebase ainda não configurado.");
    setAuthError("");
    await sendSignInLinkToEmail(auth, email, { url: `${window.location.origin}/confirmando`, handleCodeInApp: true });
    window.localStorage.setItem("loginEmail", email);
  }, []);

  // Conclui o login pelo link do e-mail. Retorna:
  //   { ok: false }                 — a URL não é um link de acesso
  //   { ok: false, needsEmail }     — link aberto em outro aparelho: pedir o e-mail na tela
  //   { ok: true, me }              — entrou; `me` traz o papel
  //   { ok: true, error }           — entrou no Firebase mas não tem cadastro (mensagem pronta)
  //   { ok: false, error }          — link inválido/expirado (mensagem pronta)
  const completeSignIn = useCallback(
    async (emailInformado) => {
      if (!FIREBASE_CONFIGURED || !isSignInWithEmailLink(auth, window.location.href)) return { ok: false };
      const email = (emailInformado || window.localStorage.getItem("loginEmail") || "").trim();
      if (!email) return { ok: false, needsEmail: true };
      let cred;
      try {
        cred = await signInWithEmailLink(auth, email, window.location.href);
      } catch (err) {
        return { ok: false, error: mensagemErroLink(err), emailErrado: err?.code === "auth/invalid-email" };
      }
      window.localStorage.removeItem("loginEmail");
      const resultado = await loadProfile(cred.user);
      return { ok: true, ...resultado };
    },
    [loadProfile]
  );

  const enterDemo = useCallback((role) => setDemoRole(role), []);

  const logout = useCallback(async () => {
    setDemoRole(null);
    if (FIREBASE_CONFIGURED) await signOut(auth);
  }, []);

  const role = demoRole || profile?.role || null;

  return (
    <AuthContext.Provider
      value={{
        loading,
        firebaseUser,
        profile,
        role,
        authError,
        isDemo: !!demoRole,
        sendMagicLink,
        completeSignIn,
        enterDemo,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth deve ser usado dentro de <AuthProvider>");
  return ctx;
}
