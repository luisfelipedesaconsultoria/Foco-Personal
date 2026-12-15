import React, { useState } from "react";
import { useFaltas, useFaltasAcoes } from "../hooks/useData";
import { useToast } from "./Toast";
import { Card, Avatar, Chip, Sheet, PrimaryButton, OutlineButton, Spinner, ErrorState, inputCls } from "./ui";
import { hojeLocal, somarDias, horaDe } from "../lib/agendaUi";

const dm = (iso) => `${String(iso).slice(8, 10)}/${String(iso).slice(5, 7)}`;
const quandoTexto = (iso) => new Date(iso).toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "2-digit" });

// "qui, 16/12 · 18:00"
export const horarioTexto = (iso) => `${quandoTexto(iso).replace(".", "")} · ${horaDe(iso)}`;

// Pedidos de remarcação: o aluno avisou que não vai e sugeriu horários. O personal aceita um em um toque (a reposição é
// marcada no horário e o aluno é avisado) ou escolhe outro. Só aparece quando há pedido.
export function PedidosRemarcacao({ className = "" }) {
  const { data, refetch } = useFaltas();
  const acoes = useFaltasAcoes();
  const toast = useToast();
  const [ocupado, setOcupado] = useState(null);
  const [resolvidos, setResolvidos] = useState(() => new Set());
  const [outro, setOutro] = useState(null);
  const pedidos = (data?.faltas || []).filter((f) => !resolvidos.has(f.id) && f.origem === "aluno" && f.estado !== "reposta" && (f.sugestoes || []).length > 0);
  if (!pedidos.length) return null;

  // Avisou em cima da hora ou o prazo passou: o personal está aceitando, então a aula passa a dar direito à reposição.
  const garantirDireito = (f) => (f.estado === "aberta" ? Promise.resolve() : acoes("ajustar", { id: f.id, reposicao: true }));
  const aceitar = async (f, inicio) => {
    setOcupado(f.id + inicio);
    try {
      await garantirDireito(f);
      await acoes("repor", { id: f.id, inicio, forcar: true });
      toast(`Remarcado para ${horarioTexto(inicio)}. O aluno foi avisado.`, "ok");
      setResolvidos((s) => new Set(s).add(f.id));
      refetch();
    } catch (err) {
      toast(err.message || "Não foi possível remarcar.");
    } finally {
      setOcupado(null);
    }
  };
  const escolherOutro = async (f) => {
    try {
      await garantirDireito(f);
      setOutro(f);
    } catch (err) {
      toast(err.message || "Não foi possível abrir.");
    }
  };
  return (
    <>
      <Card className={`!p-0 overflow-hidden ${className}`} data-testid="pedidos-remarcacao">
        <div className="flex items-center gap-3 min-h-[56px] px-4">
          <span className="flex-1 font-bold text-[0.9375rem]">Pedidos de remarcação</span>
          <span className="text-[0.75rem] font-extrabold px-2.5 py-1 rounded-full" style={{ color: "rgb(var(--c-azul-texto))", background: "rgb(var(--c-azul-texto) / 0.16)" }}>{pedidos.length}</span>
        </div>
        {pedidos.map((f) => (
          <div key={f.id} className="px-4 py-3 border-t border-line" data-testid="pedido-remarcacao">
            <div className="flex items-center gap-3">
              <Avatar initials={String(f.alunoNome || "?").slice(0, 2).toUpperCase()} size={38} />
              <div className="min-w-0 flex-1">
                <div className="font-bold text-[0.875rem] break-words">{f.alunoNome}</div>
                <div className="text-[0.75rem] text-muted break-words">Não vai em {horarioTexto(f.ocorrencia)}{f.motivo ? ` · ${f.motivo}` : ""}</div>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 mt-3">
              {f.sugestoes.map((s) => (
                <button key={s} onClick={() => aceitar(f, s)} disabled={!!ocupado} data-testid="aceitar-sugestao" className="min-h-[44px] px-4 rounded-2xl bg-green text-onGreen font-extrabold text-[0.8125rem] toque disabled:opacity-60" aria-label={`Aceitar ${horarioTexto(s)}`}>
                  {ocupado === f.id + s ? <Spinner size={16} color="rgb(var(--c-on-marca))" /> : `Aceitar ${horarioTexto(s)}`}
                </button>
              ))}
              <button onClick={() => escolherOutro(f)} disabled={!!ocupado} className="min-h-[44px] px-4 rounded-2xl bg-surface2 font-bold text-[0.8125rem] toque">Outro horário</button>
            </div>
          </div>
        ))}
      </Card>
      {outro && <FormReposicao falta={outro} onClose={() => setOutro(null)} onFeito={() => { setResolvidos((s) => new Set(s).add(outro.id)); setOutro(null); refetch(); }} />}
    </>
  );
}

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
