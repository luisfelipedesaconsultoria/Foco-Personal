import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from "react";
import {
  onAuthStateChanged,
  isSignInWithEmailLink,
  signInWithEmailLink,
  sendSignInLinkToEmail,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  updatePassword,
  reload,
  signOut,
} from "firebase/auth";
import { auth, FIREBASE_CONFIGURED } from "../lib/firebase";
import { apiGet, apiPost } from "../lib/api";
import { invalidar as esquecerLeituras } from "../lib/cacheDados";
import { aplicarMarca } from "../lib/tema";
import { origemDoApp } from "../lib/endereco";
import { lerDemoSalvo, guardarDemo } from "../lib/modoDemo";
import { definirContextoDeErro } from "../lib/erros";
import { lerPerfilDo, guardarPerfilNo, esquecerPerfilDo } from "../lib/perfilGuardado";

const AuthContext = createContext(null);

const MSG_GENERICA = "Não foi possível entrar agora. Tente de novo em instantes.";

// Último perfil carregado, guardado no aparelho (só o mínimo, por 7 dias: ver lib/perfilGuardado.js). Ao abrir o app com a
// sessão salva, a pessoa cai direto na área dela (sem esperar a API acordar nem passar pela tela de login) e o perfil novo
// chega por trás.
const lerPerfilGuardado = (uid) => lerPerfilDo(window.localStorage, uid);
const guardarPerfil = (uid, perfil) => guardarPerfilNo(window.localStorage, uid, perfil);
const esquecerPerfil = () => esquecerPerfilDo(window.localStorage);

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

// Traduz os erros do login com e-mail e senha. A mensagem de credencial errada
// é a mesma para "e-mail não existe" e "senha errada" (não revela quem tem conta).
function mensagemErroSenha(err) {
  switch (err?.code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
    case "auth/invalid-login-credentials":
      return "E-mail ou senha incorretos. Se você ainda não criou sua senha, toque em \"Esqueci minha senha\" ou receba um link de primeiro acesso.";
    case "auth/invalid-email":
      return "Digite um e-mail válido.";
    case "auth/user-disabled":
      return "Esta conta foi desativada. Fale com seu treinador.";
    case "auth/too-many-requests":
      return "Muitas tentativas. Espere alguns minutos ou use \"Esqueci minha senha\".";
    case "auth/network-request-failed":
      return "Sem conexão. Verifique sua internet e tente de novo.";
    default:
      return MSG_GENERICA;
  }
}

export function AuthProvider({ children }) {
  const [firebaseUser, setFirebaseUser] = useState(null);
  // Quem entrou pelo link do convite ainda não tem senha: precisa criar uma.
  // Quem o servidor diz que não tem senha (profile.temSenha === false) é levado
  // a criar uma; `senhaCriada` evita voltar à tela logo depois de salvar.
  const [senhaCriada, setSenhaCriada] = useState(false);
  const [profile, setProfile] = useState(null); // { role, treinador?, aluno? }
  const [loading, setLoading] = useState(true);
  const [demoRole, setDemoRole] = useState(lerDemoSalvo); // "treinador" | "aluno" | "admin" | null (a aba lembra, ver lib/modoDemo.js)
  const [authError, setAuthError] = useState("");
  // Evita buscar /api/me duas vezes para o mesmo login (listener + conclusão do link).
  const emAndamento = useRef({ uid: null, promise: null });

  // Busca o perfil. Se falhar (e-mail não cadastrado, servidor fora do ar...),
  // guarda a mensagem em `authError` e encerra a sessão — antes a pessoa
  // voltava à tela de login sem nenhuma explicação.
  // Quem acabou de entrar com e-mail e senha avisa o servidor (?senha=1): é a prova de que a
  // conta já tem senha, e o app não manda criar outra. O aviso vai na mesma consulta do perfil,
  // seja ela disparada pelo login ou pelo listener da sessão (a primeira que sair leva a marca).
  const loginPorSenha = useRef(false);

  const loadProfile = useCallback((u) => {
    if (emAndamento.current.uid === u.uid && emAndamento.current.promise) return emAndamento.current.promise;
    const caminho = loginPorSenha.current ? "/api/me?senha=1" : "/api/me";
    loginPorSenha.current = false;
    const promise = (async () => {
      let ultimoErro;
      let renovou = false;
      // Falha passageira (rede, servidor acordando, limite) não pode derrubar a sessão:
      // tenta de novo algumas vezes antes de desistir.
      for (let tentativa = 0; tentativa < 3; tentativa++) {
        try {
          const me = await apiGet(caminho);
          // Papel e vínculo acabaram de ir para o token: pede um token novo uma vez
          // para a sala de cardio ao vivo já reconhecer a pessoa.
          if (me.claimsAtualizadas) await u.getIdToken(true).catch(() => {});
          setProfile(me);
          guardarPerfil(u.uid, me);
          setAuthError("");
          return { me };
        } catch (err) {
          ultimoErro = err;
          // 401: o token pode só ter vencido (ou sido trocado ao mudar a senha). Pede um novo uma vez;
          // se nem isso funcionar, a sessão é inválida de verdade e a pessoa entra de novo.
          if (err.status === 401 && !renovou) {
            renovou = true;
            try {
              await u.getIdToken(true);
              tentativa -= 1;
              continue;
            } catch {
              /* sem renovação possível */
            }
          }
          const passageira = !err.status || err.status >= 500 || err.status === 429;
          if (!passageira) break;
          await new Promise((r) => setTimeout(r, 800 * (tentativa + 1)));
        }
      }
      // Sem cadastro (403) ou sessão inválida (401): encerra. Qualquer outra falha mantém a
      // pessoa conectada e oferece "Tentar de novo" na tela de entrada.
      const encerrar = ultimoErro.status === 401 || ultimoErro.status === 403;
      // Falha passageira com perfil já guardado: segue na tela em que a pessoa está, sem derrubar nada.
      if (!encerrar && lerPerfilGuardado(u.uid)) {
        emAndamento.current = { uid: null, promise: null };
        return { error: "Sem conexão com o servidor agora.", mantida: true };
      }
      if (encerrar) esquecerPerfil();
      const msg =
        ultimoErro.status === 403
          ? ultimoErro.message
          : ultimoErro.status === 401
            ? "Sua sessão expirou. Entre de novo."
            : "Não foi possível carregar sua conta agora. Verifique a conexão e tente de novo.";
      setProfile(null);
      setAuthError(msg);
      emAndamento.current = { uid: null, promise: null }; // deixa tentar de novo
      if (encerrar) {
        try {
          await signOut(auth);
        } catch {
          /* sessão já encerrada */
        }
      }
      return { error: msg, mantida: !encerrar };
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
        esquecerPerfil();
        setFirebaseUser(null);
        setProfile(null);
        setSenhaCriada(false);
        setLoading(false);
        return;
      }
      setFirebaseUser(u);
      const guardado = lerPerfilGuardado(u.uid);
      if (guardado) {
        // Abre já com o último perfil; a versão nova entra por cima assim que a API responder.
        setProfile(guardado);
        setLoading(false);
        loadProfile(u);
        return;
      }
      setLoading(true);
      await loadProfile(u);
      setLoading(false);
    });
    return unsub;
  }, [loadProfile]);

  const sendMagicLink = useCallback(async (email) => {
    if (!FIREBASE_CONFIGURED) throw new Error("Firebase ainda não configurado.");
    setAuthError("");
    await sendSignInLinkToEmail(auth, email, { url: `${origemDoApp()}/confirmando`, handleCodeInApp: true });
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

  // Login com e-mail e senha. Retorna { ok: true, me } ou { ok: false, error }.
  const signInWithPassword = useCallback(
    async (email, senha) => {
      if (!FIREBASE_CONFIGURED) return { ok: false, error: "Firebase ainda não configurado." };
      setAuthError("");
      let cred;
      loginPorSenha.current = true;
      try {
        cred = await signInWithEmailAndPassword(auth, email.trim(), senha);
      } catch (err) {
        loginPorSenha.current = false;
        return { ok: false, error: mensagemErroSenha(err) };
      }
      const resultado = await loadProfile(cred.user);
      return resultado.me ? { ok: true, me: resultado.me } : { ok: false, error: resultado.error };
    },
    [loadProfile]
  );

  // E-mail para redefinir a senha. Sempre devolve a mesma resposta de sucesso
  // (não revela se o e-mail tem conta); só erros de formato e de rede aparecem.
  const resetPassword = useCallback(async (email) => {
    if (!FIREBASE_CONFIGURED) throw new Error("Firebase ainda não configurado.");
    try {
      await sendPasswordResetEmail(auth, email.trim(), { url: `${origemDoApp()}/` });
    } catch (err) {
      if (err?.code === "auth/invalid-email") throw new Error("Digite um e-mail válido.");
      if (err?.code === "auth/network-request-failed") throw new Error("Sem conexão. Verifique sua internet e tente de novo.");
      if (err?.code === "auth/too-many-requests") throw new Error("Muitas tentativas. Espere alguns minutos.");
      // Qualquer outro caso (ex.: e-mail sem conta) responde como sucesso.
    }
  }, []);

  // Cria (ou troca) a senha de quem está logado. Exige login recente: logo
  // após o link do convite isso é verdade.
  const definirSenha = useCallback(async (senha) => {
    if (!auth?.currentUser) throw new Error("Sessão expirada. Entre de novo pelo link.");
    try {
      await updatePassword(auth.currentUser, senha);
    } catch (err) {
      if (err?.code === "auth/weak-password") throw new Error("Senha muito fraca. Use pelo menos 8 caracteres.");
      if (err?.code === "auth/requires-recent-login") throw new Error("Por segurança, entre de novo pelo link de acesso e defina a senha logo em seguida.");
      if (err?.code === "auth/network-request-failed") throw new Error("Sem conexão. Verifique sua internet e tente de novo.");
      throw new Error("Não foi possível salvar a senha. Tente de novo.");
    }
    // Trocar a senha invalida as credenciais antigas (o servidor passa a recusar o token de antes).
    // O jeito certo de seguir conectado é entrar de novo com a senha que acabou de ser criada: sai
    // uma sessão nova e válida, sem a pessoa precisar fazer nada.
    const email = auth.currentUser.email;
    loginPorSenha.current = true;
    try {
      await signInWithEmailAndPassword(auth, email, senha);
    } catch {
      loginPorSenha.current = false;
      await auth.currentUser?.getIdToken(true).catch(() => {});
    }
    await reload(auth.currentUser).catch(() => {});
    // Registra no servidor que a conta agora tem senha (vale em qualquer aparelho e depois de recarregar).
    try {
      setProfile(await apiGet("/api/me?senha=1"));
    } catch {
      /* o estado local abaixo já libera a pessoa; o servidor registra no próximo login por senha */
    }
    setSenhaCriada(true);
  }, []);

  // Recarrega o perfil (ex.: depois de aceitar o termo).
  const refreshProfile = useCallback(async () => {
    try {
      const me = await apiGet("/api/me");
      // Papel e vínculo acabaram de mudar no token (ex.: o personal aprovou o cadastro): pede um token novo uma vez.
      if (me.claimsAtualizadas) await auth?.currentUser?.getIdToken(true).catch(() => {});
      setProfile(me);
      return me;
    } catch {
      return null;
    }
  }, []);

  // Tenta carregar o perfil de novo sem pedir login (botão "Tentar de novo" quando a falha foi passageira).
  const recarregarPerfil = useCallback(async () => {
    const u = auth?.currentUser;
    if (!u) return { error: "Entre de novo." };
    emAndamento.current = { uid: null, promise: null };
    setLoading(true);
    const r = await loadProfile(u);
    setLoading(false);
    return r;
  }, [loadProfile]);

  const enterDemo = useCallback((role) => {
    guardarDemo(role);
    setDemoRole(role);
  }, []);

  const logout = useCallback(async () => {
    setDemoRole(null);
    guardarDemo(null);
    esquecerPerfil();
    esquecerLeituras(); // as listas guardadas na memória eram do usuário que está saindo
    if (FIREBASE_CONFIGURED) {
      // Aluno que sai deixa de receber push neste aparelho (o próximo a usar o
      // celular não recebe os avisos dele). Se falhar, sai mesmo assim.
      if (profile?.role === "aluno" || profile?.role === "treinador") await apiPost("/api/save-push-token?acao=remover", {}).catch(() => {});
      await signOut(auth);
    }
  }, [profile]);

  // A cor da marca do treinador vale para ele e para os alunos dele.
  const marcaCor = profile?.treinador?.marcaCor || profile?.aluno?.marcaCor || null;
  useEffect(() => {
    aplicarMarca(marcaCor || undefined);
  }, [marcaCor]);
  // Guarda só o nome da marca (nada pessoal) para a tela de entrada falar do personal conhecido neste aparelho.
  const marcaNome = profile?.treinador?.marca || profile?.aluno?.marca || null;
  useEffect(() => {
    if (!marcaNome || demoRole) return;
    try { window.localStorage.setItem("marcaDoAparelho", marcaNome); } catch { /* sem armazenamento: a entrada fica sem a marca */ }
  }, [marcaNome, demoRole]);

  const role = demoRole || profile?.role || null;
  definirContextoDeErro({ papel: role }); // a captura de erros leva o papel (nunca o nome nem o e-mail)

  return (
    <AuthContext.Provider
      value={{
        loading,
        firebaseUser,
        profile,
        role,
        authError,
        isDemo: !!demoRole,
        precisaDefinirSenha: !!firebaseUser && profile?.temSenha === false && !senhaCriada && !demoRole,
        sendMagicLink,
        completeSignIn,
        signInWithPassword,
        refreshProfile,
        recarregarPerfil,
        resetPassword,
        definirSenha,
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
