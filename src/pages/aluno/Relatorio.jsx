import React from "react";
import NotasDoCheckin from "../../components/NotasDoCheckin";
import { useNavigate, useOutletContext, useParams } from "react-router-dom";
import { usePeriodos } from "../../hooks/useData";
import { Card, SectionLabel, Spinner } from "../../components/ui";
import CompartilharImagem from "../../components/CompartilharImagem";
import { identidadeDoAluno } from "../../lib/cartaoImagem";
import BotaoVoltar from "../../components/BotaoVoltar";
import { CORES } from "../../lib/cores";

export default function Relatorio() {
  const { aluno } = useOutletContext();
  const { periodoId } = useParams();
  const navigate = useNavigate();
  const { data: periodos, loading } = usePeriodos(aluno.id);

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Spinner size={22} color="rgb(var(--cor-marca))" />
      </div>
    );
  }

  const idx = (periodos || []).findIndex((p) => p.id === periodoId);
  const p = periodos?.[idx];
  const prev = periodos?.[idx - 1];
  if (!p) {
    return (
      <div className="px-[18px] pt-6">
        <BotaoVoltar onClick={() => navigate(-1)}>Voltar</BotaoVoltar>
        <div className="text-sm text-texto-2">Relatório não encontrado.</div>
      </div>
    );
  }

  const deltaPeso = prev && p.peso != null && prev.peso != null ? (p.peso - prev.peso).toFixed(1) : null;
  const maxPeso = Math.max(...periodos.map((pp) => pp.peso || 0), 1);

  return (
    <div className="px-[18px] pt-6 pb-6 page-enter">
      <BotaoVoltar onClick={() => navigate(-1)}>Voltar</BotaoVoltar>
      <div className="font-display text-numero-medio font-bold">Relatório — {p.label}</div>
      <CompartilharImagem
        tipo="relatorio"
        sensivel
        nomeArquivo="relatorio"
        titulo={`Relatório — ${p.label}`}
        className="mb-3 inline-flex items-center gap-1.5 min-h-[44px] text-apoio font-bold text-marca-texto"
        dados={{
          titulo: p.label,
          grande: deltaPeso !== null ? `${deltaPeso > 0 ? "+" : "−"}${String(Math.abs(deltaPeso)).replace(".", ",")}` : p.peso != null ? String(p.peso).replace(".", ",") : "—",
          legenda: deltaPeso !== null ? "kg no período" : "kg registrados",
          barras: periodos.map((pp) => ({ valor: pp.peso || 0, rotulo: String(pp.label || "").split(" ")[0], destaque: pp.id === p.id })),
          linhas: [p.gordura != null ? `${String(p.gordura).replace(".", ",")}% de gordura` : null, p.engajamento != null ? `${p.engajamento}% de engajamento` : null].filter(Boolean),
          identidade: identidadeDoAluno(aluno),
        }}
      />

      <div className="flex gap-2 flex-wrap mb-4">
        {periodos.map((pp) => (
          <button
            key={pp.id}
            onClick={() => navigate(`/aluno/avaliacao/relatorio/${pp.id}`)}
            className={`text-legenda font-bold px-3.5 py-2 rounded-controle border ${
              pp.id === p.id ? "bg-marca-fraca border-marca text-marca-texto" : "bg-superficie border-linha text-texto-2"
            }`}
          >
            {pp.label?.split(" ")[0]}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <Card className="!p-3.5">
          <div className="font-num text-titulo">{deltaPeso !== null ? `${deltaPeso > 0 ? "+" : ""}${deltaPeso}kg` : p.peso != null ? `${p.peso}kg` : "—"}</div>
          <div className="text-legenda text-texto-2">{deltaPeso !== null ? "Variação no período" : "Peso registrado"}</div>
        </Card>
        <Card className="!p-3.5">
          <div className="font-num text-titulo">{p.engajamento ?? "—"}%</div>
          <div className="text-legenda text-texto-2">Engajamento com avisos</div>
        </Card>
        <Card className="!p-3.5">
          <div className="font-num text-titulo capitalize">{p.pagamentoStatus || "—"}</div>
          <div className="text-legenda text-texto-2">Status pagamento</div>
        </Card>
        <Card className="!p-3.5">
          <div className="font-num text-titulo">{p.gordura ?? "—"}%</div>
          <div className="text-legenda text-texto-2">Percentual de gordura</div>
        </Card>
      </div>

      <SectionLabel>Evolução no período</SectionLabel>
      <Card className="!p-4">
        <div className="flex items-end gap-2.5 h-36">
          {periodos.map((pp) => (
            <div key={pp.id} className="flex-1 flex flex-col items-center gap-1.5">
              <div className="text-legenda text-texto-2">{pp.peso != null ? `${pp.peso}kg` : "—"}</div>
              <div
                className="w-full rounded-t-selo"
                style={{ height: `${((pp.peso || 0) / maxPeso) * 100}px`, background: pp.id === p.id ? "rgb(var(--cor-marca))" : CORES.neutro }}
              />
              <div className="text-legenda text-texto-2">{pp.label?.split(" ")[0]}</div>
            </div>
          ))}
        </div>
      </Card>

      <SectionLabel>Feedback enviado</SectionLabel>
      <Card className="!p-3.5">
        <NotasDoCheckin ratings={p.ratings} />
      </Card>
      {p.quote && (
        <Card className="!p-3.5 !border-l-4 !border-l-green mt-2.5 rounded-l-none">
          <div className="text-legenda italic text-texto/85 leading-relaxed">"{p.quote}"</div>
          <div className="text-legenda text-texto-2 mt-2">Enviado durante {p.label}</div>
        </Card>
      )}

      <SectionLabel>Observações do treinador</SectionLabel>
      <Card className="!p-3.5 text-legenda text-texto/85 leading-relaxed">
        {p.notasTreinador || "Sem observações registradas neste período."}
      </Card>
    </div>
  );
}
