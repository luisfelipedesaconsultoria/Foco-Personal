import React from "react";
import { Chip, OutlineButton, PrimaryButton, Sheet } from "./ui";

// Folha de filtros reutilizada pelas bibliotecas (exercícios e modelos de treino).
// `grupos`: [{ chave, titulo, opcoes: [[valor, rótulo]] }] · `valores`: { [chave]: valor } · `padrao`: valores de "sem filtro".
export default function FiltrosSheet({ titulo = "Filtros", grupos, valores, padrao, onChange, onClose, extra }) {
  return (
    <Sheet title={titulo} onClose={onClose}>
      <div className="space-y-5">
        {grupos.map((g) => (
          <div key={g.chave}>
            <div className="text-[0.75rem] font-bold uppercase tracking-wide text-muted mb-2">{g.titulo}</div>
            <div className="flex flex-wrap gap-2">
              {g.opcoes.map(([valor, rotulo]) => (
                <Chip key={String(valor)} ativo={valores[g.chave] === valor} onClick={() => onChange({ ...valores, [g.chave]: valor })}>
                  {rotulo}
                </Chip>
              ))}
            </div>
          </div>
        ))}
        {extra}
      </div>
      <PrimaryButton onClick={onClose}>Ver resultados</PrimaryButton>
      <OutlineButton onClick={() => onChange({ ...padrao })}>Limpar filtros</OutlineButton>
    </Sheet>
  );
}

// Quantos filtros estão diferentes do padrão (para o contador no botão).
export function contarFiltros(valores, padrao) {
  return Object.keys(padrao).filter((k) => valores[k] !== padrao[k]).length;
}
