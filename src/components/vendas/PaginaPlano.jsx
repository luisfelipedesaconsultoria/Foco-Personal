import React, { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { vendasEfetiva, textoSobre } from "../../lib/paginaVendas";
import { rotuloPreco } from "../../lib/paginaPublica";
import { whatsappUrl } from "../../lib/format";
import { lerPaginaPublica, enviarInteresse } from "../../hooks/usePaginaPublica";
import { IconCheck, IconChevronLeft } from "../../icons";

// Subpágina do plano escolhido (/t/nome/plano/ID): resumo da escolha + pré-cadastro em um minuto.
// O personal recebe o aviso "fulano escolheu o plano X" e aprova no app (depois do pagamento).
export default function PaginaPlano() {
  const { slug, id } = useParams();
  const [pagina, setPagina] = useState(null);
  const [estado, setEstado] = useState("carregando");
  const [f, setF] = useState({ nome: "", telefone: "", email: "", mensagem: "", consentimento: false, site: "" });
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const [feito, setFeito] = useState(null);
  const [copiado, setCopiado] = useState(false);

  useEffect(() => {
    let vivo = true;
    lerPaginaPublica(slug)
      .then((p) => vivo && (setPagina(p), setEstado("ok")))
      .catch(() => vivo && setEstado("erro"));
    return () => {
      vivo = false;
    };
  }, [slug]);

  const v = useMemo(() => (pagina ? vendasEfetiva(pagina.vendas, { nome: pagina.nome }) : null), [pagina]);
  const plano = pagina ? pagina.servicos.find((s) => s.id === id) : null;

  if (estado === "carregando") return <div className="min-h-screen flex items-center justify-center" aria-busy="true" aria-label="Carregando">Carregando…</div>;
  if (estado !== "ok" || !plano || !v)
    return (
      <div className="min-h-screen px-5 py-10 max-w-[520px] mx-auto text-center">
        <h1 className="font-display text-[1.375rem] font-bold">Plano não encontrado</h1>
        <p className="text-[0.875rem] text-muted mt-2">Volte para a página e escolha um plano.</p>
        <Link to={`/t/${slug}`} className="underline mt-4 inline-block min-h-[44px]">Voltar</Link>
      </div>
    );

  const c = v.cores;
  const sobre = textoSobre(c.principal);
  const primeiro = String(pagina.nome || "").split(/\s+/)[0] || "O personal";
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));
  const tituloH1 = { textTransform: v.modelo === "energia" ? "uppercase" : "none", fontStretch: v.modelo === "energia" ? "72%" : "100%", fontFamily: v.modelo === "elite" ? 'Georgia, "Times New Roman", serif' : undefined, fontWeight: v.modelo === "elite" ? 500 : 800 };
  const campo = { background: c.cartao, color: c.texto, border: `1px solid ${c.linha}`, borderRadius: v.modelo === "elite" ? 6 : 16, minHeight: 50, padding: "0 14px", width: "100%", fontSize: "1rem" };
  const rotulo = { color: c.suave, fontSize: "0.6875rem", fontWeight: 800, letterSpacing: "0.14em", textTransform: "uppercase", display: "block", marginBottom: 6 };

  const enviar = async (e) => {
    e.preventDefault();
    setErro("");
    setEnviando(true);
    try {
      const r = await enviarInteresse(slug, { ...f, servico: plano.id, preCadastro: true, email: f.email || undefined });
      setFeito(r);
    } catch (err) {
      setErro(err.message);
    } finally {
      setEnviando(false);
    }
  };
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(feito.pix.chave);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      /* o visitante copia à mão */
    }
  };

  return (
    <div style={{ background: c.fundo, color: c.texto, minHeight: "100vh", fontFamily: '"Figtree", system-ui, sans-serif' }} data-testid="pagina-plano" data-modelo={v.modelo}>
      <div className="px-5 py-6 max-w-[520px] mx-auto">
        <Link to={`/t/${slug}#planos`} className="inline-flex items-center gap-1 min-h-[44px] text-[0.8125rem] font-bold" style={{ color: c.suave }}>
          <IconChevronLeft size={16} /> Trocar de plano
        </Link>

        {feito ? (
          <div className="mt-4 text-center" role="status" data-testid="plano-enviado">
            <div className="mx-auto w-16 h-16 rounded-[12px] flex items-center justify-center" style={{ background: c.principal, color: sobre }}><IconCheck size={30} /></div>
            <h1 className="mt-5 text-[1.9rem] leading-tight" style={tituloH1}>Pré-cadastro feito!</h1>
            <p className="mt-3 text-[0.9375rem] leading-relaxed" style={{ color: c.suave }}>
              {primeiro} já foi avisado de que você escolheu o plano <b style={{ color: c.texto }}>{plano.nome}</b>. Assim que o pagamento for confirmado, ele aprova o seu cadastro e você recebe o convite para entrar no aplicativo.
            </p>
            {feito.pix && (
              <div className="mt-6 p-5 text-left" style={{ background: c.cartao, border: `1px solid ${c.linha}`, borderRadius: 18 }} data-testid="plano-pix">
                <div style={rotulo}>Pagamento por Pix{plano.preco != null ? ` · ${rotuloPreco(plano.preco)}` : ""}</div>
                <div className="font-extrabold text-[1.0625rem] break-all select-all">{feito.pix.chave}</div>
                <button type="button" onClick={copiar} className="mt-3 w-full min-h-[48px] font-extrabold text-[0.8125rem] uppercase tracking-wide" style={{ background: c.principal, color: sobre, borderRadius: 999 }}>{copiado ? "Copiado!" : "Copiar chave Pix"}</button>
                <p className="mt-3 text-[0.75rem] leading-relaxed" style={{ color: c.suave }}>Depois de pagar, avise {primeiro} pelo WhatsApp para agilizar a liberação.</p>
              </div>
            )}
            {pagina.whatsapp && (
              <a href={whatsappUrl(pagina.whatsapp, `Oi, ${primeiro}! Acabei de fazer o pré-cadastro no plano ${plano.nome}.`)} target="_blank" rel="noopener noreferrer" className="mt-5 inline-flex items-center justify-center w-full min-h-[52px] font-extrabold text-[0.8125rem] uppercase tracking-wide" style={{ border: `1.5px solid ${c.principal}`, color: c.principal, borderRadius: 999 }}>Avisar no WhatsApp</a>
            )}
            <Link to={`/t/${slug}`} className="mt-5 inline-block underline text-[0.8125rem] min-h-[44px]" style={{ color: c.suave }}>Voltar para a página</Link>
          </div>
        ) : (
          <>
            <div style={{ color: c.principal, letterSpacing: "0.2em", fontSize: "0.6875rem", fontWeight: 800, textTransform: "uppercase" }} className="mt-4">Falta pouco</div>
            <h1 className="mt-2 text-[1.9rem] leading-tight" style={tituloH1}>Você escolheu o plano {plano.nome}</h1>

            <div className="mt-5 p-4 flex items-start justify-between gap-3" style={{ background: c.cartao, border: `2px solid ${c.principal}`, borderRadius: 18 }} data-testid="plano-resumo">
              <div className="min-w-0">
                <div className="font-extrabold">{plano.nome}</div>
                {plano.descricao && <div className="text-[0.8125rem] mt-1 leading-relaxed" style={{ color: c.suave }}>{plano.descricao}</div>}
                {plano.itens.length > 0 && (
                  <ul className="mt-2.5 space-y-1.5">{plano.itens.slice(0, 4).map((it, i) => <li key={i} className="flex items-start gap-2 text-[0.8125rem]"><span style={{ color: c.principal }} className="mt-0.5 flex-shrink-0"><IconCheck size={14} /></span>{it}</li>)}</ul>
                )}
              </div>
              {plano.preco != null && (
                <div className="text-right flex-shrink-0">
                  {plano.precoDe != null && plano.precoDe > plano.preco && <div className="text-[0.75rem] line-through" style={{ color: c.suave }}>{rotuloPreco(plano.precoDe)}</div>}
                  <div className="text-[1.375rem] font-extrabold" style={{ color: c.principal }}>{rotuloPreco(plano.preco)}</div>
                  {plano.periodo && <div className="text-[0.6875rem] font-bold" style={{ color: c.suave }}>{plano.periodo}</div>}
                </div>
              )}
            </div>

            <form onSubmit={enviar} className="mt-6 space-y-4" data-testid="plano-form">
              <label className="block"><span style={rotulo}>Seu nome</span><input style={campo} value={f.nome} onChange={set("nome")} autoComplete="name" required maxLength={80} /></label>
              <label className="block"><span style={rotulo}>Seu WhatsApp (com DDD)</span><input style={campo} value={f.telefone} onChange={set("telefone")} inputMode="tel" autoComplete="tel" placeholder="(00) 00000-0000" required /></label>
              <label className="block"><span style={rotulo}>E-mail (opcional)</span><input type="email" style={campo} value={f.email} onChange={set("email")} autoComplete="email" /></label>
              <label className="block"><span style={rotulo}>Qual é o seu objetivo? (opcional)</span><textarea style={{ ...campo, minHeight: 88, padding: 14 }} value={f.mensagem} onChange={set("mensagem")} maxLength={300} placeholder="Ex.: emagrecer 8 kg, ganhar massa, voltar a treinar" /></label>
              <div aria-hidden="true" style={{ position: "absolute", left: "-9999px", height: 0, overflow: "hidden" }}>
                <label>Site<input tabIndex={-1} autoComplete="off" value={f.site} onChange={set("site")} /></label>
              </div>
              <label className="flex items-start gap-3 text-[0.8125rem] leading-relaxed" style={{ color: c.suave }}>
                <input type="checkbox" checked={f.consentimento} onChange={set("consentimento")} className="mt-1 w-5 h-5 flex-shrink-0" />
                <span>Concordo que o personal use meu nome e contato só para falar comigo sobre treino. Veja a <Link to="/privacidade" className="underline">política de privacidade</Link>.</span>
              </label>
              {erro && <div className="text-[0.8125rem] font-bold" style={{ color: c.destaque }} role="alert">{erro}</div>}
              <button type="submit" disabled={enviando || !f.consentimento} className="w-full min-h-[56px] font-extrabold uppercase tracking-wide text-[0.8125rem] disabled:opacity-50" style={{ background: c.principal, color: sobre, borderRadius: v.modelo === "elite" ? 4 : 999, boxShadow: `0 10px 28px -10px ${c.principal}` }}>{enviando ? "Enviando…" : "Confirmar pré-cadastro"}</button>
              <p className="text-[0.75rem] text-center leading-relaxed" style={{ color: c.suave }}>Sem cobrança agora. O personal confirma o seu acesso e combina o pagamento.</p>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
