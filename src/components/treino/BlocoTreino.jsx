import React, { useState } from "react";
import { Contador, MetodoChip } from "./TreinoUI";
import { METODOS, nomeLimpo, unidadeDoExercicio } from "../../lib/metodos";
import { youtubeId, miniatura, embedLoop } from "../../lib/youtube";
import { suave } from "../../lib/tema";
import { IconCheck, IconPlay, IconDumbbell } from "../../icons";

const MARCA = "rgb(var(--c-marca))";
const ROTULO = { reps: "Repetições", min: "Minutos", s: "Segundos", m: "Metros" };

const kgTxt = (n) => String(Math.round(Number(n) * 100) / 100).replace(".", ",");
const quandoTxt = (iso) => {
  if (!iso) return "";
  const dias = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
  if (dias <= 0) return "hoje";
  if (dias === 1) return "ontem";
  return `há ${dias} dias`;
};

// Sugestão de carga para hoje, com o motivo: subir, manter, reduzir (pelo que o aluno marcou nos treinos) ou, com dor, avisar o personal.
const SUGESTAO = {
  subir: { texto: (kgn) => `Hoje tente ${kgn} kg`, cor: "text-greenText", fundo: "bg-greenDim" },
  manter: { texto: (kgn) => `Mantenha ${kgn} kg`, cor: "text-muted", fundo: "bg-surface" },
  reduzir: { texto: (kgn) => `Hoje use ${kgn} kg (um pouco menos)`, cor: "", fundo: "", estilo: { color: "rgb(var(--c-atencao-texto))", background: "rgba(232,162,61,0.16)" } },
  trocar: { texto: (kgn) => `Dor: vá com ${kgn} kg e avise seu personal`, cor: "", fundo: "", estilo: { color: "rgb(var(--c-vermelho-texto))", background: "rgba(229,72,77,0.14)" } },
};

function Sugestao({ sugestao, compacto }) {
  const s = SUGESTAO[sugestao.acao] || SUGESTAO.subir;
  return (
    <div className="mt-1">
      <span className={`inline-block rounded-full px-2.5 py-0.5 text-[0.75rem] font-extrabold ${s.fundo} ${s.cor}`} style={s.estilo}>{s.texto(kgTxt(sugestao.cargaSugerida))}</span>
      {!compacto && sugestao.motivo && <div className="text-[0.75rem] text-muted mt-1 leading-snug">{sugestao.motivo}</div>}
    </div>
  );
}

// Última vez de um exercício, para o aluno decidir a carga sem sair da tela: carga e repetições da mesma rodada
// no treino anterior (ou da última série feita), quando foi e a melhor carga.
export function UltimaVez({ ultima, rodada, sugestao, compacto = false }) {
  if (!ultima || !ultima.series || !ultima.series.length) return null;
  const s = ultima.series[rodada] || ultima.series[ultima.series.length - 1];
  const partes = ultima.series.map((x) => `${x.reps ?? "—"}${x.carga != null ? `×${kgTxt(x.carga)}` : ""}`).join("  ·  ");
  return (
    <div className={`rounded-xl bg-surface2 px-3 ${compacto ? "py-1.5" : "py-2"} text-[0.8125rem] leading-snug`} aria-label="Última vez neste exercício">
      <div className="flex items-baseline justify-between gap-2">
        <span className="font-extrabold text-greenText">
          Última vez{ultima.quando ? ` · ${quandoTxt(ultima.quando)}` : ""}
        </span>
        {ultima.melhor && <span className="text-[0.75rem] font-bold text-muted">melhor {kgTxt(ultima.melhor.carga)} kg</span>}
      </div>
      {s && s.carga != null && (
        <div className="font-bold mt-0.5">
          {kgTxt(s.carga)} kg <span className="text-muted font-semibold">× {s.reps ?? "—"} (série {(s.serie ?? rodada) + 1})</span>
        </div>
      )}
      {!compacto && <div className="text-muted text-[0.75rem] mt-0.5">{partes}</div>}
      {sugestao && <Sugestao sugestao={sugestao} compacto={compacto} />}
    </div>
  );
}

// Tela de bloco: bi-set, super-set, tri-set, circuito e parecidos. Todos os exercícios do bloco ficam na tela, na
// ordem em que serão feitos, cada um com vídeo, o que fazer nesta rodada e a última carga. O aluno marca um por vez
// e a tela avança sozinha; para ver ou antecipar outro exercício basta tocar nele.
export default function BlocoTreino({ bloco, indice, total, rodada, ativoId, onAtivar, serieFeita, encerrado, valores, onAjustar, ultimas, sugestoes, onMetodo, tempo }) {
  const [tocandoId, setTocandoId] = useState(null); // um vídeo por vez toca dentro do próprio cartão
  const m = METODOS[bloco.metodo];
  const rodadas = bloco.rodadas;
  const feitasTotal = bloco.itens.reduce((t, e) => t + (e.series || []).filter((_, i) => serieFeita(e, i)).length, 0);
  const seriesTotal = bloco.itens.reduce((t, e) => t + (e.series || []).length, 0);
  const pct = seriesTotal ? (feitasTotal / seriesTotal) * 100 : 0;
  const n = bloco.itens.length;
  // A tela se divide pela quantidade: 2 = metade e metade, 3 = três faixas, 4 ou mais = grade de 2 colunas.
  const razao = n === 2 ? "16 / 9" : n === 3 ? "21 / 9" : "4 / 3";
  const itemAtivo = bloco.itens.find((e) => e.id === ativoId && !encerrado(e)) || null;
  const unAtivo = itemAtivo ? unidadeDoExercicio(itemAtivo.nome) : unidadeDoExercicio("");
  const vAtivo = (itemAtivo && valores[itemAtivo.id]) || {};

  // Contadores, última vez e recado do exercício da vez. Até 3 exercícios ficam dentro do próprio card; com 4 ou mais,
  // os cards ficam em grade de 2 colunas e o painel vem logo abaixo.
  const painel = (classe) =>
    itemAtivo && !serieFeita(itemAtivo, rodada) && (itemAtivo.series || [])[rodada] ? (
      <div className={classe} aria-label={`Registrar ${nomeLimpo(itemAtivo.nome)}`}>
        {(itemAtivo.faixa || itemAtivo.rir != null) && (
          <div className="mb-2 text-[0.8125rem] font-extrabold" style={{ color: "rgb(var(--c-marca-texto))" }}>
            {itemAtivo.faixa ? `Meta: ${itemAtivo.faixa[0] === itemAtivo.faixa[1] ? itemAtivo.faixa[0] : `${itemAtivo.faixa[0]}–${itemAtivo.faixa[1]}`} repetições` : ""}
            {itemAtivo.faixa && itemAtivo.rir != null ? " · " : ""}
            {itemAtivo.rir != null ? (itemAtivo.rir === 0 ? "até a falha" : `deixe ${itemAtivo.rir} na reserva`) : ""}
          </div>
        )}
        {ultimas?.[itemAtivo.nome] && <div className="mb-3"><UltimaVez ultima={ultimas[itemAtivo.nome]} rodada={rodada} sugestao={sugestoes?.[itemAtivo.nome]} compacto /></div>}
        <div className="flex gap-3">
          <Contador compacto rotulo={ROTULO[unAtivo.chave]} valor={vAtivo.reps} unidade={unAtivo.curto} onMenos={onAjustar(itemAtivo.id, "reps", -1, unAtivo.passo, 1)} onMais={onAjustar(itemAtivo.id, "reps", 1, unAtivo.passo, 1)} />
          {!unAtivo.sem_carga && <Contador compacto rotulo="Carga" valor={vAtivo.carga} unidade="kg" placeholder="0" onMenos={onAjustar(itemAtivo.id, "carga", -1, 2.5, 0)} onMais={onAjustar(itemAtivo.id, "carga", 1, 2.5, 0)} />}
        </div>
        {itemAtivo.obs && (
          <div className="mt-3 rounded-2xl bg-surface2 px-3.5 py-2.5 text-[0.8125rem] leading-relaxed">
            <span className="font-extrabold text-greenText">Recado do treinador: </span>
            {itemAtivo.obs}
          </div>
        )}
      </div>
    ) : null;
  const dentro = n <= 3;

  return (
    <>
      <div className="mt-4 rounded-[26px] border p-4 relative overflow-hidden" style={{ borderColor: suave(MARCA, 45), background: `linear-gradient(150deg, ${suave(MARCA, 16)}, rgb(var(--c-surface)) 62%)`, boxShadow: `0 18px 44px -28px ${MARCA}` }}>
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2 text-[0.6875rem] font-extrabold tracking-[0.14em] uppercase" style={{ color: "rgb(var(--c-marca-texto))" }}>
            <span className="ponto-ao-vivo" /> {m?.nome || "Bloco"} · {n} exercícios · bloco {indice} de {total}
          </span>
          <span className="font-num text-[0.9375rem] text-muted" aria-label="Tempo de treino">{tempo}</span>
        </div>
        <h1 className="font-display font-bold text-[1.625rem] leading-tight mt-2">
          Rodada {Math.min(rodada + 1, rodadas)} de {rodadas}
        </h1>
        <div className="text-[0.8125rem] text-muted mt-1 leading-relaxed">
          {m?.resumo || `${bloco.itens.length} exercícios em sequência.`}
        </div>
        <div className="flex items-center gap-2 mt-3">
          <MetodoChip chave={bloco.metodo} onClick={() => onMetodo(bloco.metodo)} />
          <span className="text-[0.75rem] font-bold text-muted">{feitasTotal}/{seriesTotal} séries</span>
        </div>
        <div className="mt-3 h-2 rounded-full bg-surface2 overflow-hidden" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100} aria-label="Progresso do bloco">
          <div className="h-full rounded-full bg-green transition-all duration-300" style={{ width: `${pct}%` }} />
        </div>
      </div>

      <ol className={`mt-3 grid gap-2.5 ${n >= 4 ? "grid-cols-2" : "grid-cols-1"}`} aria-label="Exercícios do bloco, na ordem">
        {bloco.itens.map((e, k) => {
          const fechado = encerrado(e);
          const serie = (e.series || [])[rodada];
          const feitoAgora = serieFeita(e, rodada);
          const ativo = e.id === ativoId && !fechado;
          const un = unidadeDoExercicio(e.nome);
          const vid = youtubeId(e.videoUrl);
          const prescrito = serie ? `${serie.reps ?? "—"} ${un.curto}${serie.carga ? ` · ${serie.carga} kg` : ""}` : "sem série nesta rodada";
          const ultima = ultimas?.[e.nome];
          const ult = ultima?.series ? ultima.series[rodada] || ultima.series[ultima.series.length - 1] : null;
          const tocando = tocandoId === e.id && vid;
          const podeEscolher = !fechado && !feitoAgora;
          return (
            <li key={e.id} className={`rounded-[20px] border-2 overflow-hidden ${ativo ? "bg-surface shadow-card" : "bg-surface2/60"} ${fechado ? "opacity-60" : ""}`} style={{ borderColor: ativo ? MARCA : "rgb(var(--c-line))" }} aria-current={ativo ? "step" : undefined}>
              <div className="relative bg-black" style={{ aspectRatio: razao }}>
                {tocando ? (
                  <iframe className="absolute inset-0 w-full h-full" src={embedLoop(vid)} title={`Vídeo: ${nomeLimpo(e.nome)}`} allow="accelerometer; autoplay; encrypted-media; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
                ) : vid ? (
                  <button onClick={() => { setTocandoId(e.id); if (podeEscolher) onAtivar(e.id); }} aria-label={`Assistir ao vídeo: ${nomeLimpo(e.nome)}`} className="absolute inset-0 w-full h-full">
                    <img src={miniatura(vid)} alt="" loading="lazy" className="w-full h-full object-cover opacity-90" />
                    <span className="absolute inset-0 flex items-center justify-center bg-black/25">
                      <span className="w-11 h-11 rounded-full bg-green text-onGreen flex items-center justify-center shadow-glow">
                        <IconPlay size={18} color="rgb(var(--c-on-marca))" filled />
                      </span>
                    </span>
                  </button>
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center bg-surface2 text-muted">
                    <IconDumbbell size={26} />
                  </div>
                )}
                <span className={`absolute top-2 left-2 w-8 h-8 rounded-full flex items-center justify-center text-[0.875rem] font-extrabold pointer-events-none ${feitoAgora || fechado || ativo ? "bg-green text-onGreen" : "bg-black/60 text-white"}`}>
                  {feitoAgora || fechado ? <IconCheck size={15} color="rgb(var(--c-on-marca))" /> : String.fromCharCode(65 + k)}
                </span>
              </div>
              <button onClick={() => podeEscolher && onAtivar(e.id)} disabled={!podeEscolher} className="block w-full text-left px-3 py-2.5 min-h-[44px]">
                <span className="block font-bold text-[0.875rem] leading-tight">{nomeLimpo(e.nome)}</span>
                <span className="block text-[0.75rem] text-muted mt-0.5">{fechado ? "Exercício encerrado" : feitoAgora ? `Feito: ${feitoAgora.reps ?? "—"} ${un.curto}${feitoAgora.carga ? ` · ${kgTxt(feitoAgora.carga)} kg` : ""}` : prescrito}</span>
                {!fechado && !feitoAgora && ult && ult.carga != null && (
                  <span className="block text-[0.75rem] font-bold mt-1" style={{ color: "rgb(var(--c-marca-texto))" }}>
                    Última vez: {kgTxt(ult.carga)} kg × {ult.reps ?? "—"}
                  </span>
                )}
                <span className="flex items-center gap-1 mt-2" aria-label="Rodadas deste exercício">
                  {(e.series || []).map((_, i) => (
                    <span key={i} className={`h-1.5 flex-1 rounded-full ${serieFeita(e, i) ? "bg-green" : i === rodada && !fechado ? "bg-green/40" : "bg-line"}`} />
                  ))}
                </span>
              </button>
              {dentro && ativo && painel("px-3 pb-3 -mt-1")}
            </li>
          );
        })}
      </ol>

      {!dentro && painel("mt-3 rounded-[22px] border-2 p-3.5 bg-surface shadow-card border-green")}
    </>
  );
}
