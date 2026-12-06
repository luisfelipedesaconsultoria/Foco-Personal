import React, { useState } from "react";
import { Sheet } from "../ui";
import VideoExercicio from "../VideoExercicio";
import { Contador, MetodoChip } from "./TreinoUI";
import { METODOS, nomeLimpo, unidadeDoExercicio } from "../../lib/metodos";
import { youtubeId, miniatura } from "../../lib/youtube";
import { suave } from "../../lib/tema";
import { IconCheck, IconPlay } from "../../icons";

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
      {sugestao && <div className="mt-1 inline-block rounded-full px-2.5 py-0.5 text-[0.75rem] font-extrabold bg-greenDim text-greenText">Hoje tente {kgTxt(sugestao.cargaSugerida)} kg</div>}
    </div>
  );
}

// Tela de bloco: bi-set, super-set, tri-set, circuito e parecidos. Todos os exercícios do bloco ficam na tela, na
// ordem em que serão feitos, cada um com vídeo, o que fazer nesta rodada e a última carga. O aluno marca um por vez
// e a tela avança sozinha; para ver ou antecipar outro exercício basta tocar nele.
export default function BlocoTreino({ bloco, indice, total, rodada, ativoId, onAtivar, serieFeita, encerrado, valores, onAjustar, ultimas, sugestoes, onMetodo, tempo }) {
  const [verVideo, setVerVideo] = useState(null);
  const m = METODOS[bloco.metodo];
  const rodadas = bloco.rodadas;
  const feitasTotal = bloco.itens.reduce((t, e) => t + (e.series || []).filter((_, i) => serieFeita(e, i)).length, 0);
  const seriesTotal = bloco.itens.reduce((t, e) => t + (e.series || []).length, 0);
  const pct = seriesTotal ? (feitasTotal / seriesTotal) * 100 : 0;
  const exVideo = bloco.itens.find((e) => e.id === verVideo);

  return (
    <>
      <div className="mt-4 rounded-[26px] border p-4 relative overflow-hidden" style={{ borderColor: suave(MARCA, 45), background: `linear-gradient(150deg, ${suave(MARCA, 16)}, rgb(var(--c-surface)) 62%)`, boxShadow: `0 18px 44px -28px ${MARCA}` }}>
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2 text-[0.6875rem] font-extrabold tracking-[0.14em] uppercase" style={{ color: "rgb(var(--c-marca-texto))" }}>
            <span className="ponto-ao-vivo" /> {m?.nome || "Bloco"} · bloco {indice} de {total}
          </span>
          <span className="font-num text-[0.9375rem] text-muted" aria-label="Tempo de treino">{tempo}</span>
        </div>
        <h1 className="font-display font-bold text-[1.625rem] leading-tight mt-2">
          Rodada {Math.min(rodada + 1, rodadas)} de {rodadas}
        </h1>
        <div className="text-[0.8125rem] text-muted mt-1 leading-relaxed">
          {bloco.itens.length} exercícios em sequência. {m?.resumo}
        </div>
        <div className="flex items-center gap-2 mt-3">
          <MetodoChip chave={bloco.metodo} onClick={() => onMetodo(bloco.metodo)} />
          <span className="text-[0.75rem] font-bold text-muted">{feitasTotal}/{seriesTotal} séries</span>
        </div>
        <div className="mt-3 h-2 rounded-full bg-surface2 overflow-hidden" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100} aria-label="Progresso do bloco">
          <div className="h-full rounded-full bg-green transition-all duration-300" style={{ width: `${pct}%` }} />
        </div>
      </div>

      <ol className="mt-3 space-y-2.5" aria-label="Exercícios do bloco, na ordem">
        {bloco.itens.map((e, n) => {
          const fechado = encerrado(e);
          const serie = (e.series || [])[rodada];
          const feitoAgora = serieFeita(e, rodada);
          const ativo = e.id === ativoId && !fechado;
          const un = unidadeDoExercicio(e.nome);
          const vid = youtubeId(e.videoUrl);
          const v = valores[e.id] || {};
          const prescrito = serie ? `${serie.reps ?? "—"} ${un.curto}${serie.carga ? ` · ${serie.carga} kg` : ""}` : "sem série nesta rodada";
          const ultima = ultimas?.[e.nome];
          return (
            <li key={e.id} className={`rounded-[22px] border-2 p-3 ${ativo ? "bg-surface shadow-card" : "bg-surface2/60"}`} style={{ borderColor: ativo ? MARCA : "rgb(var(--c-line))" }} aria-current={ativo ? "step" : undefined}>
              <div className="flex items-center gap-3">
                <span className={`w-9 h-9 rounded-full flex items-center justify-center text-[0.9375rem] font-extrabold flex-shrink-0 ${feitoAgora || fechado ? "bg-green text-onGreen" : ativo ? "bg-green text-onGreen" : "bg-surface text-muted"}`}>
                  {feitoAgora || fechado ? <IconCheck size={16} color="rgb(var(--c-on-marca))" /> : String.fromCharCode(65 + n)}
                </span>
                <button onClick={() => !fechado && onAtivar(e.id)} disabled={fechado} className="flex-1 min-w-0 text-left min-h-[44px]">
                  <span className="block font-bold text-[0.9375rem] leading-tight truncate">{nomeLimpo(e.nome)}</span>
                  <span className="block text-[0.8125rem] text-muted truncate">{fechado ? "Exercício encerrado" : feitoAgora ? `Feito: ${feitoAgora.reps ?? "—"} ${un.curto}${feitoAgora.carga ? ` · ${kgTxt(feitoAgora.carga)} kg` : ""}` : prescrito}</span>
                </button>
                {vid && (
                  <button onClick={() => setVerVideo(e.id)} aria-label={`Ver vídeo de ${nomeLimpo(e.nome)}`} className="relative w-[68px] h-[52px] rounded-xl overflow-hidden bg-surface2 flex-shrink-0">
                    <img src={miniatura(vid)} alt="" loading="lazy" className="w-full h-full object-cover" />
                    <span className="absolute inset-0 flex items-center justify-center bg-black/30">
                      <IconPlay size={16} color="#fff" filled />
                    </span>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1.5 mt-2 pl-12" aria-label="Rodadas deste exercício">
                {(e.series || []).map((_, i) => (
                  <span key={i} className={`h-1.5 flex-1 rounded-full ${serieFeita(e, i) ? "bg-green" : i === rodada && !fechado ? "bg-green/40" : "bg-line"}`} />
                ))}
              </div>

              {!fechado && !feitoAgora && ultima && (
                <div className="mt-2 pl-12">
                  <UltimaVez ultima={ultima} rodada={rodada} sugestao={sugestoes?.[e.nome]} compacto={!ativo} />
                </div>
              )}

              {ativo && !feitoAgora && serie && (
                <div className="flex gap-3 mt-3 pl-1">
                  <Contador compacto rotulo={ROTULO[un.chave]} valor={v.reps} unidade={un.curto} onMenos={onAjustar(e.id, "reps", -1, un.passo, 1)} onMais={onAjustar(e.id, "reps", 1, un.passo, 1)} />
                  {!un.sem_carga && <Contador compacto rotulo="Carga" valor={v.carga} unidade="kg" placeholder="0" onMenos={onAjustar(e.id, "carga", -1, 2.5, 0)} onMais={onAjustar(e.id, "carga", 1, 2.5, 0)} />}
                </div>
              )}
              {ativo && e.obs && (
                <div className="mt-3 rounded-2xl bg-surface2 px-3.5 py-2.5 text-[0.8125rem] leading-relaxed">
                  <span className="font-extrabold text-greenText">Recado do treinador: </span>
                  {e.obs}
                </div>
              )}
            </li>
          );
        })}
      </ol>

      {exVideo && (
        <Sheet title={nomeLimpo(exVideo.nome)} onClose={() => setVerVideo(null)}>
          <VideoExercicio url={exVideo.videoUrl} titulo={exVideo.nome} autoplay />
          {exVideo.dica && <p className="text-[0.875rem] text-muted leading-relaxed mt-3">{exVideo.dica}</p>}
        </Sheet>
      )}
    </>
  );
}
