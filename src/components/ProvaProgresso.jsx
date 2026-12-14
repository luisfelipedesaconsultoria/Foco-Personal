import React, { useState } from "react";
import { useProgresso, useAvisarProgresso } from "../hooks/useData";
import { useToast } from "./Toast";
import { Card, Chip, EmptyState, ErrorState, Spinner } from "./ui";
import { useAuth } from "../hooks/useAuth";
import CompartilharImagem from "./CompartilharImagem";
import { identidadeDoAluno } from "../lib/cartaoImagem";
import { formatarDataBR } from "../lib/avaliacoes";
import { IconTrend } from "../icons";

const virgula = (n) => String(n).replace(".", ",");
const sinal = (d) => `${d > 0 ? "+" : d < 0 ? "−" : ""}${virgula(Math.abs(d))}`;
const COR_SITUACAO = { melhorou: "text-greenText", piorou: "text-coral", mudou: "text-muted", igual: "text-muted" };

function tempo(dias) {
  if (dias < 14) return `${dias} ${dias === 1 ? "dia" : "dias"}`;
  if (dias < 60) return `${Math.round(dias / 7)} semanas`;
  const m = Math.round(dias / 30);
  return `${m} ${m === 1 ? "mês" : "meses"}`;
}

// Dados do cartão para compartilhar: o maior destaque em número grande, e as medidas e cargas em linhas.
// Medidas e cargas são pessoais: o aluno escolhe se aparecem (ao ocultar, o cartão só diz quantos indicadores melhoraram).
function dadosDoCartao(c, aluno) {
  const bom = (s) => (s === "melhorou" ? true : s === "piorou" ? false : null);
  const melhor = c.medidas.find((m) => m.situacao === "melhorou");
  const carga = [...c.cargas].sort((a, b) => b.variacaoPct - a.variacaoPct)[0];
  let destaque = null;
  if (melhor) destaque = { rotulo: `${melhor.rotulo} em ${tempo(c.dias)}`, valor: `${sinal(melhor.delta)} ${melhor.unidade}` };
  else if (carga && carga.variacaoPct > 0) destaque = { rotulo: `${carga.nome} em ${tempo(c.dias)}`, valor: `+${Math.round(carga.variacaoPct)}%` };
  const linhas = [
    ...c.medidas.map((m) => ({ rotulo: m.rotulo, valor: `${virgula(m.depois)} ${m.unidade}`, delta: m.situacao === "igual" ? null : m.delta, bom: bom(m.situacao) })),
    ...c.cargas.map((x) => ({ rotulo: x.nome, valor: `${virgula(x.depois.carga)} kg`, delta: x.variacaoPct ? Math.round(x.variacaoPct) : null, bom: x.variacaoPct > 0 ? true : x.variacaoPct < 0 ? false : null })),
  ];
  return {
    titulo: "Minha evolução",
    subtitulo: `${formatarDataBR(c.de)} a ${formatarDataBR(c.ate)} · ${tempo(c.dias)}`,
    destaque,
    linhas,
    identidade: identidadeDoAluno(aluno),
  };
}

// Foto antes e depois, lado a lado, na mesma posição.
function FotosLadoALado({ fotos }) {
  return (
    <div className="mt-4">
      <div className="text-[0.6875rem] font-extrabold tracking-wider uppercase text-muted mb-2">Fotos · {fotos.rotulo}</div>
      <div className="grid grid-cols-2 gap-2.5">
        {[["Antes", fotos.antes], ["Depois", fotos.depois]].map(([rotulo, f]) => (
          <figure key={rotulo} className="m-0">
            <div className="aspect-[3/4] rounded-2xl bg-surface2 border border-line overflow-hidden">
              <img src={f.url} alt={`${rotulo}: ${fotos.rotulo}`} className="w-full h-full object-cover" />
            </div>
            <figcaption className="text-[0.75rem] text-muted mt-1.5 text-center">
              <b className="text-ink">{rotulo}</b> · {formatarDataBR(f.data)}
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}

// Prova de progresso: uma tela só, lida em 10 segundos. Uma frase de destaque, o que mudou nas medidas, nas cargas e nas fotos.
// Sai do que o app já guarda (avaliações, evolução do corpo e séries de treino): ninguém monta nada à mão.
export default function ProvaProgresso({ alunoId, modo = "aluno", nome, onRegistrar }) {
  const { data, loading, error, reload } = useProgresso(alunoId);
  const avisar = useAvisarProgresso();
  const toast = useToast();
  const { profile } = useAuth();
  const [janela, setJanela] = useState("inicio");
  const [avisando, setAvisando] = useState(false);
  const ehAluno = modo === "aluno";

  if (loading && !data) {
    return (
      <div className="flex justify-center py-14" aria-busy="true" aria-label="Carregando">
        <Spinner size={22} color="rgb(var(--c-marca))" />
      </div>
    );
  }
  if (error && !data) return <ErrorState message={error} onRetry={reload} />;

  if (!data?.possui) {
    return (
      <EmptyState
        icon={IconTrend}
        title={ehAluno ? "Sua evolução começa na primeira avaliação" : "Ainda não há avaliação registrada"}
        description={ehAluno ? "Registre peso e medidas (leva 2 minutos). A cada nova avaliação você vê o que mudou." : "Registre a primeira avaliação na aba Avaliações. A partir da segunda, a comparação aparece aqui."}
        acao={
          ehAluno && onRegistrar ? (
            <button onClick={onRegistrar} className="mt-3 min-h-[44px] px-5 rounded-full bg-green text-onGreen text-[0.8125rem] font-extrabold">
              Registrar minha avaliação
            </button>
          ) : null
        }
      />
    );
  }

  if (!data.inicio) {
    return (
      <Card className="!p-5 text-center">
        <div className="font-display font-bold text-[1.0625rem]">{ehAluno ? "Seu ponto de partida está registrado" : "Ponto de partida registrado"}</div>
        <div className="text-[0.8125rem] text-muted mt-2 leading-relaxed">
          {ehAluno ? "Na próxima avaliação você vê, lado a lado, o que mudou nas medidas, nas cargas e nas fotos." : `Na próxima avaliação${nome ? ` de ${nome.split(" ")[0]}` : ""}, a comparação aparece aqui sozinha.`}
        </div>
      </Card>
    );
  }

  const c = janela === "ultima" && data.ultima ? data.ultima : data.inicio;
  const enviarAviso = async () => {
    setAvisando(true);
    try {
      await avisar(alunoId);
      toast(`Aviso enviado${nome ? ` para ${nome.split(" ")[0]}` : ""}.`, "ok");
    } catch (err) {
      toast(err.message || "Não foi possível avisar.");
    } finally {
      setAvisando(false);
    }
  };

  return (
    <div>
      {data.ultima && (
        <div className="fileira mb-3" role="group" aria-label="Período da comparação">
          <Chip ativo={janela === "inicio"} onClick={() => setJanela("inicio")}>Desde o início</Chip>
          <Chip ativo={janela === "ultima"} onClick={() => setJanela("ultima")}>Desde a última avaliação</Chip>
        </div>
      )}

      <Card featured className="!p-5">
        <div className="text-[0.6875rem] font-extrabold tracking-wider uppercase text-greenText">{ehAluno ? "Sua evolução" : `Evolução${nome ? ` de ${nome.split(" ")[0]}` : ""}`}</div>
        <div className="font-display text-[1.3125rem] font-bold leading-snug mt-1.5" data-testid="destaque-progresso">{c.destaque}</div>
        <div className="text-[0.75rem] text-muted mt-2.5">
          {formatarDataBR(c.de)} a {formatarDataBR(c.ate)} · {tempo(c.dias)}
          {c.treinos > 0 ? ` · ${c.treinos} ${c.treinos === 1 ? "treino" : "treinos"} feitos` : ""}
        </div>
      </Card>

      {c.medidas.length > 0 && (
        <>
          <div className="text-[0.6875rem] font-extrabold tracking-wider uppercase text-muted mt-5 mb-2">Medidas</div>
          <div className="grid grid-cols-2 gap-2.5">
            {c.medidas.map((m) => (
              <Card key={m.chave} className="!p-3.5">
                <div className="text-[0.75rem] font-bold uppercase tracking-wide text-muted">{m.rotulo}</div>
                <div className="font-num text-[1.125rem] mt-1">
                  {virgula(m.antes)} <span className="text-muted">→</span> {virgula(m.depois)}
                  <span className="text-[0.75rem] text-muted"> {m.unidade}</span>
                </div>
                <div className={`text-[0.75rem] font-bold mt-1 ${COR_SITUACAO[m.situacao]}`}>
                  {m.situacao === "igual" ? "Igual" : `${sinal(m.delta)} ${m.unidade}`}
                </div>
              </Card>
            ))}
          </div>
        </>
      )}

      {c.cargas.length > 0 && (
        <>
          <div className="text-[0.6875rem] font-extrabold tracking-wider uppercase text-muted mt-5 mb-2">Cargas</div>
          <Card className="!py-1 !px-3.5 divide-y divide-line">
            {c.cargas.map((x) => (
              <div key={x.nome} className="flex items-center gap-3 py-3">
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-[0.875rem] break-words">{x.nome}</div>
                  <div className="text-[0.75rem] text-muted mt-0.5">
                    {virgula(x.antes.carga)} kg × {x.antes.reps} <span>→</span> {virgula(x.depois.carga)} kg × {x.depois.reps}
                  </div>
                </div>
                <div className={`font-num text-[0.9375rem] ${x.variacaoPct > 0 ? "text-greenText" : x.variacaoPct < 0 ? "text-coral" : "text-muted"}`}>
                  {x.variacaoPct > 0 ? "+" : x.variacaoPct < 0 ? "−" : ""}
                  {Math.abs(Math.round(x.variacaoPct))}%
                </div>
              </div>
            ))}
          </Card>
        </>
      )}

      {c.fotos && <FotosLadoALado fotos={c.fotos} />}

      {ehAluno && (c.medidas.length > 0 || c.cargas.length > 0) && (
        <CompartilharImagem
          tipo="avaliacao"
          sensivel
          nomeArquivo="minha-evolucao"
          titulo="Minha evolução"
          rotulo="Compartilhar minha evolução"
          className="mt-5 min-h-[48px] w-full rounded-2xl bg-surface2 font-extrabold text-[0.875rem] text-greenText toque inline-flex items-center justify-center gap-2"
          dados={dadosDoCartao(c, profile?.aluno)}
        />
      )}

      {!ehAluno && (
        <button onClick={enviarAviso} disabled={avisando} className="mt-5 min-h-[48px] w-full rounded-2xl bg-green text-onGreen font-extrabold text-[0.875rem] toque disabled:opacity-60">
          Avisar {nome ? nome.split(" ")[0] : "o aluno"} que a evolução está pronta
        </button>
      )}
    </div>
  );
}
