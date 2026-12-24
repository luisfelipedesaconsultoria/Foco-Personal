import React, { useCallback, useEffect, useRef, useState } from "react";
import { idadeDe } from "../lib/idade";
import { hojeLocal } from "../lib/format";
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { apiGet, apiPost } from "../lib/api";
import { Logo, PrimaryButton, Spinner, inputCls, Avatar } from "../components/ui";
import SeletorFormato from "../components/SeletorFormato";

const DESTINO = { admin: "/admin", treinador: "/treinador", aluno: "/aluno" };
const limpar = (c) => String(c || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
const mascaraTel = (v) => {
  const d = String(v || "").replace(/\D/g, "").slice(0, 11);
  if (d.length <= 2) return d;
  if (d.length <= 7) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, d.length - 4)}-${d.slice(-4)}`;
};

// Cadastro do aluno pela tela de login: o código que o personal mandou (ou o link/QR com o código) leva ao formulário.
// Endereço para o personal divulgar: /cadastro-aluno (ou /cadastro-aluno?codigo=XXXXXXX).
export default function CadastroAluno() {
  const { signInWithPassword, loading, role } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  // Vindo da tela de entrada: o sistema achou o pré-cadastro deste e-mail, então não pede código (o e-mail não vai na URL).
  const pre = useLocation().state;
  const preEmail = pre && pre.preEmail ? String(pre.preEmail) : "";
  const [codigo, setCodigo] = useState(limpar(params.get("codigo")));
  const [conferindo, setConferindo] = useState(false);
  const [dono, setDono] = useState(preEmail ? { personal: pre.personal || {}, individual: false, previa: null, porEmail: true } : null); // { personal, individual, previa } quando o código vale
  const [erroCodigo, setErroCodigo] = useState("");
  const [form, setForm] = useState({ nome: "", telefone: "", email: preEmail, senha: "", site: "", dataNascimento: "", genero: "", formato: "" });
  const [verSenha, setVerSenha] = useState(false);
  const [aceito, setAceito] = useState(false);
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);
  const emCadastro = useRef(false); // segura o redirecionamento automático enquanto a conta é criada

  const conferir = useCallback(async (texto) => {
    const c = limpar(texto);
    setErroCodigo("");
    if (c.length < 7) {
      setErroCodigo("O código tem 7 ou 8 letras e números. Confira com o seu personal.");
      return;
    }
    setConferindo(true);
    try {
      const r = await apiGet(`/api/cadastro-aluno?codigo=${encodeURIComponent(c)}`);
      setDono(r);
      setCodigo(c);
      // Convite individual: o personal já preencheu o que sabe.
      if (r.previa) setForm((f) => ({ ...f, nome: r.previa.nome || f.nome, telefone: r.previa.telefone ? mascaraTel(r.previa.telefone) : f.telefone, email: r.previa.email || f.email }));
    } catch (err) {
      setDono(null);
      setErroCodigo(err.message || "Não foi possível conferir o código agora.");
    } finally {
      setConferindo(false);
    }
  }, []);

  // Veio pelo link ou QR com o código: já confere sozinho.
  useEffect(() => {
    const c = limpar(params.get("codigo"));
    if (c.length >= 7) conferir(c);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!loading && role && !emCadastro.current) return <Navigate to={DESTINO[role] || "/"} replace />;

  const set = (campo) => (e) => setForm((f) => ({ ...f, [campo]: campo === "telefone" ? mascaraTel(e.target.value) : e.target.value }));

  const enviar = async (e) => {
    e.preventDefault();
    // Lê os campos direto do formulário: o preenchimento automático nem sempre avisa o React.
    const campos = e.currentTarget.elements;
    const dados = {
      nome: String(campos.nome?.value ?? form.nome).trim(),
      telefone: String(campos.telefone?.value ?? form.telefone).trim(),
      email: String(campos.username?.value ?? form.email).trim(),
      senha: String(campos.password?.value ?? form.senha),
      dataNascimento: String(campos.dataNascimento?.value ?? form.dataNascimento).trim(),
      genero: String(campos.genero?.value ?? form.genero).trim(),
    };
    if (!dados.genero) delete dados.genero;
    // Quem o personal já cadastrou (conclusão por e-mail) tem o formato na ficha; quem se cadastra pelo código escolhe aqui.
    if (!dono?.porEmail) dados.formato = form.formato;
    setErro("");
    // Pré-cadastro achado pelo e-mail: o nome já está na ficha que o personal fez.
    if (!dono?.porEmail && !dados.nome) return setErro("Digite seu nome.");
    if (dados.telefone.replace(/\D/g, "").length < 10) return setErro("Digite seu WhatsApp com DDD.");
    if (!dados.email) return setErro("Digite seu e-mail.");
    if (dados.senha.length < 8) return setErro("A senha precisa ter pelo menos 8 caracteres.");
    if (dados.dataNascimento) {
      const idade = idadeDe(dados.dataNascimento);
      if (idade === null || idade < 10 || idade > 100) return setErro("Confira a data de nascimento.");
    } else {
      delete dados.dataNascimento;
    }
    if (!dono?.porEmail && !dados.formato) return setErro("Escolha como você quer treinar: presencial, consultoria de musculação ou de corrida.");
    if (!aceito) return setErro("Aceite a política de privacidade para continuar.");
    setEnviando(true);
    emCadastro.current = true;
    try {
      await apiPost("/api/cadastro-aluno", dono?.porEmail ? { ...dados, porEmail: true, aceito: true, site: form.site } : { ...dados, codigo, aceito: true, site: form.site });
    } catch (err) {
      setEnviando(false);
      emCadastro.current = false;
      setErro(err.message || "Não foi possível criar a conta agora.");
      return;
    }
    // Conta criada: entra com a senha que acabou de escolher. Quem espera aprovação cai na tela de espera.
    const r = await signInWithPassword(dados.email, dados.senha);
    setEnviando(false);
    if (!r.ok) {
      emCadastro.current = false;
      setErro(`Sua conta foi criada, mas o login falhou: ${r.error || "tente entrar pela tela inicial."}`);
      return;
    }
    navigate("/aluno", { replace: true });
  };

  const p = dono?.personal;
  return (
    <div className="min-h-screen px-[18px] py-8 page-enter max-w-[480px] mx-auto" data-testid="cadastro-aluno">
      <Logo size={36} />
      <h1 className="font-display text-numero-grande font-bold leading-[1.1] mt-6">{dono?.porEmail ? "Concluir meu cadastro" : "Criar minha conta de aluno"}</h1>
      <p className="text-corpo text-texto-2 mt-3 leading-relaxed">
        {dono?.porEmail ? "Seu personal já cadastrou você. Confirme seu WhatsApp e crie a sua senha para entrar." : "Use o código que o seu personal te mandou. Com ele sua conta fica ligada ao treino dele."}
      </p>

      {!dono ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            conferir(codigo);
          }}
          noValidate
          className="mt-6"
        >
          <label htmlFor="cad-codigo" className="block text-legenda font-extrabold tracking-wider uppercase text-texto-2 mb-1.5">
            Código do personal
          </label>
          <input
            id="cad-codigo"
            name="codigo"
            className={`${inputCls} font-num text-titulo tracking-[0.18em] uppercase text-center`}
            value={codigo}
            onChange={(e) => setCodigo(limpar(e.target.value).slice(0, 8))}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            maxLength={9}
            placeholder="ABC23XY"
            aria-describedby={erroCodigo ? "erro-codigo" : undefined}
          />
          {erroCodigo && (
            <div id="erro-codigo" role="alert" className="text-apoio text-erro mt-3 leading-relaxed">
              {erroCodigo}
            </div>
          )}
          <PrimaryButton type="submit" disabled={conferindo || codigo.length < 7}>
            {conferindo ? <Spinner size={16} color="rgb(var(--cor-on-marca))" /> : "Continuar"}
          </PrimaryButton>
          <div className="text-legenda text-texto-2 text-center mt-3 leading-relaxed">Ainda não tem o código? Peça ao seu personal: ele fica em “Convidar alunos” no app dele.</div>
        </form>
      ) : (
        <form onSubmit={enviar} noValidate className="mt-6">
          <div className="rounded-cartao border-2 border-marca bg-marca-fraca p-4 flex items-center gap-3" data-testid="personal-do-codigo">
            <Avatar initials={String(p.nome || "?").slice(0, 2).toUpperCase()} src={p.fotoUrl} size={44} />
            <div className="min-w-0 flex-1">
              <div className="text-legenda font-extrabold uppercase tracking-wide text-texto-2">Você vai treinar com</div>
              <div className="font-display font-bold text-secao break-words">{p.marca || p.nome}</div>
              {p.marca && <div className="text-apoio text-texto-2 break-words">{p.nome}</div>}
            </div>
            <button type="button" onClick={() => (dono.porEmail ? navigate("/", { replace: true }) : (setDono(null), setErro("")))} className="text-legenda font-bold text-marca-texto underline min-h-[44px] px-1 flex-shrink-0">
              {dono.porEmail ? "Voltar" : "Trocar"}
            </button>
          </div>

          {!dono.porEmail && (
            <>
              <label htmlFor="cad-nome" className="block text-legenda font-extrabold tracking-wider uppercase text-texto-2 mt-5 mb-1.5">
                Seu nome
              </label>
              <input id="cad-nome" name="nome" className={inputCls} value={form.nome} onChange={set("nome")} autoComplete="name" maxLength={80} placeholder="Nome e sobrenome" />
            </>
          )}

          <label htmlFor="cad-tel" className={`block text-legenda font-extrabold tracking-wider uppercase text-texto-2 mb-1.5 ${dono.porEmail ? "mt-5" : "mt-4"}`}>
            WhatsApp
          </label>
          <input id="cad-tel" name="telefone" type="tel" className={inputCls} value={form.telefone} onChange={set("telefone")} autoComplete="tel" inputMode="tel" placeholder="(11) 91234-5678" />

          {!dono.porEmail && (
            <>
              <div id="cad-formato-rotulo" className="block text-legenda font-extrabold tracking-wider uppercase text-texto-2 mt-4 mb-1.5">
                Como você quer treinar
              </div>
              <SeletorFormato valor={form.formato} onChange={(v) => setForm((f) => ({ ...f, formato: v }))} rotulo="Como você quer treinar" />
              <div className="text-selo text-texto-2 mt-1.5 leading-relaxed">Seu personal confirma ou ajusta quando aprovar o seu cadastro.</div>
            </>
          )}

          <label htmlFor="cad-nasc" className="block text-legenda font-extrabold tracking-wider uppercase text-texto-2 mt-4 mb-1.5">
            Data de nascimento
          </label>
          <input id="cad-nasc" name="dataNascimento" type="date" className={inputCls} value={form.dataNascimento} onChange={set("dataNascimento")} autoComplete="bday" min="1920-01-01" max={hojeLocal()} />
          <div className="text-selo text-texto-2 mt-1.5 leading-relaxed">Opcional. Ajuda o seu personal a calcular suas zonas de batimento e a cuidar do seu treino.</div>

          <label htmlFor="cad-genero" className="block text-legenda font-extrabold tracking-wider uppercase text-texto-2 mt-4 mb-1.5">
            Sexo
          </label>
          <select id="cad-genero" name="genero" className={inputCls} value={form.genero} onChange={set("genero")}>
            <option value="">Prefiro não informar</option>
            <option value="feminino">Feminino</option>
            <option value="masculino">Masculino</option>
          </select>
          <div className="text-selo text-texto-2 mt-1.5 leading-relaxed">Opcional. Entra só no cálculo das calorias gastas no cardio.</div>

          <label htmlFor="cad-email" className="block text-legenda font-extrabold tracking-wider uppercase text-texto-2 mt-4 mb-1.5">
            E-mail
          </label>
          <input id="cad-email" name="username" type="email" className={`${inputCls} ${dono.porEmail ? "opacity-70" : ""}`} value={form.email} onChange={set("email")} readOnly={!!dono.porEmail} autoComplete="username" inputMode="email" autoCapitalize="none" placeholder="voce@exemplo.com" />

          <label htmlFor="cad-senha" className="block text-legenda font-extrabold tracking-wider uppercase text-texto-2 mt-4 mb-1.5">
            Crie uma senha
          </label>
          <div className="relative">
            <input id="cad-senha" name="password" type={verSenha ? "text" : "password"} className={`${inputCls} pr-20`} value={form.senha} onChange={set("senha")} autoComplete="new-password" placeholder="Pelo menos 8 caracteres" />
            <button type="button" onClick={() => setVerSenha((v) => !v)} aria-label={verSenha ? "Esconder senha" : "Mostrar senha"} className="absolute right-3 top-1/2 -translate-y-1/2 text-legenda font-bold text-marca-texto min-h-[44px] px-2">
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

          <PrimaryButton type="submit" disabled={enviando}>
            {enviando ? <Spinner size={16} color="rgb(var(--cor-on-marca))" /> : dono.porEmail ? "Concluir cadastro" : "Criar minha conta"}
          </PrimaryButton>
          <div className="text-legenda text-texto-2 text-center mt-3 leading-relaxed">
            {dono.porEmail ? "Use o mesmo WhatsApp que o seu personal tem. Você entra na hora, sem esperar aprovação." : dono.individual ? "Este convite é só seu e vale uma vez." : "Seu personal pode precisar aprovar o seu acesso antes de você entrar."}
            {!dono.porEmail && <div className="mt-1">Se ele já te cadastrou, use o mesmo e-mail e WhatsApp que ele tem: sua ficha é concluída aqui.</div>}
          </div>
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
