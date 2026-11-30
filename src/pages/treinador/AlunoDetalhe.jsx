import React, { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAlunos, usePeriodos, useTreinoAtribuido, useTreinosTemplates, useAtribuirTreino } from "../../hooks/useData";
import { Card, Avatar, PrimaryButton, Spinner, EmptyState, SectionLabel } from "../../components/ui";
import { IconChevronLeft, IconDumbbell, IconBlocks, IconTrend } from "../../icons";

export default function AlunoDetalhe() {
  const { alunoId } = useParams();
  const navigate = useNavigate();
  const { data: alunos, loading: loadingAlunos } = useAlunos();
  const { data: periodos } = usePeriodos(alunoId);
  const { data: treino, loading: loadingTreino, refetch } = useTreinoAtribuido(alunoId);
  const { data: templates } = useTreinosTemplates();
  const atribuirTreino = useAtribuirTreino();
  const [atribuindo, setAtribuindo] = useState(false);

  const aluno = (alunos || []).find((a) => a.id === alunoId);

  const handleAtribuir = async (template) => {
    setAtribuindo(true);
    try {
      await atribuirTreino({
        alunoId,
        blocoNome: template.nome,
        semanaNumero: 1,
        semanasTotais: 10,
        planoSemana: [
          { day: "S", done: false, today: true },
          { day: "T", done: false, today: false },
          { day: "Q", done: false, today: false },
          { day: "Q", done: false, today: false },
          { day: "S", done: false, today: false },
          { day: "S", done: false, today: false },
          { day: "D", done: false, today: false },
        ],
        treinoHoje: {
          title: template.nome,
          exercicios: (template.exercicios || []).map((e, i) => ({ id: `${template.id}-${i}`, nome: e.nome || e, concluido: false, atual: i === 0, series: e.series || [{ reps: 10, carga: null, feita: false }] })),
        },
      });
      refetch();
    } finally {
      setAtribuindo(false);
    }
  };

  if (loadingAlunos) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spinner size={24} color="#31E17A" />
      </div>
    );
  }

  if (!aluno) {
    return (
      <div className="px-[18px] pt-6">
        <div className="text-sm text-muted">Aluno não encontrado.</div>
      </div>
    );
  }

  return (
    <div className="px-[18px] pt-6 pb-4 page-enter">
      <button onClick={() => navigate(-1)} className="flex items-center gap-1 text-[12px] text-muted mb-4">
        <IconChevronLeft size={15} /> Voltar
      </button>

      <div className="flex items-center gap-3">
        <Avatar initials={aluno.nome.slice(0, 2).toUpperCase()} size={44} />
        <div>
          <div className="font-display text-[17px] font-bold">{aluno.nome}</div>
          <div className="text-[11px] text-muted capitalize mt-0.5">{aluno.tipo} · {aluno.status}</div>
        </div>
      </div>

      <PrimaryButton onClick={() => navigate(`/treinador/alunos/${alunoId}/gerar-plano`)} className="mt-5">
        <IconBlocks size={16} color="#04140A" /> Gerar plano
      </PrimaryButton>

      <SectionLabel>Treino atribuído</SectionLabel>
      {loadingTreino ? (
        <div className="flex justify-center py-6">
          <Spinner size={20} color="#31E17A" />
        </div>
      ) : treino ? (
        <Card className="!p-3.5">
          <div className="font-bold text-[13px]">{treino.treinoHoje?.title}</div>
          <div className="text-[11px] text-muted mt-1">{treino.blocoNome} · Semana {treino.semanaNumero}/{treino.semanasTotais}</div>
        </Card>
      ) : (
        <EmptyState icon={IconDumbbell} title="Nenhum treino atribuído" description="Atribua um template abaixo ou gere um plano completo." />
      )}

      <SectionLabel>Atribuir template</SectionLabel>
      {!templates?.length ? (
        <div className="text-[11.5px] text-muted">Nenhum template cadastrado ainda em Treinos.</div>
      ) : (
        <div className="space-y-2">
          {templates.map((t) => (
            <Card key={t.id} className="!p-3.5 flex items-center justify-between">
              <div>
                <div className="font-bold text-[12.5px]">{t.nome}</div>
                <div className="text-[10.5px] text-muted mt-0.5 capitalize">{t.modalidade || "geral"}</div>
              </div>
              <button onClick={() => handleAtribuir(t)} disabled={atribuindo} className="text-[11.5px] font-bold text-green flex-shrink-0">
                Atribuir
              </button>
            </Card>
          ))}
        </div>
      )}

      <SectionLabel>Histórico de avaliações</SectionLabel>
      {!periodos?.length ? (
        <div className="text-[11.5px] text-muted">Nenhum período registrado ainda.</div>
      ) : (
        <div className="space-y-2">
          {periodos.slice(0, 4).map((p) => (
            <Card key={p.id} className="!p-3.5 flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-greenDim text-green flex items-center justify-center flex-shrink-0">
                <IconTrend size={14} />
              </div>
              <div>
                <div className="font-bold text-[12px]">{p.label}</div>
                <div className="text-[10.5px] text-muted mt-0.5">{p.peso}kg · {p.engajamento}% engajamento</div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
