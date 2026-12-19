import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { isSignInWithEmailLink } from "firebase/auth";
import { PrimaryButton, OutlineButton, Logo, Spinner, inputCls } from "../components/ui";
import { Contornos } from "../components/Campo";
import { auth, FIREBASE_CONFIGURED } from "../lib/firebase";
import { caminhoInterno } from "../lib/avisos";
import { apiPost } from "../lib/api";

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
  const [procurando, setProcurando] = useState(false);
  const [preAchado, setPreAchado] = useState(null); // { email, personal, pedeTelefone }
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
      // Só o e-mail: pode ser o primeiro acesso de quem o personal já cadastrou. Confere antes de pedir a senha.
      if (emailDigitado && !senhaDigitada && (await procurarPreCadastro(emailDigitado, { silencioso: true }))) return;
      setErro(emailDigitado ? "Digite sua senha." : "Digite seu e-mail e sua senha.");
      return;
    }
    setPreAchado(null);
    setEntrando(true);
    const r = await signInWithPassword(emailDigitado, senhaDigitada);
    if (!r.ok) {
      // Não entrou: pode ser alguém que o personal já cadastrou e ainda não criou a senha. Se for, oferece concluir.
      const achou = await procurarPreCadastro(emailDigitado, { silencioso: true });
      if (!achou) setErro(r.error || "Não foi possível entrar.");
    }
    setEntrando(false);
    // Quando entra, o efeito acima leva a pessoa para a tela do papel dela.
  };

  // O aluno entrou direto pelo site: lê o e-mail e vê se o personal já fez o pré-cadastro dele.
  // Achou: mostra o personal e leva para concluir (só falta o WhatsApp, a senha e o aceite).
  const procurarPreCadastro = async (emailDigitado, { silencioso = false } = {}) => {
    const e = String(emailDigitado || "").trim();
    if (!e || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) {
      if (!silencioso) setErro("Digite seu e-mail acima e toque de novo em \"Primeiro acesso\".");
      return false;
    }
    if (!silencioso) setProcurando(true);
    try {
      const r = await apiPost("/api/cadastro-aluno?acao=pre", { email: e.toLowerCase() });
      setPreAchado({ email: e.toLowerCase(), personal: r.personal, pedeTelefone: !!r.pedeTelefone });
      setErro("");
      setAviso("");
      return true;
    } catch (err) {
      setPreAchado(null);
      if (!silencioso) setErro(err.status === 404 ? err.message : err.message || "Não foi possível conferir agora. Tente de novo.");
      return false;
    } finally {
      if (!silencioso) setProcurando(false);
    }
  };

  const concluirCadastro = () => navigate("/cadastro-aluno", { state: { preEmail: preAchado.email, personal: preAchado.personal, pedeTelefone: preAchado.pedeTelefone } });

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
        <div className="logo-entra"><div className="respira"><Logo size={72} texto={false} /></div></div>
        <Spinner size={22} color="rgb(var(--c-marca))" />
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden min-h-screen flex items-center px-7 page-enter">
      <Contornos seed={5} w={420} h={520} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity: 0.16, stroke: "rgb(var(--c-marca))", pointerEvents: "none" }} />
      <div className="relative w-full max-w-[420px] mx-auto py-10 escalonar">
        <div className="logo-entra"><Logo size={56} /></div>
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
            onChange={(e) => {
              setEmail(e.target.value);
              setPreAchado(null);
            }}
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
              className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[56px] min-h-[44px] px-2 text-[0.75rem] font-bold text-muted"
            >
              {verSenha ? "Esconder" : "Mostrar"}
            </button>
          </div>

          <button type="button" onClick={handleEsqueci} disabled={enviandoEmail} className="mt-1 min-h-[44px] pr-3 text-[0.75rem] font-bold text-greenText disabled:opacity-50">
            Esqueci minha senha
          </button>

          <PrimaryButton type="submit" disabled={entrando}>
            {entrando ? <Spinner size={16} color="rgb(var(--c-on-marca))" /> : "Entrar"}
          </PrimaryButton>
          <button type="button" onClick={() => procurarPreCadastro(document.getElementById("login-email")?.value ?? email)} disabled={procurando || entrando} data-testid="primeiro-acesso" className="w-full mt-3 min-h-[44px] text-[0.8125rem] font-bold text-greenText underline disabled:opacity-50">
            {procurando ? "Procurando seu cadastro…" : "Primeiro acesso? Meu personal já me cadastrou"}
          </button>
        </form>

        {preAchado && (
          <div className="mt-4 rounded-[14px] border-2 border-green bg-greenDim p-4" data-testid="pre-cadastro-achado" role="status">
            <div className="font-bold text-[0.9375rem]">Encontramos seu cadastro</div>
            <div className="text-[0.8125rem] text-muted mt-1 leading-relaxed">
              {preAchado.personal?.marca || preAchado.personal?.nome} já cadastrou você. Falta só criar a sua senha para entrar.
            </div>
            <button type="button" onClick={concluirCadastro} data-testid="concluir-meu-cadastro" className="btn-3d w-full mt-3 min-h-[50px] bg-green text-onGreen font-extrabold text-[0.875rem] rounded-[14px]">
              Concluir meu cadastro
            </button>
          </div>
        )}
        {!preAchado && (erro || authError) && (
          <div role="alert" className="text-[0.75rem] text-coral mt-3 leading-relaxed">
            {erro || authError}
          </div>
        )}
        {/* Sessão mantida, mas o perfil não carregou (falha passageira): basta tentar de novo. */}
        {firebaseUser && !role && authError && !loading && (
          <button type="button" onClick={recarregarPerfil} className="mt-3 min-h-[44px] rounded-[12px] border-2 border-green px-5 text-[0.8125rem] font-bold text-greenText">
            Tentar de novo
          </button>
        )}
        {aviso && (
          <div role="status" className="text-[0.75rem] text-muted mt-3 leading-relaxed">
            {aviso}
          </div>
        )}

        <div className="mt-7 pt-5 border-t border-line" data-testid="novo-por-aqui">
          <div className="text-[0.75rem] font-extrabold tracking-wider uppercase text-muted mb-2.5">Novo por aqui?</div>
          <div className="grid grid-cols-2 gap-2.5">
            <a href="/cadastro-aluno" data-testid="criar-conta-aluno" className="toque min-h-[68px] rounded-[14px] bg-surface2 px-3.5 py-3 flex flex-col justify-center gap-0.5">
              <span className="font-bold text-[0.9375rem]">Sou aluno</span>
              <span className="text-[0.75rem] text-muted leading-snug">Criar conta com o código do meu personal</span>
            </a>
            <a href="/comecar" className="toque min-h-[68px] rounded-[14px] bg-greenDim px-3.5 py-3 flex flex-col justify-center gap-0.5">
              <span className="font-bold text-[0.9375rem] text-greenText">Sou personal</span>
              <span className="text-[0.75rem] text-muted leading-snug">Teste grátis por 7 dias, sem cartão</span>
            </a>
          </div>
          <p className="text-[0.75rem] text-muted leading-relaxed mt-4">
            Seu personal já te cadastrou? Digite seu e-mail acima e toque em "Primeiro acesso". Recebeu um convite? Abra o link do e-mail; se perdeu, {" "}
            <button type="button" onClick={handleLink} disabled={enviandoEmail} className="inline-flex items-center min-h-[44px] -my-3 font-bold text-greenText underline disabled:opacity-50">
              receba um novo link
            </button>
            .
          </p>
          <a href="/privacidade" className="flex items-center min-h-[44px] mt-1 font-bold text-[0.75rem] text-muted underline">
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
