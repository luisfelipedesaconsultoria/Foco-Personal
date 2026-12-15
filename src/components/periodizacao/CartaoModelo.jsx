import React from "react";
import { Card, Badge } from "../ui";
import { IconBlocks } from "../../icons";

const EVIDENCIA = {
  forte: { rotulo: "Evidência forte", cor: "rgb(var(--c-sucesso-texto))", fundo: "rgba(46,158,106,0.14)" },
  moderada: { rotulo: "Evidência moderada", cor: "rgb(var(--c-atencao-texto))", fundo: "rgba(232,162,61,0.16)" },
  limitada: { rotulo: "Evidência limitada", cor: "rgb(var(--c-muted))", fundo: "rgba(124,135,148,0.18)" },
};

export const rotuloEvidencia = (nivel) => EVIDENCIA[nivel]?.rotulo || "Evidência";

// Explica a periodização para o personal: o que é, por que foi indicada, para quem serve, quando evitar e o quanto a
// ciência sustenta. O aluno nunca vê isso, só o resultado semana a semana.
export default function CartaoModelo({ modelo, motivos, tituloMotivos = "Por que esta", destaque = false, aberto = false, acaoLabel, onAcao }) {
  if (!modelo) return null;
  const ev = EVIDENCIA[modelo.evidencia?.nivel] || EVIDENCIA.limitada;
  return (
    <Card featured={destaque} className="!p-4">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-[14px] flex items-center justify-center flex-shrink-0 bg-greenDim text-greenText">
          <IconBlocks size={18} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="font-display font-bold text-[1rem] leading-snug">{modelo.nome}</div>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            <Badge color={ev.color || ev.cor} bg={ev.fundo}>{ev.rotulo}</Badge>
            {modelo.semanasPadrao && <Badge color="rgb(var(--c-muted))" bg="rgb(var(--c-surface2))">{modelo.semanasPadrao} semanas</Badge>}
          </div>
        </div>
      </div>

      <p className="text-[0.8125rem] text-muted leading-relaxed mt-3">{modelo.resumo}</p>

      {motivos?.length > 0 && (
        <div className="mt-3 rounded-[14px] bg-surface2 px-3.5 py-2.5">
          <div className="text-[0.6875rem] font-extrabold tracking-wider uppercase text-greenText">{tituloMotivos}</div>
          {motivos.map((m, i) => (
            <div key={i} className="text-[0.8125rem] leading-relaxed mt-1">· {m}</div>
          ))}
        </div>
      )}

      <details className="mt-3 group" open={aberto}>
        <summary className="cursor-pointer min-h-[40px] flex items-center text-[0.8125rem] font-bold text-greenText">Entender melhor</summary>
        <div className="space-y-3 text-[0.8125rem] leading-relaxed pt-1">
          {modelo.comoFunciona?.length > 0 && (
          <div>
            <div className="text-[0.6875rem] font-extrabold tracking-wider uppercase text-muted">Como funciona</div>
            <ul className="mt-1 space-y-1">
              {(modelo.comoFunciona || []).map((c, i) => (
                <li key={i}>· {c}</li>
              ))}
            </ul>
          </div>
          )}
          {modelo.paraQuem && (
          <div>
            <div className="text-[0.6875rem] font-extrabold tracking-wider uppercase text-muted">Para quem serve</div>
            <p className="mt-1">{modelo.paraQuem}</p>
          </div>
          )}
          {modelo.evitar && (
          <div>
            <div className="text-[0.6875rem] font-extrabold tracking-wider uppercase text-muted">Quando evitar</div>
            <p className="mt-1">{modelo.evitar}</p>
          </div>
          )}
          {modelo.evidencia?.texto && (
          <div>
            <div className="text-[0.6875rem] font-extrabold tracking-wider uppercase text-muted">O que a ciência diz</div>
            <p className="mt-1">{modelo.evidencia.texto}</p>
            <p className="mt-1 text-[0.75rem] text-muted">Referências gerais: não substituem a sua avaliação individual do aluno.</p>
          </div>
          )}
        </div>
      </details>

      {acaoLabel && (
        <button onClick={onAcao} className="mt-2 min-h-[44px] w-full rounded-[14px] bg-surface2 text-[0.8125rem] font-bold toque">
          {acaoLabel}
        </button>
      )}
    </Card>
  );
}
