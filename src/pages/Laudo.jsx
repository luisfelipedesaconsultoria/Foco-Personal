import React from "react";
import { useNavigate, useParams, useOutletContext } from "react-router-dom";
import { useAvaliacoes, useAlunos } from "../hooks/useData";
import { useAuth } from "../hooks/useAuth";
import { Spinner, ErrorState } from "../components/ui";
import { camposDaAvaliacao, tipoDoCampo, linhasResultado, formatarDataBR } from "../lib/avaliacoes";
import { IconChevronLeft } from "../icons";

const num = (n) => String(n).replace(".", ",");
const mostrar = (c, v) => (tipoDoCampo(c) === "escala" ? `${v} de 5` : tipoDoCampo(c) === "sim_nao" ? (v ? "Sim" : "Não") : tipoDoCampo(c) === "texto" ? v : `${num(v)} ${c.unit || ""}`.trim());

// Laudo da avaliação: página limpa para salvar em PDF ou imprimir, com a marca do personal, as medidas
// (e o que mudou desde a anterior), as fotos e o comentário. Serve ao personal e ao aluno.
export default function Laudo() {
  const { alunoId, id } = useParams();
  const navigate = useNavigate();
  const { role } = useAuth();
  const ctx = useOutletContext() || {};
  const { data: avaliacoes, loading, error } = useAvaliacoes(alunoId);
  const { data: alunos } = useAlunos();
  if (loading) return <div className="flex justify-center py-16"><Spinner size={22} color="rgb(var(--c-marca))" /></div>;
  const lista = avaliacoes || [];
  const av = lista.find((a) => a.id === id);
  if (error || !av) return <div className="px-[18px] pt-6"><ErrorState message={error || "Avaliação não encontrada."} onRetry={() => navigate(-1)} /></div>;

  const aluno = role === "treinador" ? (alunos || []).find((a) => a.id === alunoId) : ctx.aluno;
  const marca = ctx.treinador?.marca || ctx.aluno?.marca || ctx.treinador?.nome || ctx.aluno?.treinadorNome || "Foco Personal";
  const personal = ctx.treinador?.nome || ctx.aluno?.treinadorNome || "";
  const anterior = lista.find((x) => x.tipo === av.tipo && (x.data < av.data || (x.data === av.data && x.criadoEm < av.criadoEm)));
  const campos = camposDaAvaliacao(av).filter((c) => tipoDoCampo(c) !== "foto" && av.medidas?.[c.key] !== undefined);
  const fotos = (av.fotos || []).filter((f) => f.url);
  const resultado = linhasResultado(av.resultado);

  return (
    <div className="px-[18px] pt-4 pb-8 page-enter">
      <button onClick={() => navigate(-1)} className="nao-imprimir inline-flex items-center gap-1 min-h-[44px] text-[0.8125rem] font-bold text-muted -ml-1">
        <IconChevronLeft size={14} /> Voltar
      </button>
      <header className="flex items-center gap-3">
        <img src="/logo.png" alt="" width="40" height="40" className="rounded-[12px] flex-shrink-0" />
        <div>
          <div className="text-[0.75rem] uppercase tracking-wider text-muted">{marca}</div>
          <h1 className="font-display text-[1.375rem] font-bold leading-tight">Laudo de avaliação física</h1>
        </div>
      </header>
      <div className="mt-4 text-[0.875rem] leading-relaxed">
        <div><span className="text-muted">Aluno: </span><b>{aluno?.nome || "—"}</b>{aluno?.idade ? `, ${aluno.idade} anos` : ""}</div>
        <div><span className="text-muted">Avaliação: </span><b>{av.nomeModelo}</b> · {formatarDataBR(av.data)}</div>
      </div>

      {fotos.length > 0 && (
        <div className="grid grid-cols-3 gap-2 mt-4">
          {fotos.map((f) => (
            <figure key={f.campo} className="m-0">
              <img src={f.url} alt={f.rotulo} className="w-full aspect-[3/4] object-cover rounded-xl border border-line" />
              <figcaption className="text-[0.75rem] text-muted text-center mt-1">{f.rotulo}</figcaption>
            </figure>
          ))}
        </div>
      )}

      {campos.length > 0 && (
        <table className="w-full mt-5 text-[0.875rem] border-collapse">
          <thead>
            <tr className="text-left text-[0.75rem] uppercase tracking-wide text-muted">
              <th className="py-1.5 font-bold">Medida</th>
              <th className="py-1.5 font-bold text-right">Agora</th>
              {anterior && <th className="py-1.5 font-bold text-right">Antes</th>}
            </tr>
          </thead>
          <tbody>
            {campos.map((c) => (
              <tr key={c.key} className="border-t border-line">
                <td className="py-2">{c.label}</td>
                <td className="py-2 text-right font-bold">{mostrar(c, av.medidas[c.key])}</td>
                {anterior && <td className="py-2 text-right text-muted">{anterior.medidas?.[c.key] !== undefined ? mostrar(c, anterior.medidas[c.key]) : "—"}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {resultado.length > 0 && (
        <div className="mt-4 rounded-[14px] bg-greenDim px-4 py-3 space-y-1">
          {resultado.map((l) => (
            <div key={l.rotulo} className="flex justify-between gap-3 text-[0.875rem]">
              <span className="text-greenText font-bold">{l.rotulo}</span>
              <span className="font-bold text-right">{l.valor}{l.nota ? ` · ${l.nota}` : ""}</span>
            </div>
          ))}
        </div>
      )}
      {av.observacoes && <p className="text-[0.875rem] text-muted mt-4">Observações: “{av.observacoes}”</p>}
      {av.comentarioTreinador && (
        <div className="mt-4 border border-line rounded-[14px] px-4 py-3">
          <div className="text-[0.75rem] font-bold text-greenText">Parecer do personal</div>
          <p className="text-[0.9375rem] mt-1 leading-relaxed">{av.comentarioTreinador}</p>
        </div>
      )}
      <div className="mt-10 pt-3 border-t border-line text-[0.8125rem] text-muted">{personal ? `${personal} · ` : ""}Personal trainer</div>
      <div className="text-[0.6875rem] text-muted mt-1">Emitido pelo Foco Personal. As estimativas (IMC, % de gordura, VO2) são referências e não substituem avaliação médica.</div>

      <button onClick={() => window.print()} className="nao-imprimir mt-6 w-full min-h-[52px] rounded-[14px] bg-green text-onGreen font-extrabold text-[0.9375rem]">
        Salvar em PDF ou imprimir
      </button>
    </div>
  );
}
