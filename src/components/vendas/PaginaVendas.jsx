import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { vendasEfetiva, textoSobre } from "../../lib/paginaVendas";
import { rotuloPreco } from "../../lib/paginaPublica";
import { whatsappUrl } from "../../lib/format";
import { IconCheck, IconSend } from "../../icons";

// Página de vendas do personal. Um só componente, três modelos (energia, elite, acolher): muda o tema, a tipografia
// e a abertura; a ordem de persuasão é a mesma: promessa, identificação, história, método, prova, oferta, garantia, dúvidas.
export default function PaginaVendas({ pagina, slug }) {
  const v = useMemo(() => vendasEfetiva(pagina.vendas, { nome: pagina.nome }), [pagina]);
  const c = v.cores;
  const modelo = v.modelo;
  const nome = pagina.marca || pagina.nome;
  const primeiro = String(pagina.nome || "").split(/\s+/)[0];
  const foto = v.capa || pagina.fotoUrl || null;
  const sobrePrincipal = textoSobre(c.principal);
  const [barra, setBarra] = useState(false);
  useEffect(() => {
    const f = () => {
      // a barra fixa só aparece depois da abertura e some quando os planos já estão na tela
      const pl = document.getElementById("planos");
      const r = pl ? pl.getBoundingClientRect() : null;
      const planosVisiveis = r && r.top < window.innerHeight * 0.85 && r.bottom > 80;
      setBarra(window.scrollY > 520 && !planosVisiveis);
    };
    f();
    window.addEventListener("scroll", f, { passive: true });
    return () => window.removeEventListener("scroll", f);
  }, []);

  const serifa = modelo === "elite";
  const titulo = (extra = "") => ({
    fontFamily: serifa ? 'Georgia, "Times New Roman", serif' : '"Archivo", "Figtree", system-ui, sans-serif',
    fontWeight: serifa ? 500 : 800,
    fontStretch: modelo === "energia" ? "72%" : "100%",
    textTransform: modelo === "energia" ? "uppercase" : "none",
    letterSpacing: serifa ? "-0.01em" : 0,
    lineHeight: modelo === "energia" ? 1.02 : 1.12,
    ...(extra || {}),
  });
  const raio = modelo === "acolher" ? 28 : modelo === "elite" ? 6 : 18;
  const irPara = (id) => (e) => {
    e.preventDefault();
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const ligacao = pagina.whatsapp ? whatsappUrl(pagina.whatsapp, `Oi${primeiro ? `, ${primeiro}` : ""}! Vi sua página e quero saber mais sobre o treino.`) : null;
  const destaqueId = (pagina.servicos.find((s) => s.destaque) || pagina.servicos[0] || {}).id;

  const Botao = ({ children, href, onClick, grande, contorno }) => {
    const estilo = {
      background: contorno ? "transparent" : c.principal,
      color: contorno ? c.texto : sobrePrincipal,
      border: contorno ? `1.5px solid ${c.linha}` : "none",
      borderRadius: modelo === "elite" ? 4 : 999,
      minHeight: grande ? 58 : 48,
      padding: "0 26px",
      fontWeight: 800,
      letterSpacing: modelo === "elite" ? "0.12em" : "0.03em",
      textTransform: modelo === "acolher" ? "none" : "uppercase",
      fontSize: modelo === "acolher" ? "1rem" : "0.8125rem",
      boxShadow: contorno ? "none" : `0 10px 28px -10px ${c.principal}`,
    };
    const cls = "inline-flex items-center justify-center gap-2 w-full sm:w-auto text-center active:scale-[0.98] transition-transform";
    return href ? <a href={href} onClick={onClick} className={cls} style={estilo} target={href.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer">{children}</a> : <button type="button" onClick={onClick} className={cls} style={estilo}>{children}</button>;
  };

  const Rotulo = ({ children }) => (
    <div style={{ color: c.principal, letterSpacing: "0.2em", fontSize: "0.6875rem", fontWeight: 800, textTransform: "uppercase" }}>{children}</div>
  );
  const Secao = ({ id, children, fundo, className = "" }) => (
    <section id={id} className={`px-5 py-14 ${className}`} style={fundo ? { background: fundo } : undefined}>
      <div className="max-w-[560px] mx-auto">{children}</div>
    </section>
  );

  return (
    <div style={{ background: c.fundo, color: c.texto, minHeight: "100vh", fontFamily: '"Figtree", system-ui, sans-serif' }} data-testid="pagina-vendas" data-modelo={modelo}>
      {/* barra do topo */}
      <header className="px-5 py-3 flex items-center justify-between gap-3 max-w-[560px] mx-auto">
        <div className="flex items-center gap-2.5 min-w-0">
          {pagina.logoUrl ? <img src={pagina.logoUrl} alt="" className="h-9 w-auto max-w-[120px] object-contain" /> : pagina.fotoUrl ? <img src={pagina.fotoUrl} alt="" className="w-9 h-9 rounded-controle object-cover" /> : null}
          <span className="break-words font-extrabold text-corpo" style={modelo === "elite" ? { fontFamily: "Georgia, serif", letterSpacing: "0.12em", textTransform: "uppercase", fontSize: "0.75rem" } : undefined}>{nome}</span>
        </div>
        <a href="#planos" onClick={irPara("planos")} className="text-legenda font-extrabold underline underline-offset-4 whitespace-nowrap" style={{ color: c.principal }}>Ver planos</a>
      </header>

      {/* abertura */}
      {modelo === "energia" && (
        <div className="relative overflow-hidden" style={{ minHeight: 560 }}>
          {foto && <img src={foto} alt="" className="absolute inset-0 w-full h-full object-cover" style={{ filter: "grayscale(0.15) contrast(1.05)" }} />}
          <div className="absolute inset-0" style={{ background: foto ? `linear-gradient(180deg, ${c.fundo}99 0%, ${c.fundo}cc 45%, ${c.fundo} 100%)` : `radial-gradient(90% 60% at 80% 0%, ${c.principal}33, transparent)` }} />
          <div className="relative px-5 pt-14 pb-12 max-w-[560px] mx-auto flex flex-col justify-end" style={{ minHeight: 520 }}>
            {v.urgencia && <div className="self-start mb-4 px-3 py-1.5 rounded-controle text-selo font-extrabold uppercase tracking-wider" style={{ background: c.destaque, color: textoSobre(c.destaque) }}>{v.urgencia}</div>}
            <h1 style={titulo({ fontSize: "clamp(2.4rem, 11vw, 3.6rem)" })}>{v.headline}</h1>
            <p className="mt-4 text-secao leading-relaxed" style={{ color: c.texto, opacity: 0.88 }}>{v.subheadline}</p>
            <div className="mt-7 flex flex-col sm:flex-row gap-3">
              <Botao grande href="#planos" onClick={irPara("planos")}>{v.cta}</Botao>
              {ligacao && <Botao href={ligacao} contorno>Falar no WhatsApp</Botao>}
            </div>
          </div>
        </div>
      )}

      {modelo === "elite" && (
        <div className="px-5 pt-8 pb-12 max-w-[560px] mx-auto">
          <Rotulo>{pagina.cref ? `Personal trainer · CREF ${pagina.cref}` : "Personal trainer"}</Rotulo>
          <h1 className="mt-4" style={titulo({ fontSize: "clamp(2.1rem, 9vw, 3rem)" })}>{v.headline}</h1>
          <div className="mt-5 h-px w-16" style={{ background: c.principal }} />
          <p className="mt-5 text-secao leading-relaxed" style={{ color: c.suave }}>{v.subheadline}</p>
          {foto && (
            <div className="relative mt-8" style={{ paddingRight: 14, paddingBottom: 14 }}>
              <div className="absolute" style={{ inset: "14px 0 0 14px", border: `1px solid ${c.principal}`, borderRadius: 6 }} />
              <img src={foto} alt="" className="relative w-full object-cover" style={{ aspectRatio: "4 / 5", borderRadius: 6 }} />
            </div>
          )}
          <div className="mt-8 flex flex-col sm:flex-row gap-3">
            <Botao grande href="#planos" onClick={irPara("planos")}>{v.cta}</Botao>
            {ligacao && <Botao href={ligacao} contorno>WhatsApp</Botao>}
          </div>
          {v.urgencia && <div className="mt-5 text-apoio font-bold" style={{ color: c.principal }}>{v.urgencia}</div>}
        </div>
      )}

      {modelo === "acolher" && (
        <div className="relative px-5 pt-6 pb-12 text-center overflow-hidden">
          <div className="absolute -top-24 -right-24 w-72 h-72 rounded-controle" style={{ background: `${c.principal}22` }} />
          <div className="absolute top-40 -left-24 w-60 h-60 rounded-controle" style={{ background: `${c.destaque}1f` }} />
          <div className="relative max-w-[520px] mx-auto">
            {foto && <img src={foto} alt="" className="mx-auto w-44 h-52 object-cover" style={{ borderRadius: "999px 999px 28px 28px", border: `5px solid ${c.cartao}`, boxShadow: "0 18px 40px -18px rgba(60,40,20,0.45)" }} />}
            <h1 className="mt-6" style={titulo({ fontSize: "clamp(1.9rem, 8.5vw, 2.6rem)" })}>{v.headline}</h1>
            <p className="mt-4 text-secao leading-relaxed" style={{ color: c.suave }}>{v.subheadline}</p>
            <div className="mt-7 flex flex-col gap-3 items-center">
              <Botao grande href="#planos" onClick={irPara("planos")}>{v.cta}</Botao>
              {ligacao && <Botao href={ligacao} contorno>Prefiro conversar antes</Botao>}
            </div>
            {v.urgencia && <div className="mt-5 inline-block px-4 py-1.5 rounded-controle text-apoio font-bold" style={{ background: `${c.destaque}22`, color: c.destaque }}>{v.urgencia}</div>}
          </div>
        </div>
      )}

      {/* números (só se o personal informou) */}
      {v.resultados.length > 0 && (
        <div className="px-5 py-7" style={{ background: modelo === "energia" ? c.principal : c.cartao, color: modelo === "energia" ? sobrePrincipal : c.texto, borderTop: `1px solid ${c.linha}`, borderBottom: `1px solid ${c.linha}` }}>
          <div className="max-w-[560px] mx-auto grid gap-4" style={{ gridTemplateColumns: `repeat(${Math.min(v.resultados.length, 3)}, minmax(0, 1fr))` }}>
            {v.resultados.map((r, i) => (
              <div key={i} className="text-center">
                <div style={titulo({ fontSize: "2rem", color: modelo === "energia" ? sobrePrincipal : c.principal })}>{r.numero}</div>
                <div className="text-legenda mt-1 leading-tight font-semibold" style={{ opacity: 0.85 }}>{r.rotulo}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* identificação: o problema do visitante */}
      <Secao fundo={modelo === "acolher" ? undefined : c.cartao}>
        <Rotulo>Você se reconhece?</Rotulo>
        <h2 className="mt-3" style={titulo({ fontSize: "1.7rem" })}>Talvez o problema nunca tenha sido a sua força de vontade.</h2>
        <ul className="mt-6 space-y-3">
          {v.dores.map((d, i) => (
            <li key={i} className="flex items-start gap-3 p-3.5" style={{ background: modelo === "acolher" ? c.cartao : c.fundo, border: `1px solid ${c.linha}`, borderRadius: raio }}>
              <span className="mt-0.5 w-6 h-6 rounded-controle flex items-center justify-center flex-shrink-0 text-legenda font-extrabold" style={{ background: `${c.destaque}26`, color: c.destaque }} aria-hidden="true">✕</span>
              <span className="text-corpo leading-snug">{d}</span>
            </li>
          ))}
        </ul>
        <p className="mt-6 text-corpo leading-relaxed" style={{ color: c.suave }}>Falta método, acompanhamento e alguém que enxergue você. É exatamente isso que você encontra aqui.</p>
      </Secao>

      {/* história */}
      <Secao>
        <Rotulo>{modelo === "acolher" ? "Quem vai cuidar de você" : "Por que eu faço isso"}</Rotulo>
        <div className="mt-4 flex gap-4 items-start">
          {/* Sem foto real do personal, um selo com as iniciais (nunca uma foto de banco de imagens nem uma figura inventada). */}
          {modelo !== "acolher" && (pagina.fotoUrl
            ? <img src={pagina.fotoUrl} alt="" className="w-20 h-20 object-cover flex-shrink-0" style={{ borderRadius: modelo === "elite" ? 4 : 999, border: `2px solid ${c.principal}` }} />
            : <span aria-hidden="true" data-testid="selo-sem-foto" className="w-20 h-20 flex-shrink-0 flex items-center justify-center font-extrabold" style={{ borderRadius: modelo === "elite" ? 4 : 999, border: `2px solid ${c.principal}`, color: c.principal, fontSize: "1.6rem", fontFamily: '"Archivo", "Figtree", sans-serif' }}>{String(pagina.nome || "").trim().split(/\s+/).slice(0, 2).map((p) => p[0]).join("").toUpperCase() || "F"}</span>)}
          <div>
            <h2 style={titulo({ fontSize: "1.55rem" })}>{pagina.nome}</h2>
            {pagina.cref && <div className="text-legenda mt-1 font-bold" style={{ color: c.suave }}>CREF {pagina.cref}</div>}
          </div>
        </div>
        <div className="mt-5 text-corpo leading-[1.75] whitespace-pre-line" style={{ color: modelo === "energia" ? c.texto : c.suave === c.texto ? c.texto : c.texto, opacity: 0.92 }}>{v.historia}</div>
      </Secao>

      {/* o que você recebe */}
      <Secao fundo={modelo === "acolher" ? undefined : c.cartao}>
        <Rotulo>O que você recebe</Rotulo>
        <h2 className="mt-3" style={titulo({ fontSize: "1.7rem" })}>Um acompanhamento de verdade, do primeiro treino à sua evolução.</h2>
        <div className="mt-6 grid gap-3">
          {v.beneficios.map((b, i) => (
            <div key={i} className="flex gap-3.5 p-4" style={{ background: modelo === "acolher" ? c.cartao : c.fundo, border: `1px solid ${c.linha}`, borderRadius: raio }}>
              <span className="w-9 h-9 flex-shrink-0 flex items-center justify-center" style={{ background: c.principal, color: sobrePrincipal, borderRadius: modelo === "elite" ? 4 : 12 }} aria-hidden="true"><IconCheck size={17} /></span>
              <div className="min-w-0">
                <div className="font-extrabold text-corpo">{b.titulo}</div>
                {b.texto && <div className="text-apoio leading-relaxed mt-0.5" style={{ color: c.suave }}>{b.texto}</div>}
              </div>
            </div>
          ))}
        </div>
      </Secao>

      {/* como começar: 3 passos */}
      <Secao>
        <Rotulo>Como começar</Rotulo>
        <h2 className="mt-3" style={titulo({ fontSize: "1.7rem" })}>Em 3 passos você já está dentro.</h2>
        <ol className="mt-6 space-y-4">
          {v.passos.map((p, i) => (
            <li key={i} className="flex gap-4 items-start">
              <span className="w-10 h-10 rounded-controle flex items-center justify-center flex-shrink-0 font-extrabold" style={{ background: c.principal, color: sobrePrincipal, fontFamily: "inherit" }}>{i + 1}</span>
              <div>
                <div className="font-extrabold text-corpo">{p.titulo}</div>
                <div className="text-apoio leading-relaxed mt-0.5" style={{ color: c.suave }}>{p.texto}</div>
              </div>
            </li>
          ))}
        </ol>
      </Secao>

      {/* depoimentos (só os que o personal cadastrou) */}
      {v.depoimentos.length > 0 && (
        <Secao fundo={modelo === "acolher" ? undefined : c.cartao}>
          <Rotulo>Quem já treina</Rotulo>
          <h2 className="mt-3" style={titulo({ fontSize: "1.7rem" })}>O que dizem os alunos.</h2>
          <div className="mt-6 space-y-3">
            {v.depoimentos.map((d, i) => (
              <figure key={i} className="p-5" style={{ background: modelo === "acolher" ? c.cartao : c.fundo, border: `1px solid ${c.linha}`, borderRadius: raio }}>
                <blockquote className="text-corpo leading-relaxed">“{d.texto}”</blockquote>
                <figcaption className="mt-3 flex items-center justify-between gap-3 text-apoio">
                  <span className="font-extrabold">{d.nome}</span>
                  {d.resultado && <span className="font-bold" style={{ color: c.principal }}>{d.resultado}</span>}
                </figcaption>
              </figure>
            ))}
          </div>
        </Secao>
      )}

      {/* galeria */}
      {v.galeria.length > 0 && (
        <div className="px-5 pb-4 max-w-[560px] mx-auto">
          <div className="grid grid-cols-2 gap-2.5">
            {v.galeria.map((u, i) => <img key={u} src={u} alt="" loading="lazy" className="w-full object-cover" style={{ aspectRatio: i === 0 && v.galeria.length % 2 === 1 ? "16 / 10" : "1 / 1", gridColumn: i === 0 && v.galeria.length % 2 === 1 ? "span 2" : undefined, borderRadius: raio }} />)}
          </div>
        </div>
      )}

      {/* oferta */}
      <Secao id="planos" fundo={modelo === "elite" ? c.cartao : undefined}>
        <Rotulo>Escolha o seu plano</Rotulo>
        <h2 className="mt-3" style={titulo({ fontSize: "1.8rem" })}>Comece hoje e tenha {primeiro ? primeiro : "o seu personal"} ao seu lado.</h2>
        {v.bonus && <div className="mt-4 p-3.5 text-corpo font-bold flex items-start gap-2.5" style={{ background: `${c.destaque}22`, color: c.texto, borderRadius: raio, border: `1px dashed ${c.destaque}` }}><span aria-hidden="true">🎁</span> <span>{v.bonus}</span></div>}
        <div className="mt-6 space-y-4">
          {pagina.servicos.map((s) => {
            const dest = s.id === destaqueId && pagina.servicos.length > 1;
            return (
              <div key={s.id} data-testid="plano-vendas" className="relative p-5" style={{ background: c.cartao, border: dest ? `2px solid ${c.principal}` : `1px solid ${c.linha}`, borderRadius: raio, boxShadow: dest ? `0 18px 40px -22px ${c.principal}` : "none" }}>
                {dest && <div className="absolute -top-3 left-5 px-3 py-1 text-selo font-extrabold uppercase tracking-wider" style={{ background: c.principal, color: sobrePrincipal, borderRadius: 999 }}>Mais escolhido</div>}
                <div className="font-extrabold text-secao">{s.nome}</div>
                {s.descricao && <div className="text-apoio mt-1 leading-relaxed" style={{ color: c.suave }}>{s.descricao}</div>}
                {s.preco != null && (
                  <div className="mt-4 flex items-baseline gap-2 flex-wrap">
                    {s.precoDe != null && s.precoDe > s.preco && <span className="text-corpo line-through" style={{ color: c.suave }}>{rotuloPreco(s.precoDe)}</span>}
                    <span style={titulo({ fontSize: "2.2rem", color: c.principal })}>{rotuloPreco(s.preco)}</span>
                    {s.periodo && <span className="text-apoio font-bold" style={{ color: c.suave }}>{s.periodo}</span>}
                  </div>
                )}
                {s.itens.length > 0 && (
                  <ul className="mt-4 space-y-2">
                    {s.itens.map((it, i) => (
                      <li key={i} className="flex items-start gap-2.5 text-corpo"><span className="mt-0.5 flex-shrink-0" style={{ color: c.principal }}><IconCheck size={16} /></span> {it}</li>
                    ))}
                  </ul>
                )}
                <div className="mt-5">
                  <Link to={`/t/${slug}/plano/${s.id}`} data-testid="escolher-plano" className="inline-flex items-center justify-center gap-2 w-full active:scale-[0.98] transition-transform" style={{ background: dest ? c.principal : "transparent", color: dest ? sobrePrincipal : c.principal, border: dest ? "none" : `1.5px solid ${c.principal}`, borderRadius: modelo === "elite" ? 4 : 999, minHeight: 54, fontWeight: 800, textTransform: modelo === "acolher" ? "none" : "uppercase", letterSpacing: modelo === "elite" ? "0.12em" : "0.03em", fontSize: modelo === "acolher" ? "1rem" : "0.8125rem" }}>
                    Quero este plano <IconSend size={15} />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
        <p className="mt-5 text-apoio text-center leading-relaxed" style={{ color: c.suave }}>Sem burocracia: você faz o pré-cadastro agora e {primeiro || "o personal"} confirma o seu acesso.</p>
      </Secao>

      {/* garantia (só se o personal oferece) */}
      {v.garantia && (
        <Secao>
          <div className="p-6 text-center" style={{ border: `1.5px solid ${c.principal}`, borderRadius: raio, background: `${c.principal}12` }}>
            <div className="mx-auto w-12 h-12 rounded-controle flex items-center justify-center" style={{ background: c.principal, color: sobrePrincipal }} aria-hidden="true"><IconCheck size={22} /></div>
            <h2 className="mt-4" style={titulo({ fontSize: "1.4rem" })}>Garantia</h2>
            <p className="mt-2 text-corpo leading-relaxed">{v.garantia}</p>
          </div>
        </Secao>
      )}

      {/* dúvidas */}
      <Secao fundo={modelo === "acolher" ? undefined : c.cartao}>
        <Rotulo>Dúvidas frequentes</Rotulo>
        <div className="mt-5 space-y-2.5">
          {v.faq.map((f, i) => (
            <details key={i} className="group p-4" style={{ background: modelo === "acolher" ? c.cartao : c.fundo, border: `1px solid ${c.linha}`, borderRadius: raio }}>
              <summary className="font-extrabold text-corpo cursor-pointer list-none flex items-center justify-between gap-3 min-h-[28px]">{f.p}<span aria-hidden="true" style={{ color: c.principal }} className="text-numero-medio leading-none group-open:rotate-45 transition-transform">+</span></summary>
              <p className="mt-2.5 text-corpo leading-relaxed" style={{ color: c.suave }}>{f.r}</p>
            </details>
          ))}
        </div>
      </Secao>

      {/* chamada final */}
      <Secao>
        <div className="text-center">
          <h2 style={titulo({ fontSize: "1.9rem" })}>O melhor momento para começar é agora.</h2>
          <p className="mt-3 text-corpo leading-relaxed" style={{ color: c.suave }}>Daqui a um mês você vai estar feliz por ter dado o primeiro passo hoje.</p>
          <div className="mt-6 flex flex-col gap-3 items-center">
            <Botao grande href="#planos" onClick={irPara("planos")}>{v.cta}</Botao>
            {ligacao && <Botao href={ligacao} contorno>Tirar uma dúvida no WhatsApp</Botao>}
          </div>
        </div>
      </Secao>

      <footer className="px-5 pb-28 pt-6 text-center text-legenda" style={{ color: c.suave, borderTop: `1px solid ${c.linha}` }}>
        <div className="font-bold">{nome}{pagina.cref ? ` · CREF ${pagina.cref}` : ""}</div>
        <div className="mt-2">Página feita com o Foco Personal · <Link to="/privacidade" className="underline">Privacidade</Link></div>
      </footer>

      {/* barra fixa com a chamada, depois da abertura */}
      <div className="fixed inset-x-0 bottom-0 z-30 px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 transition-transform duration-300" style={{ transform: barra ? "translateY(0)" : "translateY(110%)", background: `${c.fundo}ee`, borderTop: `1px solid ${c.linha}`, backdropFilter: "blur(10px)" }}>
        <div className="max-w-[560px] mx-auto"><Botao href="#planos" onClick={irPara("planos")}>{v.cta}</Botao></div>
      </div>
    </div>
  );
}
