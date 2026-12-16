import React, { useMemo, useState } from "react";
import { useHistoricoTreino, useRegistrarTestes, useTreinoAtribuido } from "../../hooks/useData";
import { useToast } from "../Toast";
import { Card, OutlineButton, PrimaryButton, Spinner, inputCls } from "../ui";
import { nomeLimpo } from "../../lib/metodos";
import { IconCheck } from "../../icons";

// Testes de carga (atendimento presencial): exercícios-base para comparar o aluno com ele mesmo ao longo dos períodos.
// O personal marca os exercícios, lança carga e repetições (já vêm preenchidas com a última vez) e dá uma nota de execução.
// Tudo vai para o mesmo banco das cargas: aparece em "última vez", recordes e nos relatórios.

// Exercícios-base sugeridos (nomes iguais aos da biblioteca, para o histórico e o vídeo continuarem ligados).
export const TESTES_BASE = [
  "Agachamento livre",
  "Supino reto com barra",
  "Levantamento terra",
  "Remada curvada com barra",
  "Desenvolvimento com halteres",
  "Leg press 45°",
  "Puxada frontal",
  "Barra fixa",
];

const kg = (n) => String(Math.round(Number(n) * 100) / 100).replace(".", ",");
const numero = (v) => {
  const n = Number(String(v).replace(",", "."));
  return Number.isFinite(n) ? n : null;
};
const NOTAS = ["Fraca", "Regular", "Boa", "Muito boa", "Ótima"];

// 1RM estimado (Epley) só vale para até 12 repetições.
const umRM = (carga, reps) => (carga > 0 && reps >= 1 && reps <= 12 ? carga * (1 + reps / 30) : 0);

function CartaoTeste({ nome, ultima, dados, onChange, onRemover }) {
  const series = dados.series;
  const mudarSerie = (i, campo, v) => onChange({ ...dados, series: series.map((s, j) => (j === i ? { ...s, [campo]: v } : s)) });
  const repetir = () => onChange({ ...dados, series: [...series, { ...series[series.length - 1] }] });
  const tirar = (i) => onChange({ ...dados, series: series.filter((_, j) => j !== i) });
  const melhor = series.map((s) => umRM(numero(s.carga), numero(s.reps))).reduce((m, v) => Math.max(m, v), 0);
  const antes = ultima && ultima.series ? ultima.series.map((s) => umRM(Number(s.carga), Number(s.reps))).reduce((m, v) => Math.max(m, v), 0) : 0;
  const delta = melhor && antes ? Math.round(((melhor - antes) / antes) * 1000) / 10 : null;
  return (
    <Card className="!p-3.5" data-testid={`teste-${nome}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="font-bold text-[0.9375rem] break-words">{nomeLimpo(nome)}</div>
          {ultima && ultima.series?.length ? (
            <div className="text-[0.75rem] text-muted mt-0.5">
              Última vez: {kg(ultima.series[0].carga ?? 0)} kg × {ultima.series[0].reps ?? "—"}
              {ultima.melhor ? ` · melhor ${kg(ultima.melhor.carga)} kg` : ""}
            </div>
          ) : (
            <div className="text-[0.75rem] text-muted mt-0.5">Primeiro registro: serve de ponto de partida.</div>
          )}
        </div>
        <button type="button" onClick={onRemover} aria-label={`Tirar ${nomeLimpo(nome)}`} className="min-h-[44px] px-2 text-[0.75rem] font-bold text-muted flex-shrink-0">
          Tirar
        </button>
      </div>

      <div className="mt-2.5 space-y-2">
        {series.map((s, i) => (
          <div key={i} className="flex items-center gap-2">
            <span className="w-6 text-[0.75rem] font-extrabold text-muted text-center">{i + 1}</span>
            <input className={`${inputCls} !mt-0 text-center`} inputMode="decimal" placeholder="kg" aria-label={`Carga da série ${i + 1}`} value={s.carga} onChange={(e) => mudarSerie(i, "carga", e.target.value)} />
            <span className="text-muted text-[0.8125rem]">kg ×</span>
            <input className={`${inputCls} !mt-0 text-center`} inputMode="numeric" placeholder="reps" aria-label={`Repetições da série ${i + 1}`} value={s.reps} onChange={(e) => mudarSerie(i, "reps", e.target.value)} />
            {series.length > 1 && (
              <button type="button" onClick={() => tirar(i)} aria-label={`Tirar a série ${i + 1}`} className="min-w-[36px] min-h-[44px] text-muted text-[1.125rem] leading-none">
                ×
              </button>
            )}
          </div>
        ))}
        <button type="button" onClick={repetir} className="min-h-[44px] text-[0.8125rem] font-bold text-greenText">
          + Repetir a série
        </button>
      </div>

      {delta !== null && (
        <div className={`text-[0.75rem] font-bold mb-2 ${delta > 0 ? "text-greenText" : delta < 0 ? "text-coral" : "text-muted"}`}>
          {delta === 0 ? "Igual à última vez" : `${delta > 0 ? "+" : "−"}${String(Math.abs(delta)).replace(".", ",")}% de força estimada vs. a última vez`}
        </div>
      )}

      <div className="f-lab">Execução</div>
      <div className="f-esc" role="radiogroup" aria-label={`Execução de ${nomeLimpo(nome)}`}>
        {NOTAS.map((n, i) => (
          <button key={n} type="button" role="radio" aria-checked={dados.execucao === i + 1} aria-label={`${i + 1} · ${n}`} onClick={() => onChange({ ...dados, execucao: dados.execucao === i + 1 ? null : i + 1 })}>
            {i + 1}
          </button>
        ))}
      </div>
      <input className={`${inputCls} mt-2.5`} placeholder="Observação (opcional): ex. amplitude, ritmo, compensação" aria-label="Observação do teste" maxLength={200} value={dados.comentario} onChange={(e) => onChange({ ...dados, comentario: e.target.value })} />
    </Card>
  );
}

export default function TestesDeCarga({ aluno, onSalvo }) {
  const toast = useToast();
  const registrar = useRegistrarTestes();
  const { data: historico } = useHistoricoTreino();
  const { data: treino } = useTreinoAtribuido();
  const [marcados, setMarcados] = useState([]); // nomes, na ordem em que foram marcados
  const [dados, setDados] = useState({}); // nome -> { series: [{ carga, reps }], execucao, comentario }
  const [outro, setOutro] = useState("");
  const [observacao, setObservacao] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [feito, setFeito] = useState(null);

  const ultimas = historico?.ultimas || {};
  const doPrograma = useMemo(() => {
    const nomes = [];
    for (const d of treino?.programa?.dias || []) for (const e of d.exercicios || []) if (e.nome && !nomes.includes(e.nome) && !TESTES_BASE.includes(e.nome)) nomes.push(e.nome);
    for (const e of treino?.treinoHoje?.exercicios || []) if (e.nome && !nomes.includes(e.nome) && !TESTES_BASE.includes(e.nome)) nomes.push(e.nome);
    return nomes.slice(0, 10);
  }, [treino]);

  const comecar = (nome) => {
    const u = ultimas[nome];
    const s = u?.series?.[0];
    return { series: [{ carga: s && s.carga != null ? kg(s.carga) : "", reps: s && s.reps != null ? String(s.reps) : "" }], execucao: null, comentario: "" };
  };
  const alternar = (nome) => {
    if (marcados.includes(nome)) {
      setMarcados((m) => m.filter((n) => n !== nome));
      return;
    }
    setMarcados((m) => [...m, nome]);
    setDados((d) => (d[nome] ? d : { ...d, [nome]: comecar(nome) }));
  };
  const adicionarOutro = () => {
    const nome = outro.trim().slice(0, 120);
    if (!nome) return;
    if (!marcados.includes(nome)) alternar(nome);
    setOutro("");
  };

  const validos = marcados.filter((n) => (dados[n]?.series || []).some((s) => numero(s.reps) >= 1 && numero(s.carga) !== null && numero(s.carga) >= 0));
  const salvar = async () => {
    setSalvando(true);
    try {
      const exercicios = validos.map((n) => ({
        nome: n,
        series: dados[n].series.filter((s) => numero(s.reps) >= 1 && numero(s.carga) !== null && numero(s.carga) >= 0).map((s) => ({ carga: numero(s.carga), reps: Math.round(numero(s.reps)) })),
        execucao: dados[n].execucao || undefined,
        comentario: dados[n].comentario.trim() || undefined,
      }));
      await registrar({ exercicios, observacao: observacao.trim() || undefined });
      setFeito(validos.length);
      toast("Testes registrados no histórico do aluno.", "ok");
      onSalvo && onSalvo();
    } catch (err) {
      toast(err.message || "Não foi possível registrar os testes.");
    } finally {
      setSalvando(false);
    }
  };

  if (feito !== null) {
    return (
      <Card className="text-center !p-6" data-testid="testes-salvos">
        <div className="w-12 h-12 rounded-[14px] bg-greenDim text-greenText mx-auto flex items-center justify-center">
          <IconCheck size={22} />
        </div>
        <div className="font-bold text-[1.0625rem] mt-3">{feito} {feito === 1 ? "teste registrado" : "testes registrados"}</div>
        <div className="text-[0.8125rem] text-muted mt-1 leading-relaxed">As cargas entram na progressão de {String(aluno.nome).split(" ")[0]} e aparecem nos relatórios e na evolução.</div>
        <PrimaryButton onClick={() => { setFeito(null); setMarcados([]); setDados({}); setObservacao(""); }}>Registrar outros testes</PrimaryButton>
      </Card>
    );
  }

  const Chip = ({ nome }) => (
    <button type="button" role="checkbox" aria-checked={marcados.includes(nome)} onClick={() => alternar(nome)} data-testid={`teste-escolher-${nome}`} className={`f-tecla ${marcados.includes(nome) ? "on" : ""}`}>
      {nomeLimpo(nome)}
    </button>
  );

  return (
    <div data-testid="testes-de-carga">
      <div className="font-extrabold text-[1.0625rem]">Quais testes fazer hoje?</div>
      <div className="text-[0.8125rem] text-muted mt-1 leading-relaxed">Exercícios-base para comparar {String(aluno.nome).split(" ")[0]} com ele mesmo ao longo dos meses. Toque nos que fizer; a carga da última vez já vem preenchida.</div>

      <div className="f-lab mt-4">Exercícios-base</div>
      <div className="flex flex-wrap gap-1.5">
        {TESTES_BASE.map((n) => (
          <Chip key={n} nome={n} />
        ))}
      </div>
      {doPrograma.length > 0 && (
        <>
          <div className="f-lab mt-4">Do programa dele</div>
          <div className="flex flex-wrap gap-1.5">
            {doPrograma.map((n) => (
              <Chip key={n} nome={n} />
            ))}
          </div>
        </>
      )}
      <div className="flex gap-2 mt-3">
        <input className={`${inputCls} !mt-0`} placeholder="Outro exercício" aria-label="Outro exercício para testar" maxLength={120} value={outro} onChange={(e) => setOutro(e.target.value)} onKeyDown={(e) => e.key === "Enter" && adicionarOutro()} />
        <OutlineButton onClick={adicionarOutro} className="!w-auto !mt-0 px-4">Incluir</OutlineButton>
      </div>

      {marcados.length > 0 && (
        <div className="space-y-3 mt-5">
          {marcados.map((n) => (
            <CartaoTeste key={n} nome={n} ultima={ultimas[n]} dados={dados[n] || comecar(n)} onChange={(v) => setDados((d) => ({ ...d, [n]: v }))} onRemover={() => alternar(n)} />
          ))}
          <textarea className={`${inputCls} resize-none`} rows={2} placeholder="Observação geral (opcional)" aria-label="Observação geral dos testes" maxLength={300} value={observacao} onChange={(e) => setObservacao(e.target.value)} />
          <PrimaryButton seta onClick={salvar} disabled={salvando || !validos.length} data-testid="salvar-testes">
            {salvando ? <Spinner size={18} color="rgb(var(--c-on-marca))" /> : `Registrar ${validos.length || ""} ${validos.length === 1 ? "teste" : "testes"}`.replace("  ", " ")}
          </PrimaryButton>
          {!validos.length && <div className="text-[0.75rem] text-muted text-center">Preencha carga e repetições de pelo menos uma série.</div>}
        </div>
      )}
    </div>
  );
}
