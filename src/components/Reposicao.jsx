import React, { useState } from "react";
import { useFaltas, useFaltasAcoes } from "../hooks/useData";
import { useToast } from "./Toast";
import { Chip, Sheet, PrimaryButton, OutlineButton, Spinner, ErrorState, inputCls } from "./ui";
import { hojeLocal, somarDias } from "../lib/agendaUi";

const dm = (iso) => `${String(iso).slice(8, 10)}/${String(iso).slice(5, 7)}`;
const quandoTexto = (iso) => new Date(iso).toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "2-digit" });

// Marcar o novo horário de uma aula que o aluno tem direito a repor.
export function FormReposicao({ falta, onClose, onFeito }) {
  const acoes = useFaltasAcoes();
  const toast = useToast();
  const [dia, setDia] = useState(somarDias(hojeLocal(), 1));
  const [hora, setHora] = useState("08:00");
  const [duracao, setDuracao] = useState(60);
  const [ocupado, setOcupado] = useState(false);
  const [foraDoPrazo, setForaDoPrazo] = useState(false);

  const marcar = async (forcar = false) => {
    if (!dia || !hora) return toast("Escolha o dia e a hora.");
    setOcupado(true);
    try {
      await acoes("repor", { id: falta.id, inicio: new Date(`${dia}T${hora}:00`).toISOString(), duracaoMin: duracao, ...(forcar ? { forcar: true } : {}) });
      toast("Reposição marcada. O aluno foi avisado.", "ok");
      onFeito();
    } catch (err) {
      setOcupado(false);
      if (/prazo da reposição/i.test(err.message || "")) setForaDoPrazo(true);
      toast(err.message || "Não foi possível marcar.");
    }
  };

  return (
    <Sheet title="Marcar reposição" onClose={onClose}>
      <div className="text-[0.875rem] text-muted -mt-2 mb-3">
        {falta.alunoNome ? `${falta.alunoNome} · ` : ""}aula de {quandoTexto(falta.ocorrencia)}
        {falta.reposicaoAte ? ` · repor até ${dm(falta.reposicaoAte)}` : ""}
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        <div>
          <label className="block text-[0.75rem] font-extrabold tracking-wide uppercase text-muted mb-1.5" htmlFor="rep-dia">Dia</label>
          <input id="rep-dia" type="date" className={inputCls} value={dia} onChange={(e) => { setDia(e.target.value); setForaDoPrazo(false); }} />
        </div>
        <div>
          <label className="block text-[0.75rem] font-extrabold tracking-wide uppercase text-muted mb-1.5" htmlFor="rep-hora">Hora</label>
          <input id="rep-hora" type="time" className={inputCls} value={hora} onChange={(e) => setHora(e.target.value)} />
        </div>
      </div>
      <label className="block text-[0.75rem] font-extrabold tracking-wide uppercase text-muted mb-1.5 mt-3">Duração</label>
      <div className="flex gap-2">
        {[30, 45, 60, 90].map((m) => (
          <Chip key={m} ativo={duracao === m} onClick={() => setDuracao(m)}>{m} min</Chip>
        ))}
      </div>
      <PrimaryButton onClick={() => marcar(false)} disabled={ocupado}>
        {ocupado ? <Spinner size={18} color="rgb(var(--c-on-marca))" /> : "Marcar reposição"}
      </PrimaryButton>
      {foraDoPrazo && <OutlineButton disabled={ocupado} onClick={() => marcar(true)}>Marcar mesmo fora do prazo</OutlineButton>}
    </Sheet>
  );
}

// Reposições em aberto de um aluno (a partir da tela Atenção): escolhe a aula e marca o horário.
export function ReposicoesDoAluno({ alunoId, nome, onClose, onMudou }) {
  const { data, loading, error, reload, refetch } = useFaltas(alunoId);
  const [marcando, setMarcando] = useState(null);
  const abertas = (data?.faltas || []).filter((f) => f.estado === "aberta");
  return (
    <>
      <Sheet title={`Reposições de ${String(nome || "").split(" ")[0]}`} onClose={onClose}>
        {error && !data ? (
          <ErrorState message={error} onRetry={reload} />
        ) : loading && !data ? (
          <div className="flex justify-center py-6"><Spinner size={22} color="rgb(var(--c-marca))" /></div>
        ) : abertas.length ? (
          <ul className="space-y-2">
            {abertas.map((f) => (
              <li key={f.id} className="rounded-2xl bg-surface2 px-3.5 py-3 flex items-center gap-3">
                <span className="flex-1 min-w-0">
                  <span className="block font-bold text-[0.9375rem] break-words">{f.titulo} · {quandoTexto(f.ocorrencia)}</span>
                  <span className="block text-[0.75rem] text-muted">{f.tipo === "avisada" ? "Avisou a tempo" : "Aviso tarde"} · repor até {dm(f.reposicaoAte)}</span>
                </span>
                <button onClick={() => setMarcando(f)} className="min-h-[44px] px-4 rounded-2xl bg-green text-onGreen font-extrabold text-[0.8125rem] toque" aria-label={`Marcar reposição de ${quandoTexto(f.ocorrencia)}`}>Marcar</button>
              </li>
            ))}
          </ul>
        ) : (
          <div className="text-[0.875rem] text-muted py-4">Nenhuma reposição em aberto.</div>
        )}
      </Sheet>
      {marcando && <FormReposicao falta={marcando} onClose={() => setMarcando(null)} onFeito={() => { setMarcando(null); refetch(); onMudou && onMudou(); }} />}
    </>
  );
}
