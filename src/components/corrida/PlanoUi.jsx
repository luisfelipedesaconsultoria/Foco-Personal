import React from "react";
import { corDaZona, faixaDeRitmo, faixaDeFc } from "../../lib/zonasCorrida";
import { PAPEL, TIPO_SESSAO, DIAS_LONGOS, diaDaSemana, dataCurta, km, minTexto, quantoDoBloco } from "../../lib/corridaUi";

// Os blocos de um treino, na ordem em que o aluno corre: a zona (cor), o que fazer e o ritmo e a FC dessa zona.
// O ritmo e a FC vêm prontos do servidor (zonas do aluno puxadas pela prescrição); sem VAM ou sem idade a linha some.
export function BlocosDaSessao({ blocos }) {
  return (
    <ol className="divide-y divide-line" aria-label="Blocos do treino">
      {(blocos || []).map((b, i) => {
        const ritmo = b.alvo && b.alvo.ritmoRapido ? faixaDeRitmo({ maisRapido: b.alvo.ritmoRapido, maisLento: b.alvo.ritmoLento }) : null;
        const fc = b.alvo && b.alvo.fcMin ? faixaDeFc({ min: b.alvo.fcMin, max: b.alvo.fcMax }) : null;
        return (
          <li key={i} className="py-2 flex items-center gap-3" data-testid="bloco-corrida">
            <span className="w-9 h-9 rounded-[10px] flex items-center justify-center font-num text-[1rem] flex-shrink-0" style={{ background: corDaZona(b.zona), color: "#0b0f0c" }} aria-hidden="true">Z{b.zona}</span>
            <div className="min-w-0 flex-1">
              <div className="font-bold text-[0.875rem] leading-snug">{b.nota && (b.papel === "aquecimento" || b.papel === "volta") ? b.nota : PAPEL[b.papel] || b.papel} · {quantoDoBloco(b)}</div>
              {(ritmo || fc) && (
                <div className="text-[0.75rem] text-muted leading-snug" data-testid="bloco-alvo">
                  {[ritmo, fc].filter(Boolean).join(" · ")}
                </div>
              )}
              {b.pausa && b.pausa.alvo && b.pausa.alvo.ritmoRapido ? <div className="text-[0.75rem] text-muted leading-snug">Pausa: {faixaDeRitmo({ maisRapido: b.pausa.alvo.ritmoRapido, maisLento: b.pausa.alvo.ritmoLento })}</div> : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

// O resumo de um treino: nome, dia, distância, tempo, esforço e a nota; com os blocos embaixo.
export function CartaoDeSessao({ sessao, destaque = false, comBlocos = true, rodape = null }) {
  const [a, b] = sessao.esforco || [];
  return (
    <div className={`rounded-[14px] bg-surface p-3.5 ${destaque ? "border-2" : ""}`} style={destaque ? { borderColor: "rgb(var(--c-marca))" } : undefined} data-testid={`sessao-corrida-${sessao.data}`}>
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <div className="text-[0.75rem] font-extrabold uppercase tracking-wider text-muted">{sessao.repetida ? "Repita este treino" : `${DIAS_LONGOS[diaDaSemana(sessao.data)]} · ${dataCurta(sessao.data)}`} · {TIPO_SESSAO[sessao.tipo] || sessao.tipo}</div>
          <div className="font-display font-bold text-[1.125rem] leading-snug mt-0.5">{sessao.nome}</div>
          <div className="text-[0.8125rem] text-muted mt-0.5">{km(sessao.distanciaKm)} · {minTexto(sessao.duracaoMin)}{a ? ` · esforço ${a === b ? a : `${a} a ${b}`} de 10` : ""}</div>
        </div>
        {sessao.feita && <span className="f-selo ok">Feito</span>}
      </div>
      {comBlocos && <div className="mt-2"><BlocosDaSessao blocos={sessao.blocos} /></div>}
      {sessao.nota && <p className="text-[0.8125rem] text-muted leading-relaxed mt-1.5">{sessao.nota}</p>}
      {rodape}
    </div>
  );
}

const ESTADO = {
  feita: ["Feita", "rgb(var(--c-marca-texto))"],
  atual: ["Esta semana", "rgb(var(--c-marca-texto))"],
  aguardando: ["Espera liberação", "rgb(var(--c-atencao-texto))"],
  bloqueada: ["", "rgb(var(--c-muted))"],
};

// As semanas do plano em linhas compactas. `aoAbrir` mostra o detalhe; `aoLiberar` (só o personal) abre a semana que espera.
export function SemanasDoPlano({ semanas, aoAbrir = null, aoLiberar = null, ocupado = false }) {
  return (
    <ul className="divide-y divide-line" aria-label="Semanas do plano" data-testid="semanas-corrida">
      {semanas.map((s) => {
        const [rotulo, cor] = ESTADO[s.estado] || ESTADO.bloqueada;
        const conteudo = (
          <>
            <span className="w-8 h-8 rounded-[10px] bg-surface2 flex items-center justify-center font-num text-[0.9375rem] flex-shrink-0" style={s.estado === "atual" ? { background: "rgb(var(--c-marca))", color: "rgb(var(--c-on-marca, 11 15 12))" } : undefined} aria-hidden="true">{s.n}</span>
            <span className="flex-1 min-w-0">
              <span className={`block text-[0.875rem] leading-snug ${s.estado === "bloqueada" ? "text-muted" : "font-bold"}`}>{s.nome}</span>
              <span className="block text-[0.75rem] text-muted leading-snug">{dataCurta(s.inicio)} · {km(s.volumeKm)}{s.longaoKm ? ` · longão ${km(s.longaoKm)}` : ""}</span>
            </span>
            {rotulo && <span className="text-[0.75rem] font-extrabold flex-shrink-0" style={{ color: cor }}>{rotulo}</span>}
          </>
        );
        return (
          <li key={s.n} className="flex items-center" data-testid={`semana-${s.n}`} aria-current={s.estado === "atual" ? "step" : undefined}>
            {aoAbrir ? (
              <button type="button" onClick={() => aoAbrir(s.n)} className="flex-1 min-w-0 flex items-center gap-3 py-2 min-h-[52px] text-left toque" aria-label={`Semana ${s.n}: ${s.nome}`}>{conteudo}</button>
            ) : (
              <div className="flex-1 min-w-0 flex items-center gap-3 py-2 min-h-[52px]">{conteudo}</div>
            )}
            {aoLiberar && s.estado === "aguardando" && (
              <button type="button" disabled={ocupado} onClick={() => aoLiberar(s.n)} data-testid={`liberar-${s.n}`} className="ml-2 min-h-[44px] px-3 rounded-[10px] bg-green text-onGreen text-[0.8125rem] font-extrabold toque flex-shrink-0">Liberar</button>
            )}
          </li>
        );
      })}
    </ul>
  );
}

const COR_TIPO = { alivio: "rgb(var(--c-azul-texto))", descarga: "rgb(var(--c-azul-texto))", pico: "rgb(var(--c-laranja-texto))", polimento: "rgb(var(--c-muted))", prova: "rgb(var(--c-vermelho-texto))" };

// Volume de cada semana em barras. `atual`: número da semana em que o aluno está (destaca).
export function BarrasDoPlano({ semanas, atual = null }) {
  const volumes = (semanas || []).map((s) => Number(s.volumeKm) || 0);
  if (!volumes.length || Math.max(...volumes) <= 0) return <div className="text-[0.8125rem] text-muted">Sem volume para mostrar.</div>;
  const max = Math.max(...volumes);
  const rotulo = `Volume por semana em quilômetros: ${semanas.map((s) => `semana ${s.n}, ${km(s.volumeKm)}`).join("; ")}`;
  return (
    <div>
      <div className="flex items-end gap-[3px] h-24" role="img" aria-label={rotulo} data-testid="barras-plano">
        {semanas.map((s) => (
          <div key={s.n} className="flex-1 flex flex-col justify-end h-full">
            <div className="w-full rounded-t-[4px]" style={{ height: `${Math.max(4, ((Number(s.volumeKm) || 0) / max) * 100)}%`, background: s.n === atual ? "rgb(var(--c-marca))" : COR_TIPO[s.tipo] || "rgb(var(--c-marca) / 0.55)" }} />
          </div>
        ))}
      </div>
      <div className="flex justify-between text-[0.75rem] text-muted mt-1" aria-hidden="true"><span>semana 1</span><span>pico {km(max)}</span><span>semana {semanas.length}</span></div>
    </div>
  );
}
