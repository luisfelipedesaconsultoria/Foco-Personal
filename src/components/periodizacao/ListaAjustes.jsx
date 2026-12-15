import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAjustesAcoes } from "../../hooks/useData";
import { useToast } from "../Toast";
import { Card, Badge, Sheet, Spinner, OutlineButton } from "../ui";
import { suave } from "../../lib/tema";

const kg = (n) => `${String(Math.round(Number(n) * 100) / 100).replace(".", ",")} kg`;

const ROTULO = {
  subir: { texto: "Subir carga", cor: "rgb(var(--c-sucesso-texto))" },
  reduzir: { texto: "Reduzir carga", cor: "rgb(var(--c-atencao-texto))" },
  trocar: { texto: "Dor: trocar exercício", cor: "rgb(var(--c-vermelho-texto))" },
  fim: { texto: "Ciclo terminou", cor: "rgb(var(--c-azul-texto))" },
  atrasado: { texto: "Treino parado", cor: "rgb(var(--c-atencao-texto))" },
  retorno: { texto: "Voltando de pausa", cor: "rgb(var(--c-muted))" },
};

const STATUS = {
  pendente: null,
  aprovado: { texto: "Aprovado", cor: "rgb(var(--c-sucesso-texto))" },
  automatico: { texto: "O aluno já vê", cor: "rgb(var(--c-muted))" },
  aviso: { texto: "Aviso", cor: "rgb(var(--c-muted))" },
};

// Escolhe o exercício que entra no lugar de um que machuca: mesmo grupo muscular, composto antes de isolado.
function TrocarPorDor({ item, onClose, onTrocado }) {
  const acoes = useAjustesAcoes();
  const toast = useToast();
  const [lista, setLista] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  React.useEffect(() => {
    let vivo = true;
    acoes.alternativas(item.exercicio).then((l) => vivo && setLista(l || [])).catch(() => vivo && setLista([]));
    return () => {
      vivo = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item.exercicio]);

  const trocar = async (alt) => {
    setOcupado(true);
    try {
      await acoes.trocar({ alunoId: item.alunoId, de: item.exercicio, por: { nome: alt.nome, videoUrl: alt.videoUrl } });
      toast(`${item.exercicio} trocado por ${alt.nome} no programa de ${item.alunoNome}.`, "ok");
      onTrocado();
    } catch (err) {
      toast(err.message || "Não foi possível trocar agora.");
    } finally {
      setOcupado(false);
    }
  };

  return (
    <Sheet title={`Trocar ${item.exercicio}`} onClose={() => !ocupado && onClose()}>
      <div className="text-[0.8125rem] text-muted leading-relaxed">A troca vale em todos os treinos do programa de {item.alunoNome}. O aluno é avisado. Exercícios do mesmo grupo muscular:</div>
      {lista === null ? (
        <div className="flex justify-center py-6"><Spinner size={20} color="rgb(var(--c-marca))" /></div>
      ) : !lista.length ? (
        <div className="text-[0.8125rem] text-muted py-4">Não encontrei equivalentes na biblioteca. Edite o treino do aluno para escolher outro.</div>
      ) : (
        <div className="space-y-2 mt-3">
          {lista.map((a) => (
            <button key={a.nome} disabled={ocupado} onClick={() => trocar(a)} className="w-full text-left rounded-[12px] bg-surface2 px-4 py-3 toque disabled:opacity-60" aria-label={`Trocar por ${a.nome}`}>
              <div className="font-bold text-[0.875rem]">{a.nome}</div>
              <div className="text-[0.75rem] text-muted mt-0.5">{[a.categoria, a.equipamento].filter(Boolean).join(" · ")}</div>
            </button>
          ))}
        </div>
      )}
      <OutlineButton onClick={onClose} disabled={ocupado}>Cancelar</OutlineButton>
    </Sheet>
  );
}

// Lista de ajustes dos treinos: aumentos de carga para aprovar, dor, retorno de pausa e ciclo terminado.
export default function ListaAjustes({ itens, recarregar, mostrarAluno = true }) {
  const acoes = useAjustesAcoes();
  const toast = useToast();
  const navigate = useNavigate();
  const [ocupado, setOcupado] = useState(null);
  const [trocando, setTrocando] = useState(null);

  const rodar = async (chave, fn, ok) => {
    setOcupado(chave);
    try {
      await fn();
      if (ok) toast(ok, "ok");
      await recarregar();
    } catch (err) {
      toast(err.message || "Não foi possível concluir agora.");
    } finally {
      setOcupado(null);
    }
  };

  return (
    <div className="space-y-2.5" role="list" aria-label="Ajustes da semana">
      {itens.map((i) => {
        const r = ROTULO[i.acao] || ROTULO.reduzir;
        const st = STATUS[i.status];
        const carga = i.exercicio ? `${i.exercicio}: ${kg(i.de)} → ${kg(i.para)}` : null;
        const cardKey = `${i.alunoId}|${i.chave}`;
        const busy = ocupado === cardKey;
        return (
          <div key={cardKey} role="listitem" className="f-linha !block" style={i.status === "pendente" ? { borderLeft: `3px solid ${r.cor}`, paddingLeft: 12 } : undefined}>
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                {mostrarAluno && <div className="font-bold text-[0.8125rem] break-words">{i.alunoNome}</div>}
                {carga && <div className="font-num text-[0.875rem] font-extrabold mt-0.5">{carga}</div>}
              </div>
              <div className="flex flex-col items-end gap-1 flex-shrink-0">
                <Badge color={r.cor} bg={suave(r.cor, 16)}>{r.texto}</Badge>
                {st && <span className="text-[0.6875rem] font-bold" style={{ color: st.cor }}>{st.texto}</span>}
              </div>
            </div>
            <div className="text-[0.8125rem] text-muted leading-relaxed mt-1.5">{i.motivo}</div>
            <div className="flex flex-wrap gap-2 mt-3">
              {i.acao === "subir" && i.status === "pendente" && (
                <button disabled={busy} onClick={() => rodar(cardKey, () => acoes.aprovar({ alunoId: i.alunoId, exercicio: i.exercicio, carga: i.para, quando: i.quando }), `${kg(i.para)} liberado para ${i.alunoNome}.`)} className="min-h-[44px] px-4 rounded-[12px] bg-green text-onGreen font-extrabold text-[0.8125rem] toque disabled:opacity-60" aria-label={`Aprovar ${i.exercicio} para ${i.alunoNome}`}>
                  Aprovar {kg(i.para)}
                </button>
              )}
              {i.acao === "trocar" && (
                <button disabled={busy} onClick={() => setTrocando(i)} className="min-h-[44px] px-4 rounded-[12px] bg-green text-onGreen font-extrabold text-[0.8125rem] toque disabled:opacity-60" aria-label={`Trocar ${i.exercicio} de ${i.alunoNome}`}>
                  Trocar exercício
                </button>
              )}
              {i.acao === "fim" && (
                <button onClick={() => navigate(`/treinador/alunos/${i.alunoId}/gerar-plano`)} className="min-h-[44px] px-4 rounded-[12px] bg-green text-onGreen font-extrabold text-[0.8125rem] toque">
                  Renovar periodização
                </button>
              )}
              {i.status !== "aprovado" && i.status !== "automatico" && (
                <button disabled={busy} onClick={() => rodar(cardKey, () => acoes.dispensar({ alunoId: i.alunoId, chave: i.chave }))} className="min-h-[44px] px-4 rounded-[12px] bg-surface2 font-bold text-[0.8125rem] toque disabled:opacity-60" aria-label={`Dispensar aviso de ${i.alunoNome}`}>
                  {i.acao === "retorno" || i.acao === "reduzir" ? "Entendi" : "Dispensar"}
                </button>
              )}
              {busy && <Spinner size={16} color="rgb(var(--c-marca))" />}
            </div>
          </div>
        );
      })}
      {trocando && <TrocarPorDor item={trocando} onClose={() => setTrocando(null)} onTrocado={() => { setTrocando(null); recarregar(); }} />}
    </div>
  );
}

