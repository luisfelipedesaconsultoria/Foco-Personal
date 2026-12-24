import React, { useEffect, useState } from "react";
import { useDiagnosticoDoAluno, useRecomendacao } from "../hooks/useData";
import { resumoModelo } from "../lib/montarTreino";
import { Spinner, BotaoPequeno } from "./ui";

// Até 3 modelos que combinam com o aluno, escolhidos pelo diagnóstico (objetivo, nível, dias, local, cuidados, condições, pausa).
// Cada um diz o porquê em poucas palavras. É sugestão: o personal pode ignorar e usar a lista completa abaixo.
//   templates  todos os modelos do personal · onEscolher(modelo)  abre o editor · onIndicados(ids)  avisa a lista quais já estão aqui
export default function IndicadosParaAluno({ alunoId, nome, templates, onEscolher, onIndicados }) {
  const { data: diag } = useDiagnosticoDoAluno(alunoId);
  const recomendar = useRecomendacao();
  const [lista, setLista] = useState(null);
  const perfil = diag?.perfil;
  const primeiro = String(nome || "o aluno").split(" ")[0];

  useEffect(() => {
    if (!perfil) return undefined;
    let vivo = true;
    recomendar({ objetivo: perfil.objetivo, nivel: perfil.nivel, dias: perfil.dias, local: perfil.local, restricoes: perfil.restricoes, condicoes: perfil.condicoes, pausa: perfil.pausa, modalidade: perfil.modalidade, minutos: perfil.minutos, foco: perfil.foco, idade: perfil.idade, genero: perfil.genero })
      .then((r) => {
        if (!vivo) return;
        const achados = (r.treinos || []).map((t) => ({ ...t, modelo: templates.find((m) => m.id === t.id) })).filter((t) => t.modelo && t.pontos > 0).slice(0, 3);
        setLista(achados);
        onIndicados?.(achados.map((t) => t.id));
      })
      .catch(() => vivo && setLista([]));
    return () => { vivo = false; };
  }, [perfil, templates]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!perfil) return null;
  if (!lista) return <div className="py-3 flex justify-center"><Spinner /></div>;
  if (!lista.length) return null;
  return (
    <div className="mb-4" data-testid="indicados">
      <div className="text-legenda font-extrabold uppercase tracking-wide text-texto-2 mb-2">Indicados para {primeiro}</div>
      <div className="space-y-2">
        {lista.map((t) => (
          <div key={t.id} className="rounded-cartao bg-superficie-2 p-3.5 flex items-center justify-between gap-2" data-testid="indicado">
            <div className="min-w-0">
              <div className="font-bold text-legenda">{t.modelo.nome}</div>
              <div className="text-legenda text-texto-2 mt-0.5">{resumoModelo(t.modelo)}</div>
              {t.porque?.length > 0 && <div className="text-legenda mt-0.5 text-marca-texto">{t.porque.slice(0, 3).join(" · ")}</div>}
            </div>
            <BotaoPequeno type="button" onClick={() => onEscolher(t.modelo)} className="flex-shrink-0">
              Personalizar e atribuir
            </BotaoPequeno>
          </div>
        ))}
      </div>
    </div>
  );
}
