import React, { useState } from "react";
import { Card, PrimaryButton, inputCls } from "./ui";
import { useApiPost, useModelosAvaliacao } from "../hooks/useData";
import { useToast } from "./Toast";
import { MODELOS } from "../lib/avaliacoes";

const INTERVALOS = [[0, "Não repetir"], [7, "Toda semana"], [15, "A cada 15 dias"], [30, "Todo mês"], [60, "A cada 2 meses"], [90, "A cada 3 meses"]];

// Combinado com o aluno: qual avaliação e de quanto em quanto tempo. "Avaliar" nas ações rápidas abre direto
// este modelo, e o app pede ao aluno sozinho quando passar o intervalo (automação "Avaliação periódica").
export default function AvaliacaoDoAluno({ aluno, onSalvo }) {
  const post = useApiPost();
  const toast = useToast();
  const { data: personalizados } = useModelosAvaliacao();
  const [modelo, setModelo] = useState(aluno.avaliacaoModeloId || "");
  const [intervalo, setIntervalo] = useState(String(aluno.avaliacaoIntervaloDias || 0));
  const [salvando, setSalvando] = useState(false);

  const salvar = async () => {
    setSalvando(true);
    try {
      await post("/api/alunos?acao=atualizar", { alunoId: aluno.id, avaliacaoModeloId: modelo || null, avaliacaoIntervaloDias: Number(intervalo) || null });
      toast("Combinado salvo.", "ok");
      onSalvo?.();
    } catch (err) {
      toast(err.message || "Não foi possível salvar.");
    } finally {
      setSalvando(false);
    }
  };

  return (
    <Card className="!p-4">
      <label className="block text-[0.75rem] font-bold text-muted">
        Modelo de avaliação deste aluno
        <select className={inputCls} value={modelo} onChange={(e) => setModelo(e.target.value)} aria-label="Modelo de avaliação do aluno">
          <option value="">Escolher na hora</option>
          {(personalizados || []).length > 0 && (
            <optgroup label="Seus modelos">
              {personalizados.map((m) => <option key={m.id} value={m.id}>{m.nome}</option>)}
            </optgroup>
          )}
          <optgroup label="Modelos prontos">
            {MODELOS.map((m) => <option key={m.id} value={m.id}>{m.nome}</option>)}
          </optgroup>
        </select>
      </label>
      <label className="block text-[0.75rem] font-bold text-muted mt-3">
        Pedir ao aluno automaticamente
        <select className={inputCls} value={intervalo} onChange={(e) => setIntervalo(e.target.value)} aria-label="Intervalo entre avaliações">
          {INTERVALOS.map(([v, r]) => <option key={v} value={v}>{r}</option>)}
        </select>
      </label>
      <PrimaryButton onClick={salvar} disabled={salvando}>Salvar combinado</PrimaryButton>
    </Card>
  );
}
