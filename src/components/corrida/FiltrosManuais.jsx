import React, { useState } from "react";
import { Chip, Recolhe } from "../ui";
import Interruptor from "../Interruptor";
import { RotuloCampo as Rotulo, TextoDestacado } from "./PlanoUi";
import { ESTIMULOS, FAMILIAS, MODELOS, FILTROS } from "../../lib/corridaCatalogo";

// "Por quê?": um toque abre a explicação com base científica e a fonte. Cada escolha da periodização manual tem a sua.
export function PorQue({ porque, fonte, rotulo = "Por quê?", className = "" }) {
  const [aberto, setAberto] = useState(false);
  return (
    <div className={className}>
      <button type="button" onClick={() => setAberto((v) => !v)} aria-expanded={aberto} className="f-btn-sm f-btn-s btn-3d mt-1.5">{aberto ? "Fechar" : rotulo}</button>
      {aberto && (
        <div className="rounded-[12px] bg-surface2 px-3 py-2.5 mt-2" role="note">
          <div className="text-[0.75rem] font-extrabold uppercase tracking-wider text-greenText mb-1.5">Base científica</div>
          <TextoDestacado texto={porque} />
          {fonte && <p className="text-[0.75rem] text-muted mt-2 pt-2 border-t border-line"><b className="text-ink">Fonte:</b> {fonte}</p>}
        </div>
      )}
    </div>
  );
}

// "Sugerido para este aluno": o que o sistema indica neste filtro. Qualquer opção continua escolhível; um toque aplica o sugerido.
export function Sugerido({ texto, igual, motivo, onUsar, className = "" }) {
  if (!texto) return null;
  return (
    <div className={`flex items-center gap-2 rounded-[12px] bg-surface2 px-3 py-1.5 text-[0.8125rem] leading-snug ${className}`} data-testid="sugerido">
      <span aria-hidden="true" className="text-greenText font-extrabold">★</span>
      <span className="flex-1 py-1">{igual ? <>Sugerido para este aluno: <b>{texto}</b></> : <>Sugerido: <b>{texto}</b>{motivo ? <span className="text-muted"> · {motivo}</span> : null}</>}</span>
      {!igual && onUsar && <button type="button" onClick={onUsar} className="f-btn-sm f-btn-p btn-3d min-h-[44px] justify-center flex-shrink-0" aria-label={`Usar o sugerido: ${texto}`}>Usar</button>}
    </div>
  );
}

// Quantos estímulos estão ligados, contando os que o servidor liga por padrão.
export const ligado = (estimulos, id, prova) => (estimulos[id] === undefined ? (id === "longao_parcelado" ? ["55k", "ultra"].includes(prova) : true) : !!estimulos[id]);

// A periodização manual: o modelo, os filtros da semana e o interruptor de cada estímulo. Tudo fechado, com o resumo na linha.
export default function FiltrosManuais({ valores, mudar, prova, sugerido = null, motivoDe = () => null }) {
  const { modelo, estimulos, qualidades, aliviar, taper } = valores;
  const modeloAtual = MODELOS.find((m) => m.id === modelo) || MODELOS[0];
  const sugModelo = sugerido && sugerido.modelo ? MODELOS.find((m) => m.id === sugerido.modelo) : null;
  const desligadosSug = sugerido && sugerido.estimulos ? Object.keys(sugerido.estimulos).filter((id) => sugerido.estimulos[id] === false) : [];
  const igualEstimulos = desligadosSug.every((id) => estimulos[id] === false);
  const ligados = ESTIMULOS.filter((e) => ligado(estimulos, e.id, prova)).length;
  const escolhas = (campo, opcoes, atual, rotuloDe) => (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label={FILTROS[campo].titulo}>
      <Chip ativo={atual == null} onClick={() => mudar({ [campo]: null })}>Padrão</Chip>
      {opcoes.map((o) => <Chip key={o} ativo={atual === o} onClick={() => mudar({ [campo]: o })} data-testid={`${campo}-${o}`}>{rotuloDe(o)}</Chip>)}
    </div>
  );
  return (
    <div data-testid="corrida-manual">
      <Recolhe titulo="Modelo de periodização" resumo={modeloAtual.nome} className="mt-3" data-testid="manual-modelo">
        <div className="space-y-1.5" role="radiogroup" aria-label="Modelo de periodização">
          {MODELOS.map((m) => (
            <Chip key={m.id} ativo={modelo === m.id} onClick={() => mudar({ modelo: m.id })} className="w-full !justify-start text-left !h-auto py-2" data-testid={`modelo-${m.id}`}>
              {m.nome}<span className="block text-[0.75rem] font-normal opacity-80">{m.resumo}</span>
            </Chip>
          ))}
        </div>
        {sugModelo && <Sugerido texto={sugModelo.nome} igual={sugModelo.id === modelo} motivo={motivoDe("modelo")} onUsar={() => mudar({ modelo: sugModelo.id })} className="mt-2" />}
        <p className="text-[0.8125rem] mt-2 rounded-[12px] bg-surface2 px-3 py-2"><b className="text-greenText">Para quem:</b> {modeloAtual.paraQuem}</p>
        <PorQue porque={modeloAtual.porque} fonte={modeloAtual.fonte} />
      </Recolhe>

      <Recolhe titulo="Semana de treino" resumo={`${qualidades == null ? "até 2" : qualidades} fortes · alívio a cada ${aliviar || "3 ou 4"} · polimento ${taper ? `${taper} sem.` : "da prova"}`} className="mt-3" data-testid="manual-semana">
        <div className="space-y-4">
          <div>
            <Rotulo>Treinos fortes por semana</Rotulo>
            {escolhas("qualidades", [0, 1, 2], qualidades, (o) => String(o))}
            <PorQue porque={FILTROS.qualidades.porque} fonte={FILTROS.qualidades.fonte} />
          </div>
          <div>
            <Rotulo>Semana de alívio a cada</Rotulo>
            {escolhas("aliviar", [3, 4], aliviar, (o) => `${o} semanas`)}
            {sugerido && sugerido.aliviar && <Sugerido texto={`a cada ${sugerido.aliviar} semanas`} igual={aliviar === sugerido.aliviar} motivo={motivoDe("progressao")} onUsar={() => mudar({ aliviar: sugerido.aliviar })} />}
            <PorQue porque={FILTROS.aliviar.porque} fonte={FILTROS.aliviar.fonte} />
          </div>
          <div>
            <Rotulo>Polimento antes da prova</Rotulo>
            {escolhas("taper", [1, 2, 3], taper, (o) => `${o} ${o === 1 ? "semana" : "semanas"}`)}
            <PorQue porque={FILTROS.taper.porque} fonte={FILTROS.taper.fonte} />
          </div>
        </div>
      </Recolhe>

      <Recolhe titulo="Estímulos de treino" resumo={`${ligados} de ${ESTIMULOS.length} ligados`} className="mt-3" data-testid="manual-estimulos">
        <TextoDestacado className="mb-3" texto="Desligue o que não serve para este aluno. Se um estímulo estiver desligado, o plano usa o parecido mais próximo." />
        {desligadosSug.length > 0 && <Sugerido texto={`desligar ${desligadosSug.map((id) => (ESTIMULOS.find((e) => e.id === id) || { nome: id }).nome.toLowerCase()).join(", ")}`} igual={igualEstimulos} motivo={motivoDe("estimulos")} onUsar={() => mudar({ estimulos: { ...estimulos, ...sugerido.estimulos } })} className="mb-2" />}
        {FAMILIAS.map((f) => (
          <div key={f.id} className="mb-2">
            <Rotulo>{f.nome}</Rotulo>
            <ul className="divide-y divide-line rounded-[12px] bg-surface2 overflow-hidden">
              {ESTIMULOS.filter((e) => e.familia === f.id).map((e) => (
                <li key={e.id} className="px-3 py-1.5" data-testid={`estimulo-${e.id}`}>
                  <div className="flex items-center gap-3 min-h-[44px]">
                    <div className="flex-1 min-w-0">
                      <div className="text-[0.875rem] font-bold leading-snug">{e.nome}</div>
                      <div className="text-[0.75rem] text-muted leading-snug">{e.nucleo ? "Sempre ligado: todo plano tem." : e.resumo}</div>
                    </div>
                    <Interruptor ligado={ligado(estimulos, e.id, prova)} desabilitado={!!e.nucleo} rotulo={`${e.nome}: ${ligado(estimulos, e.id, prova) ? "ligado" : "desligado"}`} onChange={() => mudar({ estimulos: { ...estimulos, [e.id]: !ligado(estimulos, e.id, prova) } })} />
                  </div>
                  <PorQue porque={e.porque} fonte={e.fonte} />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </Recolhe>
    </div>
  );
}
