import React from "react";
import { corDaZona, faixaDeRitmo, faixaDeFc } from "../../lib/zonasCorrida";
import { PAPEL, TIPO_SESSAO, DIAS_LONGOS, diaDaSemana, dataCurta, km, minTexto, quantoDoBloco } from "../../lib/corridaUi";
import { IconChevronRight } from "../../icons";
import { TextoDestacado } from "../ui";
import { GraficoBarras } from "../Grafico";

// A orientação de um treino ("como fazer"), num quadro à parte para não se perder no meio dos números.
export function NotaDoTreino({ nota }) {
  if (!nota) return null;
  return (
    <div className="mt-2.5 rounded-[12px] bg-surface px-3 py-2.5" data-testid="nota-treino">
      <div className="text-[0.75rem] font-extrabold uppercase tracking-wider text-greenText mb-1">Como fazer</div>
      <TextoDestacado texto={nota} titulo={false} />
    </div>
  );
}

// Os blocos de um treino, na ordem em que o aluno corre: um cartão por bloco, com a zona (cor), o que fazer, o ritmo e a FC dessa zona.
// O ritmo e a FC vêm prontos do servidor (zonas do aluno puxadas pela prescrição); sem VAM ou sem idade a linha some.
export function BlocosDaSessao({ blocos }) {
  return (
    <ol className="space-y-2" aria-label="Blocos do treino">
      {(blocos || []).map((b, i) => {
        const ritmo = b.alvo && b.alvo.ritmoRapido ? faixaDeRitmo({ maisRapido: b.alvo.ritmoRapido, maisLento: b.alvo.ritmoLento }) : null;
        const fc = b.alvo && b.alvo.fcMin ? faixaDeFc({ min: b.alvo.fcMin, max: b.alvo.fcMax }) : null;
        const pausa = b.pausa && b.pausa.alvo && b.pausa.alvo.ritmoRapido ? faixaDeRitmo({ maisRapido: b.pausa.alvo.ritmoRapido, maisLento: b.pausa.alvo.ritmoLento }) : null;
        const cor = corDaZona(b.zona);
        const aquecendo = b.nota && (b.papel === "aquecimento" || b.papel === "volta");
        return (
          <li key={i} className="rounded-[12px] bg-surface p-2.5 pl-3.5" style={{ boxShadow: `inset 4px 0 0 ${cor}` }} data-testid="bloco-corrida">
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-[10px] flex items-center justify-center font-num text-[1.0625rem] flex-shrink-0" style={{ background: cor, color: "#0b0f0c" }} aria-hidden="true">Z{b.zona}</span>
              <div className="min-w-0 flex-1">
                <div className="text-[0.75rem] font-extrabold uppercase tracking-wider text-muted">{PAPEL[b.papel] || b.papel}</div>
                <div className="font-display font-bold text-[1.0625rem] leading-snug">{quantoDoBloco(b)}</div>
              </div>
            </div>
            {aquecendo && <div className="text-[0.8125rem] text-muted leading-snug mt-1.5">{b.nota}</div>}
            {(ritmo || fc) && (
              <div className={`mt-2 grid gap-1.5 ${ritmo && fc ? "grid-cols-2" : "grid-cols-1"}`} data-testid="bloco-alvo">
                {ritmo && <div className="rounded-[8px] bg-surface2 px-2.5 py-1 leading-tight"><div className="text-[0.75rem] text-muted">Ritmo</div><div className="text-[0.8125rem] font-bold">{ritmo}</div></div>}
                {fc && <div className="rounded-[8px] bg-surface2 px-2.5 py-1 leading-tight"><div className="text-[0.75rem] text-muted">Batimentos</div><div className="text-[0.8125rem] font-bold">{fc}</div></div>}
              </div>
            )}
            {pausa && <div className="text-[0.8125rem] text-muted leading-snug mt-1.5">Pausa: <b className="text-ink">{pausa}</b></div>}
          </li>
        );
      })}
    </ol>
  );
}

// Um número do treino (distância, tempo, esforço) em destaque, com o rótulo embaixo.
function Medida({ valor, rotulo }) {
  return (
    <div className="rounded-[10px] bg-surface px-2.5 py-1.5 min-w-0">
      <div className="font-num text-[1.0625rem] leading-tight">{valor}</div>
      <div className="text-[0.75rem] text-muted leading-tight">{rotulo}</div>
    </div>
  );
}

// O treino do dia em um cartão: dia e estímulo no alto, o nome, os três números e os blocos embaixo, cada um no seu cartão.
export function CartaoDeSessao({ sessao, destaque = false, comBlocos = true, rodape = null }) {
  const [a, b] = sessao.esforco || [];
  return (
    <div className={`rounded-[16px] bg-surface2 p-3.5 ${destaque ? "border-2" : "border border-line"}`} style={destaque ? { borderColor: "rgb(var(--c-marca))" } : undefined} data-testid={`sessao-corrida-${sessao.data}`}>
      <div className="flex items-center gap-2 flex-wrap">
        <div className="text-[0.75rem] font-extrabold uppercase tracking-wider text-greenText flex-1 min-w-0">{sessao.repetida ? "Repita este treino" : `${DIAS_LONGOS[diaDaSemana(sessao.data)]} · ${dataCurta(sessao.data)}`}</div>
        <span className="f-selo info">{TIPO_SESSAO[sessao.tipo] || sessao.tipo}</span>
        {sessao.feita && <span className="f-selo ok">Feito</span>}
      </div>
      <div className="font-display font-bold text-[1.25rem] leading-snug mt-1">{sessao.nome}</div>
      <div className={`grid gap-1.5 mt-2 ${a ? "grid-cols-3" : "grid-cols-2"}`}>
        <Medida valor={km(sessao.distanciaKm)} rotulo="distância" />
        <Medida valor={minTexto(sessao.duracaoMin)} rotulo="tempo" />
        {a ? <Medida valor={a === b ? String(a) : `${a} a ${b}`} rotulo="esforço de 10" /> : null}
      </div>
      {comBlocos && (
        <>
          <div className="mt-2.5"><BlocosDaSessao blocos={sessao.blocos} /></div>
        </>
      )}
      <NotaDoTreino nota={sessao.nota} />
      {rodape}
    </div>
  );
}

const ESTADO = {
  feita: ["Feita", "ok"],
  atual: ["Esta semana", "info"],
  aguardando: ["Espera liberação", "atn"],
  bloqueada: ["", ""],
};

// As semanas do plano, uma por cartão. `aoAbrir` mostra o detalhe; `aoLiberar` (só o personal) abre a semana que espera.
export function SemanasDoPlano({ semanas, aoAbrir = null, aoLiberar = null, ocupado = false }) {
  return (
    <ul className="space-y-2" aria-label="Semanas do plano" data-testid="semanas-corrida">
      {semanas.map((s) => {
        const [rotulo, tom] = ESTADO[s.estado] || ESTADO.bloqueada;
        const conteudo = (
          <>
            <span className="w-9 h-9 rounded-[10px] bg-surface flex items-center justify-center font-num text-[1rem] flex-shrink-0" style={s.estado === "atual" ? { background: "rgb(var(--c-marca))", color: "rgb(var(--c-on-marca))" } : undefined} aria-hidden="true">{s.n}</span>
            <span className="flex-1 min-w-0">
              <span className={`block text-[0.9375rem] leading-snug ${s.estado === "bloqueada" ? "text-muted font-semibold" : "font-bold"}`}>{s.nome}</span>
              <span className="block text-[0.8125rem] text-muted leading-snug">{dataCurta(s.inicio)} · <b className="text-ink">{km(s.volumeKm)}</b>{s.longaoKm ? ` · longão ${km(s.longaoKm)}` : ""}</span>
            </span>
            {rotulo && <span className={`f-selo ${tom}`}>{rotulo}</span>}
            {aoAbrir && <IconChevronRight size={16} color="rgb(var(--c-muted))" />}
          </>
        );
        return (
          <li key={s.n} className={`rounded-[14px] bg-surface2 flex items-center ${s.estado === "atual" ? "border-[1.5px]" : "border border-line"}`} style={s.estado === "atual" ? { borderColor: "rgb(var(--c-marca))" } : undefined} data-testid={`semana-${s.n}`} aria-current={s.estado === "atual" ? "step" : undefined}>
            {aoAbrir ? (
              <button type="button" onClick={() => aoAbrir(s.n)} className="flex-1 min-w-0 flex items-center gap-3 px-3 py-2 min-h-[56px] text-left toque" aria-label={`Semana ${s.n}: ${s.nome}`}>{conteudo}</button>
            ) : (
              <div className="flex-1 min-w-0 flex items-center gap-3 px-3 py-2 min-h-[56px]">{conteudo}</div>
            )}
            {aoLiberar && s.estado === "aguardando" && (
              <button type="button" disabled={ocupado} onClick={() => aoLiberar(s.n)} data-testid={`liberar-${s.n}`} className="f-btn-sm f-btn-p btn-3d mr-2 min-h-[44px] justify-center disabled:opacity-50 flex-shrink-0">Liberar</button>
            )}
          </li>
        );
      })}
    </ul>
  );
}

const TIPO_SEMANA = { base: "base", construcao: "construção", alivio: "alívio", descarga: "descarga", pico: "pico", polimento: "polimento", prova: "prova" };
const COR_TIPO = { alivio: "rgb(var(--c-azul-texto))", descarga: "rgb(var(--c-azul-texto))", pico: "rgb(var(--c-laranja-texto))", polimento: "rgb(var(--c-muted))", prova: "rgb(var(--c-vermelho-texto))" };

// Volume de cada semana em colunas, com o valor sobre cada uma; toque numa semana para ler o volume e o tipo dela. `atual`: semana em que o aluno está (destaca).
export function BarrasDoPlano({ semanas, atual = null }) {
  const volumes = (semanas || []).map((s) => Number(s.volumeKm) || 0);
  if (!volumes.length || Math.max(...volumes) <= 0) return <div className="text-[0.8125rem] text-muted">Sem volume para mostrar.</div>;
  const max = Math.max(...volumes);
  return (
    <div data-testid="barras-plano">
      <GraficoBarras
        max={max}
        ticks={[max]}
        unidade=" km"
        casas={1}
        altura={88}
        descricao={`Volume por semana, em km: ${semanas.map((s) => `semana ${s.n} ${String(Number(s.volumeKm) || 0).replace(".", ",")}`).join("; ")}. Toque ou use as setas para ver cada semana.`}
        mostrarValores={semanas.length <= 8}
        inicial={atual ? Math.max(0, semanas.findIndex((s) => s.n === atual)) : null}
        tituloLeitura={(c) => c.rotuloLongo}
        colunas={semanas.map((s) => ({
          id: s.n,
          rotulo: String(s.n),
          rotuloLongo: `Semana ${s.n}${s.n === atual ? " · você está aqui" : ""}`,
          destaque: s.n === atual,
          itens: [{ rotulo: "Volume", valor: Number(s.volumeKm) || 0, cor: s.n === atual ? "rgb(var(--c-marca))" : COR_TIPO[s.tipo] || "rgb(var(--c-marca-profunda))" }],
          nota: TIPO_SEMANA[s.tipo] ? `Semana de ${TIPO_SEMANA[s.tipo]}` : null,
        }))}
      />
      <div className="text-[0.75rem] text-muted mt-1">Semana a semana, em km. Azul: alívio ou descarga · laranja: pico · vermelho: prova.</div>
    </div>
  );
}
