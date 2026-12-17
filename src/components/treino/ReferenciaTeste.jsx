import React, { useState } from "react";
import { IconInfo } from "../../icons";

// Onde o resultado cai na tabela oficial de referência do teste (calculado no servidor por idade e sexo do aluno).
// Teste sem tabela oficial diz isso com todas as letras: nada é inventado e a comparação é só com o próprio aluno.

// Do mais fraco (0) ao melhor (4): cor da faixa. Só variáveis do tema.
const COR_NIVEL = ["--c-vermelho-texto", "--c-laranja-texto", "--c-atencao-texto", "--c-sucesso-texto", "--c-sucesso-texto"];
const corDe = (n) => `rgb(var(${COR_NIVEL[Math.max(0, Math.min(4, n))]}))`;

export function SemReferencia({ modo = "aluno" }) {
  return (
    <p className="text-[0.75rem] text-muted leading-snug" data-testid="sem-referencia">
      Sem tabela oficial de referência para este teste. {modo === "aluno" ? "A comparação é só com você mesmo." : "A comparação é só com o próprio aluno."}
    </p>
  );
}

// `r`: um item de /api/treino-sessoes?referencias=1. Devolve null quando não há o que mostrar (sem dado ainda).
export default function ReferenciaTeste({ r, modo = "aluno", compacto = false }) {
  const [fonte, setFonte] = useState(false);
  if (!r) return null;
  if (!r.referencia) return <SemReferencia modo={modo} />;
  if (!r.aplicavel) {
    return (
      <p className="text-[0.75rem] text-muted leading-snug" data-testid="referencia-indisponivel">
        Há tabela oficial ({r.fonte}), mas ela não cobre {modo === "aluno" ? "o seu perfil" : "este aluno"}. {modo === "treinador" ? r.motivo : ""}
      </p>
    );
  }
  const cor = corDe(r.nivel);
  const total = r.faixas ? r.faixas.length : 0;
  return (
    <div data-testid="referencia-teste" className="min-w-0">
      <div className="flex items-center gap-2 flex-wrap">
        <span className="inline-flex items-center h-6 px-2 rounded-[8px] text-[0.75rem] font-extrabold whitespace-nowrap" style={{ color: cor, background: `rgb(var(${COR_NIVEL[Math.max(0, Math.min(4, r.nivel))]}) / 0.14)` }} data-testid="rotulo-referencia">
          {r.rotulo}
        </span>
        <span className="text-[0.75rem] text-muted">Tabela para {r.grupo}</span>
      </div>
      {total > 0 && !compacto && (
        <div className="mt-2" role="img" aria-label={`${r.rotulo}, faixa ${r.faixaTexto}. Faixas: ${r.faixas.map((f) => `${f.rotulo} ${f.texto}`).join("; ")}.`}>
          <div className="flex gap-1">
            {r.faixas.map((f, i) => (
              <div key={f.rotulo} className="h-2 flex-1 rounded-full" style={{ background: f.atual ? corDe(i) : "rgb(var(--c-ink) / 0.12)" }} />
            ))}
          </div>
          <div className="flex justify-between text-[0.6875rem] text-muted mt-1 leading-tight">
            <span>{r.faixas[0].rotulo}</span>
            <span>{r.faixas[total - 1].rotulo}</span>
          </div>
        </div>
      )}
      <div className="text-[0.75rem] mt-1.5 leading-snug">Faixa: <b>{r.faixaTexto}</b></div>
      {r.aviso && <div className="text-[0.75rem] mt-1 leading-snug" style={{ color: cor }}>{r.aviso}</div>}
      <button type="button" onClick={() => setFonte((f) => !f)} aria-expanded={fonte} className="mt-1 min-h-[40px] inline-flex items-center gap-1.5 text-[0.75rem] font-extrabold text-greenText text-left">
        <IconInfo size={14} /> Fonte: {r.fonte}
      </button>
      {fonte && <p className="text-[0.75rem] text-muted leading-relaxed pb-1" data-testid="fonte-referencia">{r.citacao}</p>}
    </div>
  );
}
