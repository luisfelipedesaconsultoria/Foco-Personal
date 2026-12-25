import React from "react";
import { Card } from "./ui";
import { IconCheck } from "../icons";
import { useJornada } from "../hooks/useResultados";
import { useResumoDe, useProgresso } from "../hooks/useData";
import { marcosDaJornada } from "../lib/jornadaVisivel";

const COR = { base: "rgb(var(--cor-azul-texto))", progressao: "rgb(var(--cor-sucesso-texto))", pico: "rgb(var(--cor-laranja-texto))", leve: "rgb(var(--cor-texto-2))" };

// A jornada em uma linha do tempo, só para olhar: as fases do ciclo com nome humano, onde está, o que vem a seguir e os marcos.
// O personal vê a do aluno na Evolução da ficha; o aluno vê a dele na Evolução. Sem ciclo (aluno avulso, por exemplo), some.
// `quem="personal"` é a versão compacta (barra e uma linha): na ficha, o essencial vem primeiro e o texto longo e os marcos são do aluno.
export function LinhaDaJornada({ jornada, marcos, quem = "aluno", nome = "", className = "" }) {
  if (!jornada) return null;
  const { fases, atual, proxima } = jornada;
  const compacto = quem === "personal";
  const titulo = quem === "aluno" ? "Sua jornada" : `Jornada${nome ? ` de ${nome.split(" ")[0]}` : ""}`;
  return (
    <Card className={`${compacto ? "!p-3.5" : "!p-4"} ${className}`} data-testid="jornada-visivel">
      <div className="flex items-baseline justify-between gap-3">
        <div className="text-selo font-extrabold tracking-wider uppercase text-marca-texto">{titulo}</div>
        <div className="font-num text-apoio text-texto-2" data-testid="jornada-semana">{jornada.terminou ? "Ciclo concluído" : `Semana ${jornada.semanaAtual} de ${jornada.total}`}</div>
      </div>

      <div role="img" aria-label={jornada.resumo} className="flex gap-1 mt-3" data-testid="jornada-barra">
        {fases.map((f) => (
          <div key={`${f.tipo}-${f.de}`} style={{ flexGrow: f.semanas, flexBasis: 0 }} className="min-w-0">
            <div className="h-2.5 rounded-full" style={{ background: f.estado === "proxima" ? "rgb(var(--cor-linha))" : COR[f.tipo] || COR.progressao, opacity: f.estado === "feita" ? 0.55 : 1, outline: f.estado === "atual" ? `2px solid ${COR[f.tipo] || COR.progressao}` : "none", outlineOffset: 2 }} />
            <div className={`text-selo mt-1.5 truncate ${f.estado === "atual" ? "font-extrabold text-texto" : "font-bold text-texto-2"}`}>{f.rotulo}</div>
          </div>
        ))}
      </div>

      {compacto ? (
        <div className="text-apoio mt-2.5 leading-snug" data-testid="jornada-onde">
          {jornada.terminou ? <b>Ciclo concluído: o próximo sai deste resultado.</b> : atual && <><b>Em: {atual.rotulo}</b>{proxima ? `. A seguir: ${proxima.rotulo}, na semana ${proxima.de}` : ""}</>}
        </div>
      ) : (
        <>
          {atual && (
            <div className="mt-3" data-testid="jornada-onde">
              <div className="text-corpo font-bold">Você está em: {atual.rotulo}</div>
              <div className="text-apoio text-texto-2 leading-snug mt-0.5">{atual.texto}</div>
            </div>
          )}
          {jornada.terminou && <div className="mt-3 text-corpo font-bold">Você concluiu o ciclo. O próximo é montado a partir deste resultado.</div>}
          {proxima && (
            <div className="text-apoio mt-2 leading-snug" data-testid="jornada-seguir">
              <b>A seguir:</b> {proxima.rotulo}, a partir da semana {proxima.de}
            </div>
          )}
        </>
      )}

      {!compacto && marcos && marcos.marcos.length > 0 && (
        <ul className="mt-3 pt-3 border-t border-linha space-y-1.5" aria-label="Marcos do caminho" data-testid="jornada-marcos">
          {marcos.marcos.map((m) => (
            <li key={m.id} className="flex items-center gap-2.5 text-apoio">
              <span className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0" style={m.feito ? { background: "rgb(var(--cor-marca))", color: "rgb(var(--cor-on-marca))" } : { border: "1.5px solid rgb(var(--cor-linha))" }} aria-hidden="true">
                {m.feito && <IconCheck size={11} />}
              </span>
              <span className={m.feito ? "font-bold" : "text-texto-2"}>{m.titulo}{m.feito ? "" : ", a seguir"}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

// Com os próprios dados: `alunoId` é do personal olhando um aluno; o aluno não passa nada.
export default function JornadaVisivel({ alunoId, nome, quem = "aluno", className = "" }) {
  const { jornada } = useJornada(alunoId);
  const resumo = useResumoDe(alunoId);
  const progresso = useProgresso(alunoId);
  if (!jornada) return null;
  const marcos = marcosDaJornada({ treinos: resumo.data?.totalSessoes, avaliacoes: progresso.data?.registros, semanasSeguidas: resumo.data?.semanasSeguidas });
  return <LinhaDaJornada jornada={jornada} marcos={marcos} quem={quem} nome={nome} className={className} />;
}
