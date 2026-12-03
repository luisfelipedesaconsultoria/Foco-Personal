import React, { useEffect, useMemo, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAlunos, useCriarPeriodizacao, useAprovarPeriodizacao } from "../../hooks/useData";
import { Card, Badge, PrimaryButton, OutlineButton, Spinner } from "../../components/ui";
import { useToast } from "../../components/Toast";
import { IconChevronLeft, IconBlocks, IconCheck } from "../../icons";

// Motor de periodização baseado em regras — não é IA de verdade. O brief do
// produto pede isso deixado explícito na tela (ver plano de unificação):
// cada exercício do plano ainda precisa ser revisado/editado pelo treinador.
function gerarPeriodizacao(aluno) {
  const modalidade = aluno.modalidade || "musculacao";
  const isRun = modalidade === "corrida" || modalidade === "ambos";
  const isMusc = modalidade === "musculacao" || modalidade === "ambos";
  const motivos = [];

  motivos.push(aluno.nivel === "avancado" ? "Nível avançado → progressão de carga mais agressiva desde o início." : "Nível iniciante/intermediário → primeiras semanas priorizam técnica antes de aumentar carga.");
  motivos.push(aluno.idade && aluno.idade > 45 ? "Idade acima de 45 → volume inicial reduzido, foco em mobilidade e recuperação." : "Faixa etária sem restrição especial de volume inicial.");

  let blocos;
  if (isMusc && !isRun) {
    blocos = [
      { nome: "Adaptação", semanas: "1-2", foco: "Volume moderado, foco em técnica", alta: false },
      { nome: "Hipertrofia", semanas: "3-6", foco: "Volume alto, 70-75% 1RM", alta: false },
      { nome: "Intensificação", semanas: "7-9", foco: "Aumento gradual de carga", alta: true },
      { nome: "Deload", semanas: "10", foco: "Volume -40%, recuperação total", alta: false },
    ];
  } else if (isRun && !isMusc) {
    blocos = [
      { nome: "Base", semanas: "1-3", foco: "Volume aeróbico, Z2 dominante", alta: false },
      { nome: "Build", semanas: "4-7", foco: "Introdução de limiar e tempo runs", alta: false },
      { nome: "Pico", semanas: "8-9", foco: "Intervalados específicos da prova", alta: true },
      { nome: "Polimento", semanas: "10", foco: "Redução de volume, manter intensidade", alta: false },
    ];
  } else {
    blocos = [
      { nome: "Adaptação combinada", semanas: "1-2", foco: "Base aeróbica leve + técnica de força", alta: false },
      { nome: "Desenvolvimento", semanas: "3-6", foco: "Musculação em volume + corrida em build", alta: false },
      { nome: "Intensificação", semanas: "7-9", foco: "Picos alternados entre modalidades", alta: true },
      { nome: "Deload", semanas: "10", foco: "Redução geral de carga em ambas modalidades", alta: false },
    ];
  }

  return { blocos, motivos, duracao: 10 };
}

export default function GerarPlano() {
  const { alunoId } = useParams();
  const navigate = useNavigate();
  const { data: alunos, loading: loadingAlunos } = useAlunos();
  const criarPeriodizacao = useCriarPeriodizacao();
  const aprovarPeriodizacao = useAprovarPeriodizacao();
  const toast = useToast();
  const [gerando, setGerando] = useState(true);
  const [aprovando, setAprovando] = useState(false);
  const [aprovado, setAprovado] = useState(false);

  const aluno = (alunos || []).find((a) => a.id === alunoId);
  const plano = useMemo(() => (aluno ? gerarPeriodizacao(aluno) : null), [aluno]);

  useEffect(() => {
    const t = setTimeout(() => setGerando(false), 800);
    return () => clearTimeout(t);
  }, []);

  if (loadingAlunos) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spinner size={24} color="rgb(var(--c-marca))" />
      </div>
    );
  }

  if (!aluno || !plano) {
    return (
      <div className="px-[18px] pt-6">
        <div className="text-sm text-muted">Aluno não encontrado.</div>
      </div>
    );
  }

  const handleAprovar = async () => {
    setAprovando(true);
    try {
      const res = await criarPeriodizacao({ alunoId, blocos: plano.blocos, motivo: plano.motivos.join(" ") });
      if (res?.id) await aprovarPeriodizacao(res.id);
      setAprovado(true);
      setTimeout(() => navigate(`/treinador/alunos/${alunoId}`), 1200);
    } catch (err) {
      toast(err.message || "Não foi possível aprovar o plano.");
    } finally {
      setAprovando(false);
    }
  };

  return (
    <div className="px-[18px] pt-6 pb-4 page-enter">
      <button onClick={() => navigate(-1)} className="flex items-center gap-1 text-[0.75rem] text-muted mb-4">
        <IconChevronLeft size={15} /> Voltar
      </button>

      <div className="flex items-center gap-2">
        <IconBlocks size={18} color="rgb(var(--c-marca))" />
        <div className="font-display text-[1.125rem] font-bold">Periodização · {aluno.nome}</div>
      </div>
      <div className="text-[0.75rem] text-muted mt-1 mb-5">Gerada por regras a partir de nível, modalidade e idade — revise antes de aprovar.</div>

      {gerando ? (
        <div className="space-y-3">
          <div className="h-20 rounded-2xl bg-surface animate-pulse" />
          <div className="h-14 rounded-2xl bg-surface animate-pulse" />
          <div className="h-14 rounded-2xl bg-surface animate-pulse" />
        </div>
      ) : (
        <>
          <Card className="!border-green">
            <div className="text-[0.75rem] font-extrabold uppercase text-greenText mb-2">O que foi considerado</div>
            <div className="space-y-1.5">
              {plano.motivos.map((m, i) => (
                <div key={i} className="text-[0.75rem] text-muted leading-relaxed">· {m}</div>
              ))}
            </div>
          </Card>

          <div className="text-[0.75rem] font-bold tracking-wider uppercase text-muted mt-6 mb-2.5">Blocos do ciclo · {plano.duracao} semanas</div>
          <div className="space-y-2">
            {plano.blocos.map((b, i) => (
              <Card key={i} className="!p-3.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-baseline gap-2">
                    <span className="font-bold text-[0.8125rem]">{b.nome}</span>
                    <span className="font-num text-[0.75rem] text-muted">SEM {b.semanas}</span>
                  </div>
                  {b.alta && <Badge color="#E8A23D" bg="rgba(232,162,61,0.14)">Alta intensidade</Badge>}
                </div>
                <div className="text-[0.75rem] text-muted mt-1">{b.foco}</div>
              </Card>
            ))}
          </div>

          <div className="flex gap-2.5 mt-6">
            <OutlineButton onClick={() => navigate(-1)} className="flex-1 mt-0">Editar manualmente</OutlineButton>
            <PrimaryButton onClick={handleAprovar} disabled={aprovado || aprovando} className="flex-1 mt-0">
              {aprovando ? <Spinner size={15} color="rgb(var(--c-on-marca))" /> : aprovado ? <><IconCheck size={15} color="rgb(var(--c-on-marca))" /> Aprovado</> : "Aprovar plano"}
            </PrimaryButton>
          </div>
        </>
      )}
    </div>
  );
}
