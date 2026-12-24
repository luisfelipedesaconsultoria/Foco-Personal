import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { isSignInWithEmailLink } from "firebase/auth";
import { PrimaryButton, Logo, Sheet, Spinner, inputCls } from "../components/ui";
import { Contornos } from "../components/Campo";
import { auth, FIREBASE_CONFIGURED } from "../lib/firebase";
import { caminhoInterno } from "../lib/avisos";
import { apiPost } from "../lib/api";
import { MODO_DEMO } from "../lib/modoDemo";
import CartaoDemo from "../components/CartaoDemo";

// A demonstração é pública (lib/modoDemo.js): os botões aparecem para todos, com o aviso de dados fictícios.
const MOSTRAR_DEMO = MODO_DEMO;

const DESTINO = { admin: "/admin", treinador: "/treinador", aluno: "/aluno" };

// Destino pedido antes do login (?ir=): só vale se for caminho interno da área da própria pessoa.
function destinoDepoisDoLogin(papel) {
  const raiz = DESTINO[papel];
  const ir = raiz ? caminhoInterno(new URLSearchParams(window.location.search).get("ir"), [raiz]) : null;
  return ir || raiz || "/";
}

// A animação da marca só roda na abertura a frio do app: voltar para a entrada (sair da conta, trocar de papel) não repete.
const abertura = () => {
  try {
    if (window.sessionStorage.getItem("splashVisto")) return false;
    window.sessionStorage.setItem("splashVisto", "1");
  } catch { /* sem armazenamento: anima */ }
  return true;
};
// Decidido uma vez só ao carregar o módulo: o React em desenvolvimento chama o inicializador do estado duas vezes e a segunda leitura veria "já visto".
const ABERTURA_A_FRIO = abertura();
let marcaJaMostrada = false; // a animação roda na primeira entrada montada; voltar à entrada depois não repete
const marcaDoAparelho = () => {
  try { return window.localStorage.getItem("marcaDoAparelho") || ""; } catch { return ""; }
};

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
  const [primeiraVez, setPrimeiraVez] = useState(false); // folha "Primeira vez aqui?"
  const [frio] = useState(() => ABERTURA_A_FRIO && !marcaJaMostrada);
  useEffect(() => { marcaJaMostrada = true; }, []);
  const [marca] = useState(marcaDoAparelho);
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
      if (!silencioso) setErro("Digite seu e-mail acima e toque de novo em \"Primeira vez aqui?\".");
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

  // Sessão salva sendo restaurada (ou já entrando): marca e movimento, nunca o formulário por alguns segundos.
  if (!MOSTRAR_DEMO_ATIVO && (loading || (firebaseUser && role))) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-5" role="status" aria-label="Abrindo o app">
        <div className={frio ? "logo-entra" : ""}><Logo size={72} texto={false} /></div>
        <Spinner size={22} color="rgb(var(--cor-marca))" />
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden min-h-screen flex items-center px-7 page-enter">
      <Contornos seed={5} w={420} h={520} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity: 0.16, stroke: "rgb(var(--cor-marca))", pointerEvents: "none" }} />
      <div className="relative w-full max-w-[420px] mx-auto py-10 escalonar">
        <div className={frio ? "logo-entra" : ""}><Logo size={56} /></div>
        {marca && <div className="text-legenda font-extrabold tracking-wider uppercase text-texto-2 mt-8" data-testid="marca-conhecida">{marca}</div>}
        <h1 className={`font-display text-display font-bold leading-[1.1] ${marca ? "mt-2" : "mt-8"}`}>Seu treino,<br />com foco.</h1>
        <div className="text-corpo text-texto-2 mt-3 leading-relaxed">Entre com seu e-mail e sua senha para continuar.</div>

        <form onSubmit={handleEntrar} noValidate>
          <label htmlFor="login-email" className="block text-legenda font-extrabold tracking-wider uppercase text-texto-2 mt-8 mb-1.5">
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

          <label htmlFor="login-senha" className="block text-legenda font-extrabold tracking-wider uppercase text-texto-2 mt-4 mb-1.5">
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
              className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[56px] min-h-[44px] px-2 text-legenda font-bold text-texto-2"
            >
              {verSenha ? "Esconder" : "Mostrar"}
            </button>
          </div>

          <button type="button" onClick={handleEsqueci} disabled={enviandoEmail} className="mt-1 min-h-[44px] pr-3 text-legenda font-bold text-marca-texto disabled:opacity-50">
            Esqueci minha senha
          </button>

          <PrimaryButton type="submit" disabled={entrando}>
            {entrando ? <><Spinner size={16} color="rgb(var(--cor-on-marca))" /> Entrando…</> : "Entrar"}
          </PrimaryButton>
        </form>

        {preAchado && (
          <div className="mt-4 rounded-cartao border-2 border-marca bg-marca-fraca p-4" data-testid="pre-cadastro-achado" role="status">
            <div className="font-bold text-corpo">Encontramos seu cadastro</div>
            <div className="text-apoio text-texto-2 mt-1 leading-relaxed">
              {preAchado.personal?.marca || preAchado.personal?.nome} já cadastrou você. Falta só criar a sua senha para entrar.
            </div>
            <button type="button" onClick={concluirCadastro} data-testid="concluir-meu-cadastro" className="btn-3d w-full mt-3 min-h-[50px] bg-marca text-sobre-marca font-extrabold text-corpo rounded-cartao">
              Concluir meu cadastro
            </button>
          </div>
        )}
        {!preAchado && (erro || authError) && (
          <div role="alert" className="text-legenda text-erro mt-3 leading-relaxed">
            {erro || authError}
          </div>
        )}
        {/* Sessão mantida, mas o perfil não carregou (falha passageira): basta tentar de novo. */}
        {firebaseUser && !role && authError && !loading && (
          <button type="button" onClick={recarregarPerfil} className="mt-3 min-h-[44px] rounded-controle border-2 border-marca px-5 text-apoio font-bold text-marca-texto">
            Tentar de novo
          </button>
        )}
        {aviso && (
          <div role="status" className="text-legenda text-texto-2 mt-3 leading-relaxed">
            {aviso}
          </div>
        )}

        <div className="mt-6 pt-5 border-t border-linha" data-testid="novo-por-aqui">
          <button type="button" onClick={() => setPrimeiraVez(true)} data-testid="primeira-vez" className="w-full min-h-[52px] rounded-cartao bg-superficie-2 px-4 text-left toque">
            <span className="block font-bold text-corpo">Primeira vez aqui?</span>
            <span className="block text-legenda text-texto-2 leading-snug">Meu personal já me cadastrou, tenho um código ou recebi um convite</span>
          </button>
          <a href="/comecar" data-testid="sou-personal" className="mt-2.5 flex items-center justify-between gap-3 min-h-[52px] rounded-cartao bg-marca-fraca px-4 toque">
            <span><span className="block font-bold text-corpo text-marca-texto">Sou personal</span><span className="block text-legenda text-texto-2 leading-snug">Teste grátis, sem cartão</span></span>
          </a>
          {MOSTRAR_DEMO && <CartaoDemo />}
          <a href="/privacidade" className="flex items-center min-h-[44px] mt-1 font-bold text-legenda text-texto-2 underline">
            Política de privacidade
          </a>
        </div>


        {primeiraVez && (
          <Sheet title="Primeira vez aqui?" onClose={() => setPrimeiraVez(false)}>
            <div data-testid="folha-primeira-vez">
              <p className="text-apoio text-texto-2 leading-relaxed">Escolha o seu caso. Se o seu e-mail já estiver acima, usamos ele.</p>
              <PrimaryButton type="button" onClick={async () => { setPrimeiraVez(false); await procurarPreCadastro(document.getElementById("login-email")?.value ?? email); }} disabled={procurando || entrando} data-testid="primeiro-acesso">
                Meu personal já me cadastrou
              </PrimaryButton>
              <a href="/cadastro-aluno" data-testid="criar-conta-aluno" className="toque mt-2.5 flex min-h-[52px] items-center rounded-cartao bg-superficie-2 px-4 font-bold text-corpo">Tenho o código do meu personal</a>
              <button type="button" onClick={() => { setPrimeiraVez(false); handleLink(); }} disabled={enviandoEmail} className="toque mt-2.5 w-full min-h-[52px] rounded-cartao bg-superficie-2 px-4 text-left font-bold text-corpo disabled:opacity-50">
                Recebi um convite e perdi o link
              </button>
            </div>
          </Sheet>
        )}
      </div>
    </div>
  );
}
