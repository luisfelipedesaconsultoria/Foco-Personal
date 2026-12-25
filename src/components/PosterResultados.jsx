import React from "react";
import { IconCheck } from "../icons";
import { LinhaDaJornada } from "./JornadaVisivel";
import { formatarDataBR } from "../lib/avaliacoes";

const COR_BOM = { true: "text-marca-texto", false: "text-erro", null: "text-texto-2" };

function Secao({ titulo, children, ...rest }) {
  return (
    <section className="mt-5" {...rest}>
      <div className="text-selo font-extrabold tracking-wider uppercase text-texto-2 mb-2">{titulo}</div>
      {children}
    </section>
  );
}

// O relatório de resultados em uma página, em linguagem de pôster: o número grande no campo da marca e, na folha, o que mudou.
// `r` vem de montarResultados (src/lib/resultados.js). Impresso, vira o PDF de uma página.
export default function PosterResultados({ r, marca = "", quem = "personal" }) {
  const aluno = quem === "aluno";
  return (
    <article className="relatorio-print rounded-folha overflow-hidden border border-linha bg-fundo" data-testid="poster-resultados" aria-label={`Relatório de resultados de ${r.nome}`}>
      <header className="px-5 pt-5 pb-6" style={{ background: "rgb(var(--cor-marca))", color: "rgb(var(--cor-on-marca))" }}>
        <div className="flex items-center justify-between gap-3">
          <div className="text-selo font-extrabold tracking-wider uppercase opacity-90">Relatório de resultados</div>
          {marca && <div className="text-selo font-bold opacity-90 truncate">{marca}</div>}
        </div>
        <h2 className="texto-titulo mt-2">{r.nome}</h2>
        {r.periodo && <div className="text-apoio mt-0.5 opacity-90">{formatarDataBR(r.periodo.de)} a {formatarDataBR(r.periodo.ate)} · {r.periodo.texto}</div>}
        {r.destaque ? (
          <div className="mt-4" data-testid="poster-destaque">
            <div className="numeral-heroi">{r.destaque.valor}</div>
            <div className="text-corpo font-bold mt-1">{r.destaque.rotulo}</div>
          </div>
        ) : (
          <div className="text-corpo font-bold mt-4">Seu ponto de partida está registrado. Os números aparecem na próxima avaliação.</div>
        )}
      </header>

      <div className="px-5 pb-5">
        <div className="grid grid-cols-3 gap-2 mt-5" data-testid="poster-numeros">
          {r.numeros.map((n) => (
            <div key={n.rotulo}>
              <div className="numeral-grande">{n.valor}</div>
              <div className="text-legenda text-texto-2 leading-snug mt-0.5">{n.rotulo}</div>
            </div>
          ))}
        </div>

        {r.medidas.length > 0 && (
          <Secao titulo="Corpo" data-testid="poster-corpo">
            <ul className="divide-y divide-linha">
              {r.medidas.map((m) => (
                <li key={m.chave} className="flex items-baseline justify-between gap-3 py-2">
                  <span className="text-corpo font-bold">{m.rotulo}</span>
                  <span className="text-right">
                    <span className="font-num text-corpo">{m.texto}</span>
                    <span className={`block text-legenda font-bold ${COR_BOM[m.bom]}`}>{m.variacao}</span>
                  </span>
                </li>
              ))}
            </ul>
          </Secao>
        )}

        {r.cargas.length > 0 && (
          <Secao titulo="Cargas" data-testid="poster-cargas">
            <ul className="divide-y divide-linha">
              {r.cargas.map((c) => (
                <li key={c.nome} className="flex items-baseline justify-between gap-3 py-2">
                  <span className="text-corpo font-bold min-w-0 break-words">{c.nome}</span>
                  <span className="text-right flex-shrink-0">
                    <span className="font-num text-corpo">{c.texto}</span>
                    <span className="block text-legenda font-bold text-marca-texto">{c.variacao}</span>
                  </span>
                </li>
              ))}
            </ul>
          </Secao>
        )}

        {r.fotos && (
          <Secao titulo={`Fotos · ${r.fotos.rotulo}`} data-testid="poster-fotos">
            <div className="grid grid-cols-2 gap-2.5">
              {[["Antes", r.fotos.antes], ["Depois", r.fotos.depois]].map(([rotulo, f]) => (
                <figure key={rotulo}>
                  <img src={f.url} alt={`${rotulo}: ${r.fotos.rotulo.toLowerCase()}, ${formatarDataBR(f.data)}`} className="w-full aspect-[3/4] object-cover rounded-cartao bg-superficie-2" loading="lazy" />
                  <figcaption className="text-legenda text-texto-2 mt-1">{rotulo} · {formatarDataBR(f.data)}</figcaption>
                </figure>
              ))}
            </div>
          </Secao>
        )}

        {r.frequencia.linhas.length > 0 && (
          <Secao titulo={r.frequencia.titulo} data-testid="poster-frequencia">
            <ul className="divide-y divide-linha">
              {r.frequencia.linhas.map((l) => (
                <li key={l.rotulo} className="flex items-baseline justify-between gap-3 py-2">
                  <span className="text-corpo">{l.rotulo}</span>
                  <span className="font-num text-corpo font-bold">{l.valor}</span>
                </li>
              ))}
            </ul>
          </Secao>
        )}

        {r.jornada && <LinhaDaJornada jornada={r.jornada} quem={aluno ? "aluno" : "personal"} nome={r.nome} className="mt-5" />}

        <Secao titulo={r.proximoFoco.titulo} data-testid="poster-proximo-foco">
          <div className="rounded-cartao bg-superficie-2 px-4 py-3 text-corpo leading-relaxed flex gap-2.5">
            <span className="mt-1 text-marca-texto flex-shrink-0" aria-hidden="true"><IconCheck size={15} /></span>
            <span>{r.proximoFoco.texto}</span>
          </div>
        </Secao>

        <div className="text-legenda text-texto-2 mt-5 pt-3 border-t border-linha">Emitido em {r.emitidoEm}{marca ? ` · ${marca}` : ""}</div>
      </div>
    </article>
  );
}
