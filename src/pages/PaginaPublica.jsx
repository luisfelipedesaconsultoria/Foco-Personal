import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { Logo, PrimaryButton, Spinner, inputCls } from "../components/ui";
import { aplicarMarca, MARCA_PADRAO } from "../lib/tema";
import { whatsappUrl } from "../lib/format";
import { rotuloPreco } from "../lib/paginaPublica";
import { lerPaginaPublica, enviarInteresse } from "../hooks/usePaginaPublica";
import { IconCheck, IconSend } from "../icons";
import PaginaVendas from "../components/vendas/PaginaVendas";

// Página pública do personal (/t/nome): sem login. Quem visita vê o que o personal quis mostrar
// e pode pedir contato ("Quero treinar") ou chamar no WhatsApp.
export default function PaginaPublica() {
  const { slug } = useParams();
  const [pagina, setPagina] = useState(null);
  const [estado, setEstado] = useState("carregando"); // carregando | ok | naoExiste | erro

  useEffect(() => {
    let vivo = true;
    lerPaginaPublica(slug)
      .then((p) => {
        if (!vivo) return;
        setPagina(p);
        setEstado("ok");
        if (p.marcaCor) aplicarMarca(p.marcaCor);
        document.title = `${p.titulo || p.nome} · Foco Personal`;
      })
      .catch((e) => vivo && setEstado(e.status === 404 ? "naoExiste" : "erro"));
    return () => {
      vivo = false;
      aplicarMarca(MARCA_PADRAO);
    };
  }, [slug]);

  if (estado === "carregando") return <div className="min-h-screen flex items-center justify-center" aria-busy="true" aria-label="Carregando"><Spinner size={26} color="rgb(var(--c-marca))" /></div>;
  if (estado !== "ok")
    return (
      <div className="min-h-screen px-[18px] py-10 max-w-[520px] mx-auto text-center">
        <div className="flex justify-center"><Logo size={30} /></div>
        <h1 className="font-display text-[1.375rem] font-bold mt-8">{estado === "naoExiste" ? "Página não encontrada" : "Não foi possível abrir agora"}</h1>
        <p className="text-[0.875rem] text-muted mt-2">{estado === "naoExiste" ? "O endereço pode estar errado ou a página não está publicada." : "Confira a conexão e tente de novo em instantes."}</p>
      </div>
    );

  if (pagina.vendas && pagina.servicos.length) return <PaginaVendas pagina={pagina} slug={slug} />;

  const nomeExibido = pagina.marca || pagina.nome;
  const ligacao = pagina.whatsapp ? whatsappUrl(pagina.whatsapp, `Oi${pagina.nome ? `, ${pagina.nome.split(" ")[0]}` : ""}! Vi sua página e quero saber mais sobre o treino.`) : null;

  return (
    <div className="min-h-screen px-[18px] py-8 max-w-[560px] mx-auto page-enter">
      <header className="flex items-center gap-3">
        {pagina.fotoUrl ? (
          <img src={pagina.fotoUrl} alt="" width={56} height={56} className="w-14 h-14 rounded-[12px] object-cover border-2 border-line" />
        ) : (
          <div className="w-14 h-14 rounded-[12px] bg-greenDim text-greenText flex items-center justify-center font-display font-bold text-[1.25rem]" aria-hidden="true">{(nomeExibido || "?").slice(0, 1).toUpperCase()}</div>
        )}
        <div className="min-w-0">
          <div className="font-display font-bold text-[1.0625rem] break-words">{nomeExibido}</div>
          {pagina.cref && <div className="text-[0.75rem] text-muted">CREF {pagina.cref}</div>}
        </div>
      </header>

      <h1 className="font-display text-[1.75rem] font-bold leading-tight mt-6">{pagina.titulo}</h1>
      {pagina.apresentacao && <p className="text-[0.9375rem] text-muted leading-relaxed mt-3 whitespace-pre-line">{pagina.apresentacao}</p>}

      {ligacao && (
        <a href={ligacao} target="_blank" rel="noopener noreferrer" className="block mt-5" data-testid="pagina-whatsapp">
          <PrimaryButton type="button" tabIndex={-1}><IconSend size={16} color="rgb(var(--c-on-marca))" /> Falar no WhatsApp</PrimaryButton>
        </a>
      )}

      {pagina.servicos.length > 0 && (
        <section className="mt-8" aria-label="Serviços">
          <h2 className="font-display font-bold text-[1.0625rem]">Como posso te ajudar</h2>
          <ul className="mt-3 space-y-2.5">
            {pagina.servicos.map((s) => (
              <li key={s.id} className="rounded-[14px] border border-line bg-surface p-4" data-testid="pagina-servico">
                <div className="flex items-start justify-between gap-3">
                  <div className="font-bold text-[0.9375rem]">{s.nome}</div>
                  {s.preco != null && <div className="font-display font-bold text-[0.9375rem] whitespace-nowrap">{rotuloPreco(s.preco)}</div>}
                </div>
                {s.descricao && <div className="text-[0.8125rem] text-muted mt-1 leading-relaxed">{s.descricao}</div>}
              </li>
            ))}
          </ul>
        </section>
      )}

      {pagina.formulario && <FormularioInteresse slug={slug} servicos={pagina.servicos} nome={pagina.nome} />}

      <footer className="mt-10 pt-5 border-t border-line text-[0.75rem] text-muted flex flex-wrap items-center justify-between gap-2">
        <span>Página feita com o Foco Personal</span>
        <Link to="/privacidade" className="underline min-h-[44px] flex items-center">Privacidade</Link>
      </footer>
    </div>
  );
}

function FormularioInteresse({ slug, servicos, nome }) {
  const [f, setF] = useState({ nome: "", telefone: "", email: "", servico: "", mensagem: "", consentimento: false, site: "" });
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const [enviado, setEnviado] = useState(false);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));

  const enviar = async (e) => {
    e.preventDefault();
    setErro("");
    setEnviando(true);
    try {
      await enviarInteresse(slug, { ...f, servico: f.servico || undefined });
      setEnviado(true);
    } catch (err) {
      setErro(err.message);
    } finally {
      setEnviando(false);
    }
  };

  if (enviado)
    return (
      <section className="mt-8 rounded-[14px] border border-green bg-surface p-6 text-center" role="status" data-testid="pagina-enviado">
        <div className="w-12 h-12 rounded-[12px] bg-greenDim text-greenText flex items-center justify-center mx-auto"><IconCheck size={22} /></div>
        <div className="font-display font-bold text-[1.125rem] mt-3">Recebido!</div>
        <p className="text-[0.875rem] text-muted mt-1.5">{nome ? `${nome.split(" ")[0]} vai` : "O personal vai"} entrar em contato pelo WhatsApp que você informou.</p>
      </section>
    );

  return (
    <section className="mt-8" aria-label="Quero treinar">
      <h2 className="font-display font-bold text-[1.0625rem]">Quero treinar</h2>
      <form onSubmit={enviar} className="mt-3 space-y-3" data-testid="pagina-form">
        <label className="block"><span className="text-[0.75rem] font-extrabold tracking-wide uppercase text-muted">Seu nome</span>
          <input className={`${inputCls} mt-1.5`} value={f.nome} onChange={set("nome")} autoComplete="name" required maxLength={80} />
        </label>
        <label className="block"><span className="text-[0.75rem] font-extrabold tracking-wide uppercase text-muted">Seu WhatsApp (com DDD)</span>
          <input className={`${inputCls} mt-1.5`} value={f.telefone} onChange={set("telefone")} inputMode="tel" autoComplete="tel" placeholder="(00) 00000-0000" required />
        </label>
        <label className="block"><span className="text-[0.75rem] font-extrabold tracking-wide uppercase text-muted">E-mail (opcional)</span>
          <input type="email" className={`${inputCls} mt-1.5`} value={f.email} onChange={set("email")} autoComplete="email" />
        </label>
        {servicos.length > 0 && (
          <label className="block"><span className="text-[0.75rem] font-extrabold tracking-wide uppercase text-muted">O que você procura</span>
            <select className={`${inputCls} mt-1.5`} value={f.servico} onChange={set("servico")}>
              <option value="">Ainda não sei</option>
              {servicos.map((s) => <option key={s.id} value={s.id}>{s.nome}</option>)}
            </select>
          </label>
        )}
        <label className="block"><span className="text-[0.75rem] font-extrabold tracking-wide uppercase text-muted">Conte seu objetivo (opcional)</span>
          <textarea className={`${inputCls} mt-1.5 min-h-[88px]`} value={f.mensagem} onChange={set("mensagem")} maxLength={400} />
        </label>
        {/* Campo-isca: pessoa não vê nem preenche; robô costuma preencher. */}
        <div aria-hidden="true" style={{ position: "absolute", left: "-9999px", height: 0, overflow: "hidden" }}>
          <label>Site<input tabIndex={-1} autoComplete="off" value={f.site} onChange={set("site")} /></label>
        </div>
        <label className="flex items-start gap-3 text-[0.8125rem] text-muted leading-relaxed">
          <input type="checkbox" checked={f.consentimento} onChange={set("consentimento")} className="mt-1 w-5 h-5 flex-shrink-0" />
          <span>Concordo que o personal use meu nome e contato só para falar comigo sobre treino. Veja a <Link to="/privacidade" className="underline">política de privacidade</Link>.</span>
        </label>
        {erro && <div className="text-[0.8125rem] text-coral font-bold" role="alert">{erro}</div>}
        <PrimaryButton type="submit" disabled={enviando || !f.consentimento}>{enviando ? "Enviando…" : "Enviar pedido"}</PrimaryButton>
      </form>
    </section>
  );
}
