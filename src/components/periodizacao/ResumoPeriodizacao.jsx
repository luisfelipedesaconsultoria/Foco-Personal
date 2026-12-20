import React from "react";
import { useNavigate } from "react-router-dom";
import { useAjustes, useDiagnosticoDoAluno } from "../../hooks/useData";
import { Card, Badge, BarraProgresso, OutlineButton, PrimaryButton, SectionLabel, Recolhe } from "../ui";
import ListaAjustes from "./ListaAjustes";
import LiberacaoDaSemana from "./LiberacaoDaSemana";
import { IconBlocks } from "../../icons";

// Aluno com treino e sem periodização: se ele já respondeu o diagnóstico, a periodização sai pronta em um toque.
function SemPeriodizacao({ alunoId }) {
  const navigate = useNavigate();
  const { data } = useDiagnosticoDoAluno(alunoId);
  const respondido = !!data?.respondido;
  return (
    <Card className="!p-3.5 mt-3">
      <div className="flex items-center gap-2 font-bold text-[0.8125rem]">
        <IconBlocks size={16} color="rgb(var(--c-marca))" /> Sem periodização
      </div>
      <div className="text-[0.75rem] text-muted mt-1 leading-relaxed">
        {respondido ? "O aluno já respondeu o diagnóstico: a periodização e os treinos saem sugeridos e você só ajusta." : "O treino fica igual toda semana. Com uma periodização, séries, repetições e cargas evoluem sozinhas, de acordo com o desempenho do aluno."}
      </div>
      <PrimaryButton onClick={() => navigate(`/treinador/alunos/${alunoId}/gerar-plano${respondido ? "?auto=1" : ""}`)} className="!min-h-[48px]" data-testid={respondido ? "montar-com-diagnostico" : undefined}>{respondido ? "Montar com o diagnóstico" : "Montar periodização"}</PrimaryButton>
    </Card>
  );
}

// Para o personal: em que semana do ciclo o aluno está, o que mudou e os ajustes que esperam por ele.
//   compacto  versão do atendimento: uma linha de situação + Ajustar, sem cartão de "montar" quando não há ciclo
export default function ResumoPeriodizacao({ alunoId, treino, compacto = false, onMudou = null }) {
  const navigate = useNavigate();
  const per = treino?.programa?.periodizacao || null;
  const { data, refetch } = useAjustes(alunoId);
  const itens = (data?.itens || []).filter((i) => i.status === "pendente" || i.status === "aviso").slice(0, 6);

  if (!treino) return null;
  if (!per && compacto) return null;
  if (!per) return <SemPeriodizacao alunoId={alunoId} />;
  // O servidor manda `semanaAtual` para o personal e `resumo.semana` para o aluno; sem nenhum dos dois, começa na semana 1 (nunca "NaN").
  const atual = Math.max(1, Math.min(Number(per.semanaAtual ?? per.resumo?.semana) || 1, per.total || 1));
  const semana = per.semanas?.[Math.min(atual - 1, (per.semanas?.length || 1) - 1)];
  if (compacto) {
    const r = per.resumo;
    return (
      <>
        <div className="rounded-[14px] bg-surface px-4 py-3" data-testid="periodizacao-atendimento">
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <div className="text-[0.6875rem] font-extrabold tracking-[0.14em] uppercase text-greenText">
                Semana {atual} de {per.total}{r?.rotuloTipo ? ` · ${r.rotuloTipo}` : ""}
              </div>
              <div className="text-[0.875rem] leading-snug mt-0.5">
                <b className="font-display">{r?.nome || semana?.nome || per.nome}</b>
                {r?.meta ? <span className="text-muted"> · {r.meta}</span> : null}
              </div>
            </div>
            <button type="button" onClick={() => navigate(`/treinador/alunos/${alunoId}/gerar-plano?editar=1`)} className="min-h-[44px] px-3.5 rounded-[12px] bg-greenDim text-greenText text-[0.8125rem] font-extrabold flex-shrink-0 toque">Ajustar</button>
          </div>
          <div className="mt-2"><BarraProgresso pct={(atual / (per.total || 1)) * 100} altura={6} rotulo="Progresso do ciclo" /></div>
          {per.fim && <div className="text-[0.8125rem] font-bold mt-2 text-greenText">Ciclo terminou: monte o próximo.</div>}
          {per.orientacao && <div className="text-[0.8125rem] text-muted leading-snug mt-2 line-clamp-2"><b className="text-ink">Sua orientação:</b> {per.orientacao}</div>}
        </div>
        {itens.length > 0 && (
          <Recolhe titulo="Ajustes para você" resumo="Sugestões do ciclo que esperam sua decisão" contagem={itens.length} data-testid="ajustes-atendimento">
            <ListaAjustes itens={itens} recarregar={refetch} mostrarAluno={false} />
          </Recolhe>
        )}
      </>
    );
  }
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
      <LiberacaoDaSemana alunoId={alunoId} per={per} onMudou={onMudou} />
      {itens.length > 0 && (
        <>
          <SectionLabel>Ajustes deste aluno</SectionLabel>
          <ListaAjustes itens={itens} recarregar={refetch} mostrarAluno={false} />
        </>
      )}
    </>
  );
}
