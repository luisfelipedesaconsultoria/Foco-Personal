import React, { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { PrimaryButton, Logo, Spinner, inputCls } from "../components/ui";

const DESTINO = { admin: "/admin", treinador: "/treinador", aluno: "/aluno" };
const MIN = 8;

// Primeiro acesso: quem entrou pelo link do convite cria a própria senha.
// Daí em diante o login é com e-mail e senha.
export default function DefinirSenha() {
  const { loading, role, firebaseUser, profile, precisaDefinirSenha, definirSenha, logout } = useAuth();
  const navigate = useNavigate();
  const [senha, setSenha] = useState("");
  const [confirma, setConfirma] = useState("");
  const [ver, setVer] = useState(false);
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spinner size={24} color="rgb(var(--c-marca))" />
      </div>
    );
  }
  // Sem sessão, ou sessão que já tem senha: não há nada a definir aqui.
  if (!firebaseUser || !role) return <Navigate to="/" replace />;
  if (!precisaDefinirSenha && !salvando) return <Navigate to={DESTINO[role] || "/"} replace />;

  const handleSalvar = async (e) => {
    e.preventDefault();
    setErro("");
    if (senha.length < MIN) {
      setErro(`A senha precisa ter pelo menos ${MIN} caracteres.`);
      return;
    }
    if (senha !== confirma) {
      setErro("As duas senhas não são iguais.");
      return;
    }
    setSalvando(true);
    try {
      await definirSenha(senha);
      // Aluno vai direto ao treino (instalar e avisos viram um convite no Início, depois). Treinador e admin
      // ainda passam pelas boas-vindas.
      navigate(role === "aluno" ? "/aluno" : "/boas-vindas", { replace: true });
    } catch (err) {
      setErro(err.message);
      setSalvando(false);
    }
  };

  const handleSair = async () => {
    await logout();
    navigate("/", { replace: true });
  };

  return (
    <div className="min-h-screen flex items-center px-7 page-enter">
      <form onSubmit={handleSalvar} className="w-full max-w-[420px] mx-auto" noValidate>
        <Logo size={30} />
        <div className="font-display text-[1.625rem] font-bold mt-5">Crie sua senha</div>
        <div className="text-[0.78125rem] text-muted mt-2 leading-relaxed">
          {profile?.senhaProvisoria
            ? "Você entrou com a senha provisória que o seu personal mandou. Crie agora a sua própria senha: nas próximas vezes você entra só com o e-mail e ela."
            : "Você entrou pelo link de acesso. Defina uma senha para entrar nas próximas vezes só com e-mail e senha."}
        </div>

        <div className="text-[0.75rem] text-muted mt-5">
          Conta: <span className="text-ink font-bold">{firebaseUser.email}</span>
        </div>

        <label htmlFor="nova-senha" className="block text-[0.75rem] font-extrabold tracking-wider uppercase text-muted mt-5 mb-1.5">
          Nova senha
        </label>
        <div className="relative">
          <input
            id="nova-senha"
            className={`${inputCls} pr-16`}
            type={ver ? "text" : "password"}
            autoComplete="new-password"
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            placeholder={`Pelo menos ${MIN} caracteres`}
          />
          <button type="button" onClick={() => setVer((v) => !v)} aria-label={ver ? "Esconder senha" : "Mostrar senha"} className="absolute right-3 top-1/2 -translate-y-1/2 text-[0.75rem] font-bold text-muted">
            {ver ? "Esconder" : "Mostrar"}
          </button>
        </div>

        <label htmlFor="confirma-senha" className="block text-[0.75rem] font-extrabold tracking-wider uppercase text-muted mt-4 mb-1.5">
          Repita a senha
        </label>
        <input
          id="confirma-senha"
          className={inputCls}
          type={ver ? "text" : "password"}
          autoComplete="new-password"
          value={confirma}
          onChange={(e) => setConfirma(e.target.value)}
          placeholder="Digite de novo"
        />

        <PrimaryButton type="submit" disabled={salvando}>
          {salvando ? <Spinner size={16} color="rgb(var(--c-on-marca))" /> : "Salvar e entrar"}
        </PrimaryButton>

        {erro && (
          <div role="alert" className="text-[0.75rem] text-coral mt-3 leading-relaxed">
            {erro}
          </div>
        )}

        <button type="button" onClick={handleSair} className="mt-6 text-[0.75rem] text-muted underline">
          Sair
        </button>
      </form>
    </div>
  );
}
