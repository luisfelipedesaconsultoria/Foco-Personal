import React, { useMemo } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { Titulo, NoCampo } from "../../components/Campo";
import BotaoVoltar from "../../components/BotaoVoltar";
import { Card, Avatar, EmptyState, PrimaryButton } from "../../components/ui";
import { resumoRetencao, textoDaFila } from "../../lib/retencao";
import { IconPeople, IconChevronRight } from "../../icons";

const iniciais = (nome) => String(nome || "").trim().split(/\s+/).slice(0, 2).map((p) => p[0]).join("").toUpperCase() || "?";

// Retenção: quantos alunos estão treinando e quem está esfriando. A ação (mensagem pronta, WhatsApp) fica em Atenção.
export default function Retencao() {
  const navigate = useNavigate();
  const { atencao } = useOutletContext();
  const r = useMemo(() => resumoRetencao(atencao.alunos || []), [atencao.alunos]);
  const total = r.faixas.reduce((a, f) => a + f.qtd, 0);
  const rotuloBarra = r.faixas.filter((f) => f.qtd > 0).map((f) => `${f.rotulo} ${f.qtd}`).join(", ");

  return (
    <div className="px-[18px] pt-5 pb-8 page-enter" data-testid="retencao">
      <BotaoVoltar onClick={() => navigate("/treinador/mais")}>Mais</BotaoVoltar>
      <Titulo>Retenção</Titulo>
      <NoCampo>
        <div className="text-[0.8125rem] font-bold opacity-80">Quem está treinando e quem está esfriando</div>
      </NoCampo>

      {total === 0 ? (
        <div className="mt-6">
          <EmptyState icon={IconPeople} title="Ainda não há o que medir" description="Quando seus alunos ativos tiverem treino atribuído, aqui aparece quantos estão treinando e quem está esfriando." acao={<PrimaryButton onClick={() => navigate("/treinador/treinos")}>Ver treinos</PrimaryButton>} />
        </div>
      ) : (
        <>
          <Card className="mt-4 !p-4">
            <div className="flex items-end gap-3">
              <span className="numeral text-[3.25rem] leading-none" data-testid="retencao-pct">{r.pct}%</span>
              <span className="text-[0.8125rem] text-muted pb-1.5 leading-snug">dos alunos com treino<br />treinaram nos últimos 6 dias</span>
            </div>
            <div className="flex h-3 mt-3 rounded-[6px] overflow-hidden gap-[2px]" role="img" aria-label={`Alunos por situação: ${rotuloBarra}`}>
              {r.faixas.map((f) => (f.qtd > 0 ? <div key={f.chave} style={{ width: `${(f.qtd / total) * 100}%`, background: f.cor }} /> : null))}
            </div>
            <ul className="mt-3 divide-y divide-line">
              {r.faixas.map((f) => (
                <li key={f.chave} className="flex items-center gap-3 py-2">
                  <span className="w-3 h-3 rounded-[3px] flex-shrink-0" style={{ background: f.cor, opacity: f.qtd ? 1 : 0.35 }} aria-hidden="true" />
                  <span className="flex-1 min-w-0">
                    <span className="block text-[0.875rem] font-bold">{f.rotulo}</span>
                    <span className="block text-[0.75rem] text-muted">{f.detalhe}</span>
                  </span>
                  <span className="numeral text-[1.25rem]">{f.qtd}</span>
                </li>
              ))}
            </ul>
            {r.semTreino > 0 && (
              <button onClick={() => navigate("/treinador/treinos")} className="mt-1 w-full min-h-[44px] flex items-center gap-2 text-left text-[0.8125rem] text-muted toque">
                <span className="flex-1"><b className="text-ink">{r.semTreino}</b> {r.semTreino === 1 ? "aluno ativo está" : "alunos ativos estão"} sem treino atribuído (não entram na conta)</span>
                <IconChevronRight size={14} />
              </button>
            )}
          </Card>

          {r.fila.length > 0 && (
            <>
              <div className="f-secao mt-6"><h2>Quem mais precisa de você</h2></div>
              <div data-testid="retencao-fila">
                {r.fila.slice(0, 5).map((a) => (
                  <button key={a.id} onClick={() => navigate(`/treinador/alunos/${a.id}`)} className="f-linha !py-2.5 toque">
                    <Avatar initials={iniciais(a.nome)} src={a.fotoUrl} size={40} />
                    <span className="g">
                      <b className="!text-[0.875rem]">{a.nome}</b>
                      <span className="s" style={{ color: a.faixa === "risco" ? "rgb(var(--c-coral))" : undefined }}>{textoDaFila(a)}</span>
                    </span>
                    <IconChevronRight size={15} color="rgb(var(--c-muted))" />
                  </button>
                ))}
              </div>
              <PrimaryButton seta onClick={() => navigate("/treinador/atencao")}>Ver quem chamar e a mensagem pronta</PrimaryButton>
            </>
          )}
        </>
      )}
    </div>
  );
}
