import React, { useMemo } from "react";
import { NoCampo } from "../../components/Campo";
import { useNavigate, useOutletContext, useParams } from "react-router-dom";
import { useAlunos, usePeriodos } from "../../hooks/useData";
import { Spinner, OutlineButton } from "../../components/ui";
import { RelatorioAvaliacoesView, RelatorioSemanalView, useDadosRelatorio } from "../../components/RelatorioViews";
import PainelTestes from "../../components/treino/ResultadosTestes";
import { relatorioAvaliacoes, relatorioSemanal } from "../../lib/relatorios";
import Sparkline from "../../components/Sparkline";
import { IconChevronLeft } from "../../icons";

const celula = (v, un = "") => (v == null || v === "" ? "—" : `${v}${un}`);

// Relatório do aluno pensado para impressão: o treinador usa "Imprimir" e escolhe "Salvar como PDF".
// Fundo branco e sem menus no papel (ver index.css). Duas partes, cada uma com a sua função, sempre em cima do que foi
// registrado: o SEMANAL (frequência, treinos, volume, cargas, cardio) e o de AVALIAÇÕES (medidas, o que mudou, fotos,
// comentário do personal). No fim, o histórico por período, que já existia.
export default function RelatorioAluno() {
  const { alunoId } = useParams();
  const navigate = useNavigate();
  const { treinador } = useOutletContext();
  const { data: alunos, loading } = useAlunos();
  const { data: periodos } = usePeriodos(alunoId);
  const dados = useDadosRelatorio(alunoId);
  const aluno = (alunos || []).find((a) => a.id === alunoId);
  const semanal = useMemo(() => (aluno && (dados.resumo || dados.sessoes) ? relatorioSemanal({ aluno, resumo: dados.resumo, sessoes: dados.sessoes, progressao: dados.progressao }) : null), [aluno, dados.resumo, dados.sessoes, dados.progressao]);
  const avaliacoes = useMemo(() => relatorioAvaliacoes({ avaliacoes: dados.avaliacoes }), [dados.avaliacoes]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spinner size={24} color="rgb(var(--c-marca))" />
      </div>
    );
  }
  if (!aluno) return <div className="px-[18px] pt-6 text-sm text-muted">Aluno não encontrado.</div>;

  const lista = periodos || [];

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

      {dados.carregando && <div className="mt-6 flex justify-center nao-imprimir"><Spinner size={20} color="rgb(var(--c-marca))" /></div>}

      <div className="mt-5" data-testid="relatorio-parte-semanal">
        <div className="font-display text-[1.125rem] font-bold mb-2">Relatório semanal</div>
        {semanal && <RelatorioSemanalView rel={semanal} aluno={aluno} plano />}
      </div>

      <div className="mt-6" data-testid="relatorio-parte-avaliacoes">
        <div className="font-display text-[1.125rem] font-bold mb-2">Relatório de avaliações</div>
        <RelatorioAvaliacoesView rel={avaliacoes} aluno={aluno} plano />
      </div>

      <div className="mt-6" data-testid="relatorio-parte-testes">
        <div className="font-display text-[1.125rem] font-bold mb-2">Testes físicos</div>
        <PainelTestes alunoId={alunoId} modo="treinador" />
      </div>

      <div className="mt-5">
        <div className="font-display text-[1.125rem] font-bold mb-2">Histórico por período</div>
        <div className="space-y-2">
          <Sparkline rotulo="Peso" unidade=" kg" valores={lista.map((p) => p.peso)} />
          <Sparkline rotulo="Cintura" unidade=" cm" valores={lista.map((p) => p.cintura)} />
          <Sparkline rotulo="Gordura" unidade="%" valores={lista.map((p) => p.gordura)} />
        </div>
      </div>

      <div className="mt-5">
        <div className="text-[0.75rem] font-bold uppercase tracking-wider text-muted mb-2">Períodos fechados</div>
        {!lista.length ? (
          <div className="text-[0.8125rem] text-muted">Nenhum período fechado.</div>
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
