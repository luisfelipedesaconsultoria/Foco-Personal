import React, { useState } from "react";
import { Chip, Recolhe } from "../ui";
import Interruptor from "../Interruptor";
import { ESTIMULOS, FAMILIAS, MODELOS, FILTROS } from "../../lib/corridaCatalogo";

const Rotulo = ({ children }) => <div className="text-[0.75rem] font-extrabold tracking-wider uppercase text-muted mb-1.5">{children}</div>;

// "Por quê?": um toque abre a explicação com base científica e a fonte. Cada escolha da periodização manual tem a sua.
export function PorQue({ porque, fonte, rotulo = "Por quê?", className = "" }) {
  const [aberto, setAberto] = useState(false);
  return (
    <div className={className}>
      <button type="button" onClick={() => setAberto((v) => !v)} aria-expanded={aberto} className="min-h-[40px] px-1 text-[0.8125rem] font-bold text-greenText underline underline-offset-2 toque">{aberto ? "Fechar" : rotulo}</button>
      {aberto && (
        <div className="rounded-[12px] bg-surface2 px-3 py-2.5 text-[0.8125rem] leading-relaxed" role="note">
          <p>{porque}</p>
          {fonte && <p className="text-[0.75rem] text-muted mt-1.5">Fonte: {fonte}</p>}
        </div>
      )}
    </div>
  );
}

// Quantos estímulos estão ligados, contando os que o servidor liga por padrão.
export const ligado = (estimulos, id, prova) => (estimulos[id] === undefined ? (id === "longao_parcelado" ? ["55k", "ultra"].includes(prova) : true) : !!estimulos[id]);

// A periodização manual: o modelo, os filtros da semana e o interruptor de cada estímulo. Tudo fechado, com o resumo na linha.
export default function FiltrosManuais({ valores, mudar, prova }) {
  const { modelo, estimulos, qualidades, aliviar, taper } = valores;
  const modeloAtual = MODELOS.find((m) => m.id === modelo) || MODELOS[0];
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
        <p className="text-[0.8125rem] mt-2"><b>Para quem:</b> {modeloAtual.paraQuem}</p>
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
        <p className="text-[0.8125rem] text-muted leading-relaxed mb-2">Desligue o que não serve para este aluno. Se um estímulo estiver desligado, o plano usa o parecido mais próximo.</p>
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
