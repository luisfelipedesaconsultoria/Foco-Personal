import React from "react";
import { suave } from "../lib/tema";
import { rotuloNivel } from "../lib/modalidades";
import { IconDumbbell, IconHeartbeat, IconFlame, IconAthlete, IconBolt, IconShield, IconTarget, IconTimer, IconChevronRight, IconPeople, IconTrophy, IconReport } from "../icons";
import { CORES } from "../lib/cores";

// Cor e ícone de cada modalidade (a cor entra pelo `suave`, então vale nos dois temas).
export const VISUAL_MODALIDADE = {
  musculacao: { cor: "rgb(var(--cor-marca))", icone: IconDumbbell },
  funcional: { cor: CORES.alerta, icone: IconFlame },
  calistenia: { cor: CORES.alerta, icone: IconAthlete },
  corrida: { cor: "#1FC8BE", icone: IconHeartbeat },
  ambos: { cor: "#A27BFF", icone: IconDumbbell },
  ciclismo: { cor: "#3D9BFF", icone: IconTimer },
  natacao: { cor: "#35B6FF", icone: IconBolt },
  lutas: { cor: CORES.erro, icone: IconShield },
  futebol: { cor: "#4CD964", icone: IconTarget },
  jovens: { cor: CORES.marcaTexto, icone: IconPeople },
  idosos: { cor: "#E58BB0", icone: IconHeartbeat },
  performance: { cor: "#FF9F1C", icone: IconTrophy },
  taf: { cor: "#8FA3FF", icone: IconReport },
};
export const visualModalidade = (m) => VISUAL_MODALIDADE[m] || VISUAL_MODALIDADE.musculacao;

// Linha compacta de um programa ou treino da biblioteca: ícone da modalidade, nome, resumo e nível.
export default function LinhaModelo({ modelo, resumo, onClick }) {
  const v = visualModalidade(modelo.modalidade);
  const Icone = v.icone;
  return (
    <button type="button" onClick={onClick} className="w-full min-h-[60px] flex items-center gap-3 rounded-cartao bg-superficie border border-linha px-3 py-2 text-left active:scale-[0.99] transition-transform">
      <span className="w-10 h-10 rounded-controle flex items-center justify-center flex-shrink-0" style={{ background: suave(v.cor, 16), color: v.cor }} aria-hidden="true">
        <Icone size={20} />
      </span>
      <span className="flex-1 min-w-0">
        <span className="block font-display font-bold text-corpo leading-tight line-clamp-2 break-words">{modelo.nome}</span>
        <span className="block text-legenda text-texto-2 mt-0.5 truncate">
          {rotuloNivel(modelo.nivel) && <b className="text-texto font-bold">{rotuloNivel(modelo.nivel)} · </b>}
          {resumo}
        </span>
      </span>
      <IconChevronRight size={16} color="rgb(var(--cor-texto-2))" />
    </button>
  );
}
