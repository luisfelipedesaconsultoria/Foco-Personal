import React, { useState } from "react";
import { Badge, inputCls } from "../ui";

const TIPOS = {
  base: { rotulo: "Adaptação", cor: "rgb(var(--c-azul-texto))", fundo: "rgba(95,168,255,0.16)" },
  progressao: { rotulo: "Progressão", cor: "rgb(var(--c-sucesso-texto))", fundo: "rgba(46,158,106,0.16)" },
  pico: { rotulo: "Pico", cor: "rgb(var(--c-laranja-texto))", fundo: "rgba(232,116,45,0.16)" },
  leve: { rotulo: "Semana leve", cor: "rgb(var(--c-muted))", fundo: "rgba(124,135,148,0.2)" },
};

const RIR = [
  [0, "Até a falha"],
  [1, "1 na reserva"],
  [2, "2 na reserva"],
  [3, "3 na reserva"],
  [4, "4 na reserva"],
  [5, "5 na reserva"],
];

const serieTxt = (n) => (n === 0 ? "igual ao treino" : n > 0 ? `+${n} ${n === 1 ? "série" : "séries"}` : `${n} ${n === -1 ? "série" : "séries"}`.replace("-", "−"));
const limitar = (n, a, b) => Math.min(b, Math.max(a, n));

// Duas caixas (mín e máx) de repetições. Mantém mín ≤ máx.
function Faixa({ rotulo, valor, onChange, aria }) {
  const [min, max] = valor || ["", ""];
  const num = "w-[3.25rem] bg-surface2 border-2 border-line rounded-xl px-1 py-2 text-ink text-[0.9375rem] font-bold outline-none focus:border-green text-center";
  const mudar = (i, txt) => {
    const n = txt === "" ? null : limitar(parseInt(txt, 10) || 1, 1, 60);
    const novo = [min === "" ? null : min, max === "" ? null : max];
    novo[i] = n;
    if (novo[0] != null && novo[1] != null && novo[0] > novo[1]) novo[i === 0 ? 1 : 0] = n;
    onChange(novo[0] == null || novo[1] == null ? valor : novo);
  };
  return (
    <div>
      <div className="text-[0.6875rem] font-extrabold tracking-wider uppercase text-muted mb-1">{rotulo}</div>
      <div className="flex items-center gap-1.5">
        <input type="number" inputMode="numeric" className={num} aria-label={`${aria} mínimo`} value={min} onChange={(e) => mudar(0, e.target.value)} />
        <span className="text-muted font-bold">a</span>
        <input type="number" inputMode="numeric" className={num} aria-label={`${aria} máximo`} value={max} onChange={(e) => mudar(1, e.target.value)} />
      </div>
    </div>
  );
}

function Campos({ valor, onChange, aria, comAcessorios = true }) {
  const serie = valor.series || 0;
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <Faixa rotulo="Repetições" valor={valor.reps} onChange={(reps) => onChange({ reps })} aria={`${aria} repetições`} />
        <div>
          <div className="text-[0.6875rem] font-extrabold tracking-wider uppercase text-muted mb-1">Séries</div>
          <div className="flex items-center gap-1.5">
            <button type="button" aria-label={`${aria} menos uma série`} onClick={() => onChange({ series: limitar(serie - 1, -3, 4) })} className="w-10 h-10 rounded-xl bg-surface2 font-extrabold text-[1.125rem] toque">−</button>
            <div className="flex-1 text-center text-[0.75rem] font-bold leading-tight" aria-label={`${aria} séries`}>{serieTxt(serie)}</div>
            <button type="button" aria-label={`${aria} mais uma série`} onClick={() => onChange({ series: limitar(serie + 1, -3, 4) })} className="w-10 h-10 rounded-xl bg-surface2 font-extrabold text-[1.125rem] toque">+</button>
          </div>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 items-end">
        <div>
          <div className="text-[0.6875rem] font-extrabold tracking-wider uppercase text-muted mb-1">Esforço</div>
          <select className={`${inputCls} !py-2 !text-[0.8125rem]`} aria-label={`${aria} esforço`} value={valor.rir ?? ""} onChange={(e) => onChange({ rir: e.target.value === "" ? null : parseInt(e.target.value, 10) })}>
            <option value="">Livre</option>
            {RIR.map(([v, r]) => (
              <option key={v} value={v}>{r}</option>
            ))}
          </select>
        </div>
        {comAcessorios && <Faixa rotulo="Acessórios" valor={valor.repsAcc || valor.reps} onChange={(repsAcc) => onChange({ repsAcc })} aria={`${aria} acessórios`} />}
      </div>
    </div>
  );
}

const NOME_DIA = ["Treino 1", "Treino 2", "Treino 3", "Treino 4", "Treino 5", "Treino 6", "Treino 7"];

// Grade de semanas editável: cada semana ajusta séries, repetições e esforço do treino-base.
// Os principais (dois primeiros exercícios de cada treino) usam "Repetições"; o resto usa "Acessórios".
export default function GradeSemanas({ semanas, onChange }) {
  const [aberta, setAberta] = useState(0);
  const mudar = (i, patch) => onChange(semanas.map((s, k) => (k === i ? { ...s, ...patch } : s)));
  const mudarDia = (i, d, patch) => mudar(i, { dias: semanas[i].dias.map((x, k) => (k === d ? { ...x, ...patch } : x)) });
  return (
    <div className="space-y-2" role="list" aria-label="Semanas do ciclo">
      {semanas.map((s, i) => {
        const t = TIPOS[s.tipo] || TIPOS.progressao;
        const ab = aberta === i;
        const resumo = s.dias?.length ? "varia por treino" : `${s.reps ? `${s.reps[0]}–${s.reps[1]} reps` : "reps livres"}${s.rir != null ? ` · ${s.rir} na reserva` : ""} · ${serieTxt(s.series || 0)}`;
        return (
          <div key={i} role="listitem" className="rounded-[14px] border border-line bg-surface overflow-hidden" style={ab ? { borderColor: "rgb(var(--c-marca) / 0.5)" } : undefined}>
            <button type="button" onClick={() => setAberta(ab ? -1 : i)} aria-expanded={ab} aria-label={`Semana ${i + 1}: ${s.nome}`} className="w-full text-left px-3.5 py-3 flex items-center gap-3 toque">
              <span className="font-num text-[0.8125rem] font-extrabold text-muted w-8">S{i + 1}</span>
              <span className="min-w-0 flex-1">
                <span className="block font-bold text-[0.8125rem] leading-snug break-words">{s.nome}</span>
                <span className="block text-[0.75rem] text-muted truncate">{resumo}</span>
              </span>
              <Badge color={t.cor} bg={t.fundo}>{t.rotulo}</Badge>
            </button>
            {ab && (
              <div className="px-3.5 pb-3.5 pt-1 space-y-3 border-t border-line/60">
                <div className="grid grid-cols-[1fr_auto] gap-2 items-end pt-2">
                  <input className={`${inputCls} !py-2 !text-[0.8125rem]`} aria-label={`Nome da semana ${i + 1}`} value={s.nome} maxLength={40} onChange={(e) => mudar(i, { nome: e.target.value })} />
                  <select className={`${inputCls} !py-2 !text-[0.8125rem] !w-auto`} aria-label={`Tipo da semana ${i + 1}`} value={s.tipo} onChange={(e) => mudar(i, { tipo: e.target.value })}>
                    {Object.entries(TIPOS).map(([k, v]) => (
                      <option key={k} value={k}>{v.rotulo}</option>
                    ))}
                  </select>
                </div>
                {s.dias?.length ? (
                  <div className="space-y-3">
                    <div className="text-[0.75rem] text-muted leading-relaxed">Cada treino do programa tem a sua intensidade, na ordem em que aparecem.</div>
                    {s.dias.map((d, k) => (
                      <div key={k} className="rounded-xl bg-surface2/60 p-3">
                        <div className="text-[0.75rem] font-extrabold mb-2">{NOME_DIA[k]} {k === 0 ? "· pesado" : k === 1 ? "· médio" : k === 2 ? "· leve" : ""}</div>
                        <Campos valor={d} onChange={(p) => mudarDia(i, k, p)} aria={`Semana ${i + 1} treino ${k + 1}`} />
                      </div>
                    ))}
                  </div>
                ) : (
                  <Campos valor={s} onChange={(p) => mudar(i, p)} aria={`Semana ${i + 1}`} />
                )}
                <input className={`${inputCls} !py-2 !text-[0.8125rem]`} placeholder="Recado para o aluno nesta semana (opcional)" aria-label={`Recado da semana ${i + 1}`} value={s.nota || ""} maxLength={160} onChange={(e) => mudar(i, { nota: e.target.value || null })} />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
