import React from "react";
import { useNavigate } from "react-router-dom";
import { useAjustes } from "../../hooks/useData";
import { Card, Badge, BarraProgresso, OutlineButton, PrimaryButton, SectionLabel } from "../ui";
import ListaAjustes from "./ListaAjustes";
import { IconBlocks } from "../../icons";

// Na ficha do aluno: em que semana do ciclo ele está, o que mudou e os ajustes que esperam o personal.
export default function ResumoPeriodizacao({ alunoId, treino }) {
  const navigate = useNavigate();
  const per = treino?.programa?.periodizacao || null;
  const { data, refetch } = useAjustes(alunoId);
  const itens = (data?.itens || []).filter((i) => i.status === "pendente" || i.status === "aviso").slice(0, 6);

  if (!treino) return null;
  if (!per) {
    return (
      <Card className="!p-3.5 mt-3">
        <div className="flex items-center gap-2 font-bold text-[0.8125rem]">
          <IconBlocks size={16} color="rgb(var(--c-marca))" /> Sem periodização
        </div>
        <div className="text-[0.75rem] text-muted mt-1 leading-relaxed">O treino fica igual toda semana. Com uma periodização, séries, repetições e cargas evoluem sozinhas, de acordo com o desempenho do aluno.</div>
        <PrimaryButton onClick={() => navigate(`/treinador/alunos/${alunoId}/gerar-plano`)} className="!min-h-[48px]">Montar periodização</PrimaryButton>
      </Card>
    );
  }
  // O servidor manda `semanaAtual` para o personal e `resumo.semana` para o aluno; sem nenhum dos dois, começa na semana 1 (nunca "NaN").
  const atual = Math.max(1, Math.min(Number(per.semanaAtual ?? per.resumo?.semana) || 1, per.total || 1));
  const semana = per.semanas?.[Math.min(atual - 1, (per.semanas?.length || 1) - 1)];
  return (
    <>
      <Card className="!p-3.5 mt-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="font-bold text-[0.8125rem] break-words">{per.nome}</div>
            <div className="text-[0.75rem] text-muted mt-0.5">
              Semana {atual} de {per.total}
              {semana ? ` · ${semana.nome}` : ""}
            </div>
          </div>
          <div className="flex flex-col items-end gap-1 flex-shrink-0">
            {per.fim && <Badge color="#5FA8FF" bg="rgba(95,168,255,0.16)">Ciclo terminou</Badge>}
            {per.retorno && <Badge color="rgb(var(--c-muted))" bg="rgba(124,135,148,0.2)">Voltando de pausa</Badge>}
          </div>
        </div>
        <div className="mt-3">
          <BarraProgresso pct={(atual / (per.total || 1)) * 100} altura={8} rotulo="Progresso do ciclo" />
        </div>
        {per.orientacao && (
          <div className="mt-3 rounded-[14px] bg-surface2 px-3.5 py-2.5 text-[0.8125rem] leading-relaxed">
            <div className="text-[0.6875rem] font-extrabold tracking-wider uppercase text-greenText">Orientação fixada para o aluno</div>
            <div className="mt-1 whitespace-pre-line">{per.orientacao}</div>
          </div>
        )}
        <OutlineButton onClick={() => navigate(`/treinador/alunos/${alunoId}/gerar-plano?editar=1`)}>Ajustar periodização</OutlineButton>
      </Card>
      {itens.length > 0 && (
        <>
          <SectionLabel>Ajustes deste aluno</SectionLabel>
          <ListaAjustes itens={itens} recarregar={refetch} mostrarAluno={false} />
        </>
      )}
    </>
  );
}
