import React, { useState } from "react";
import { Sheet, PrimaryButton, OutlineButton, Spinner, inputCls } from "./ui";
import { useToast } from "./Toast";
import { useApiPost } from "../hooks/useData";
import { IconClose, IconChevronLeft, IconPlus } from "../icons";

const MODALIDADES = [
  { v: "musculacao", label: "Musculação" },
  { v: "corrida", label: "Corrida" },
  { v: "funcional", label: "Funcional" },
  { v: "ambos", label: "Misto" },
];
const NIVEIS = ["Iniciante", "Intermediário", "Avançado"];

// O template guarda as séries uma a uma (a tela do aluno marca cada série),
// mas montar um treino é mais rápido com "N séries de X reps". Convertemos
// nos dois sentidos aqui.
function paraLinha(e) {
  const series = Array.isArray(e.series) && e.series.length ? e.series : [{ reps: 10, carga: null }];
  return {
    exercicioId: e.exercicioId,
    nome: e.nome || String(e),
    series: String(series.length),
    reps: String(series[0].reps ?? 10),
    carga: series[0].carga == null ? "" : String(series[0].carga),
  };
}

function paraApi(l) {
  const n = Math.min(12, Math.max(1, parseInt(l.series, 10) || 1));
  const reps = Math.max(1, parseInt(l.reps, 10) || 10);
  const carga = l.carga === "" ? null : Number(l.carga);
  return {
    exercicioId: l.exercicioId,
    nome: l.nome,
    series: Array.from({ length: n }, () => ({ reps, carga: Number.isFinite(carga) ? carga : null })),
  };
}

export default function TemplateBuilder({ inicial, exercicios, onClose, onSaved }) {
  const post = useApiPost();
  const toast = useToast();
  const [nome, setNome] = useState(inicial?.nome || "");
  const [modalidade, setModalidade] = useState(inicial?.modalidade || "musculacao");
  const [nivel, setNivel] = useState(inicial?.nivel || "");
  const [linhas, setLinhas] = useState((inicial?.exercicios || []).map(paraLinha));
  const [escolhido, setEscolhido] = useState("");
  const [livre, setLivre] = useState("");
  const [salvando, setSalvando] = useState(false);

  const mudar = (i, campo, valor) => setLinhas((ls) => ls.map((l, idx) => (idx === i ? { ...l, [campo]: valor } : l)));
  const remover = (i) => setLinhas((ls) => ls.filter((_, idx) => idx !== i));
  const mover = (i, delta) =>
    setLinhas((ls) => {
      const j = i + delta;
      if (j < 0 || j >= ls.length) return ls;
      const copia = [...ls];
      [copia[i], copia[j]] = [copia[j], copia[i]];
      return copia;
    });

  const adicionar = (ex) => setLinhas((ls) => [...ls, { exercicioId: ex.id, nome: ex.nome, series: "3", reps: "10", carga: "" }]);

  const adicionarDoBanco = () => {
    const ex = (exercicios || []).find((e) => e.id === escolhido);
    if (!ex) return;
    adicionar(ex);
    setEscolhido("");
  };

  const adicionarLivre = () => {
    const n = livre.trim();
    if (!n) return;
    adicionar({ nome: n });
    setLivre("");
  };

  const salvar = async () => {
    if (!nome.trim()) {
      toast("Dê um nome ao template.");
      return;
    }
    if (!linhas.length) {
      toast("Adicione pelo menos um exercício.");
      return;
    }
    setSalvando(true);
    try {
      const corpo = { nome: nome.trim(), modalidade, nivel: nivel || null, exercicios: linhas.map(paraApi) };
      if (inicial?.id) await post(`/api/treinos-templates?acao=atualizar&id=${inicial.id}`, corpo);
      else await post("/api/treinos-templates", corpo);
      toast(inicial?.id ? "Template atualizado." : "Template criado.", "ok");
      onSaved();
    } catch (err) {
      toast(err.message || "Não foi possível salvar o template.");
    } finally {
      setSalvando(false);
    }
  };

  const num = "w-full bg-surface border border-line rounded-lg px-2 py-2 text-ink text-[0.78125rem] outline-none focus:border-green text-center";

  return (
    <Sheet title={inicial?.id ? "Editar template" : "Novo template"} onClose={onClose}>
      <div className="space-y-2.5">
        <input className={inputCls} placeholder="Nome (ex.: Treino A — Peito e tríceps)" aria-label="Nome do template" value={nome} onChange={(e) => setNome(e.target.value)} maxLength={120} />
        <div className="grid grid-cols-2 gap-2">
          <select className={inputCls} aria-label="Modalidade" value={modalidade} onChange={(e) => setModalidade(e.target.value)}>
            {MODALIDADES.map((m) => (
              <option key={m.v} value={m.v}>
                {m.label}
              </option>
            ))}
          </select>
          <select className={inputCls} aria-label="Nível" value={nivel} onChange={(e) => setNivel(e.target.value)}>
            <option value="">Todos os níveis</option>
            {NIVEIS.map((n) => (
              <option key={n} value={n.toLowerCase()}>
                {n}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="text-[0.75rem] font-bold tracking-wider uppercase text-muted mt-5 mb-2">Exercícios ({linhas.length})</div>
      {!linhas.length && <div className="text-[0.75rem] text-muted mb-2">Escolha um exercício do banco ou digite um nome abaixo.</div>}
      <div className="space-y-2">
        {linhas.map((l, i) => (
          <div key={i} className="rounded-xl border border-line p-2.5">
            <div className="flex items-center gap-1.5">
              <div className="flex-1 font-bold text-[0.78125rem] truncate">{l.nome}</div>
              <button onClick={() => mover(i, -1)} disabled={i === 0} aria-label={`Subir ${l.nome}`} className="p-1 disabled:opacity-30" style={{ transform: "rotate(90deg)" }}>
                <IconChevronLeft size={15} />
              </button>
              <button onClick={() => mover(i, 1)} disabled={i === linhas.length - 1} aria-label={`Descer ${l.nome}`} className="p-1 disabled:opacity-30" style={{ transform: "rotate(-90deg)" }}>
                <IconChevronLeft size={15} />
              </button>
              <button onClick={() => remover(i)} aria-label={`Remover ${l.nome}`} className="p-1 text-coral">
                <IconClose size={15} />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2 mt-2">
              <label className="text-[0.75rem] text-muted">
                Séries
                <input className={num} type="number" inputMode="numeric" min="1" max="12" value={l.series} onChange={(e) => mudar(i, "series", e.target.value)} />
              </label>
              <label className="text-[0.75rem] text-muted">
                Reps
                <input className={num} type="number" inputMode="numeric" min="1" max="999" value={l.reps} onChange={(e) => mudar(i, "reps", e.target.value)} />
              </label>
              <label className="text-[0.75rem] text-muted">
                Carga (kg)
                <input className={num} type="number" inputMode="decimal" min="0" placeholder="—" value={l.carga} onChange={(e) => mudar(i, "carga", e.target.value)} />
              </label>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-3 space-y-2">
        <div className="flex gap-2">
          <select className={`${inputCls} flex-1`} aria-label="Exercício do banco" value={escolhido} onChange={(e) => setEscolhido(e.target.value)}>
            <option value="">Adicionar do banco…</option>
            {(exercicios || []).map((e) => (
              <option key={e.id} value={e.id}>
                {e.nome}
                {e.grupoMuscular ? ` · ${e.grupoMuscular}` : ""}
              </option>
            ))}
          </select>
          <button onClick={adicionarDoBanco} disabled={!escolhido} aria-label="Adicionar exercício do banco" className="w-11 rounded-xl bg-green text-onGreen flex items-center justify-center disabled:opacity-40">
            <IconPlus size={16} />
          </button>
        </div>
        <div className="flex gap-2">
          <input
            className={`${inputCls} flex-1`}
            placeholder="Ou digite um exercício"
            aria-label="Exercício personalizado"
            value={livre}
            onChange={(e) => setLivre(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && adicionarLivre()}
            maxLength={120}
          />
          <button onClick={adicionarLivre} disabled={!livre.trim()} aria-label="Adicionar exercício digitado" className="w-11 rounded-xl border border-green text-greenText flex items-center justify-center disabled:opacity-40">
            <IconPlus size={16} />
          </button>
        </div>
      </div>

      <PrimaryButton onClick={salvar} disabled={salvando} className="mt-5">
        {salvando ? <Spinner size={16} color="rgb(var(--c-on-marca))" /> : inicial?.id ? "Salvar alterações" : "Criar template"}
      </PrimaryButton>
      <OutlineButton onClick={onClose}>Cancelar</OutlineButton>
    </Sheet>
  );
}
