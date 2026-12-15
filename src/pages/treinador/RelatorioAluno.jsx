import React, { useEffect, useState } from "react";
import { NoCampo } from "../../components/Campo";
import { useNavigate, useOutletContext, useParams } from "react-router-dom";
import { useAlunos, usePeriodos } from "../../hooks/useData";
import { useAuth } from "../../hooks/useAuth";
import { apiGet } from "../../lib/api";
import { Spinner, OutlineButton } from "../../components/ui";
import Sparkline from "../../components/Sparkline";
import { IconChevronLeft } from "../../icons";

const celula = (v, un = "") => (v == null || v === "" ? "—" : `${v}${un}`);

// Relatório do aluno pensado para impressão: o treinador usa "Imprimir" e
// escolhe "Salvar como PDF". Fundo branco e sem menus no papel (ver index.css).
export default function RelatorioAluno() {
  const { alunoId } = useParams();
  const navigate = useNavigate();
  const { treinador } = useOutletContext();
  const { isDemo } = useAuth();
  const { data: alunos, loading } = useAlunos();
  const { data: periodos } = usePeriodos(alunoId);
  const [resumo, setResumo] = useState(null);

  useEffect(() => {
    if (isDemo) return;
    apiGet(`/api/resumo?alunoId=${alunoId}`).then(setResumo).catch(() => setResumo(null));
  }, [alunoId, isDemo]);

  const aluno = (alunos || []).find((a) => a.id === alunoId);
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spinner size={24} color="rgb(var(--c-marca))" />
      </div>
    );
  }
  if (!aluno) return <div className="px-[18px] pt-6 text-sm text-muted">Aluno não encontrado.</div>;

  const lista = periodos || [];
  const s = resumo?.semana;

  return (
    <div className="px-[18px] pt-6 pb-4 page-enter relatorio-print">
      <div className="nao-imprimir flex items-center justify-between mb-4">
        <NoCampo><button onClick={() => navigate(-1)} className="flex items-center gap-1 text-[0.8125rem] text-onGreen opacity-80 py-2">
          <IconChevronLeft size={15} /> Voltar
        </button></NoCampo>
      </div>

      <div className="border-b border-line pb-3">
        <div className="flex items-center gap-3">
          <img src="/logo.png" alt="Foco" width="40" height="40" className="rounded-[12px] flex-shrink-0" />
          <div className="text-[0.75rem] uppercase tracking-wider text-muted">{treinador?.marca || treinador?.nome || "Foco Personal"}</div>
        </div>
        <div className="font-display text-[1.375rem] font-bold mt-1">Relatório de acompanhamento</div>
        <div className="text-[0.8125rem] mt-1">
          {aluno.nome} · {aluno.tipo} · emitido em {new Date().toLocaleDateString("pt-BR")}
        </div>
      </div>

      {s && (
        <div className="mt-4">
          <div className="text-[0.75rem] font-bold uppercase tracking-wider text-muted mb-2">Semana atual</div>
          <ul className="text-[0.8125rem] leading-relaxed list-disc pl-5">
            <li>Dias com treino: {s.diasTreinados}</li>
            <li>Séries feitas: {s.series}</li>
            {s.cardioSessoes > 0 && (
              <li>
                Cardio: {s.cardioSessoes} sessão(ões), {s.cardioMinutos} min, {s.cardioKcal} kcal
              </li>
            )}
            <li>Semanas seguidas treinando: {resumo.semanasSeguidas}</li>
          </ul>
        </div>
      )}

      <div className="mt-5">
        <div className="text-[0.75rem] font-bold uppercase tracking-wider text-muted mb-2">Evolução</div>
        <div className="space-y-2">
          <Sparkline rotulo="Peso" unidade=" kg" valores={lista.map((p) => p.peso)} />
          <Sparkline rotulo="Cintura" unidade=" cm" valores={lista.map((p) => p.cintura)} />
          <Sparkline rotulo="Gordura" unidade="%" valores={lista.map((p) => p.gordura)} />
        </div>
      </div>

      <div className="mt-5">
        <div className="text-[0.75rem] font-bold uppercase tracking-wider text-muted mb-2">Avaliações</div>
        {!lista.length ? (
          <div className="text-[0.8125rem] text-muted">Nenhuma avaliação registrada.</div>
        ) : (
          <table className="w-full text-[0.78125rem] border-collapse">
            <thead>
              <tr className="text-left text-muted">
                <th className="py-1.5 pr-2 font-bold">Período</th>
                <th className="py-1.5 pr-2 font-bold">Peso</th>
                <th className="py-1.5 pr-2 font-bold">Cintura</th>
                <th className="py-1.5 pr-2 font-bold">Gordura</th>
                <th className="py-1.5 font-bold">Engaj.</th>
              </tr>
            </thead>
            <tbody>
              {[...lista].reverse().map((p) => (
                <tr key={p.id} className="border-t border-line">
                  <td className="py-1.5 pr-2">{p.label}</td>
                  <td className="py-1.5 pr-2">{celula(p.peso, " kg")}</td>
                  <td className="py-1.5 pr-2">{celula(p.cintura, " cm")}</td>
                  <td className="py-1.5 pr-2">{celula(p.gordura, "%")}</td>
                  <td className="py-1.5">{celula(p.engajamento, "%")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="nao-imprimir mt-6">
        <OutlineButton onClick={() => window.print()}>Imprimir ou salvar em PDF</OutlineButton>
        <div className="text-[0.75rem] text-muted mt-2 leading-relaxed">Na janela de impressão escolha "Salvar como PDF".</div>
      </div>
    </div>
  );
}
