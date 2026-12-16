import React, { useState } from "react";
import { Chip } from "../ui";
import Interruptor from "../Interruptor";
import { BASE_CIENTIFICA, METODOS } from "../../lib/metodos";

export const METODOS_VAZIO = { incluir: false, metodos: [], intensidade: "moderada" };
const INTENSIDADES = [["leve", "Leve", "1 por treino"], ["moderada", "Moderada", "até 2 por treino"], ["alta", "Alta", "até 3 por treino"]];

// Métodos que o sistema sabe distribuir sozinho (a lista completa continua disponível exercício a exercício, no montador).
export const ESCOLHAS_METODOS = [
  ["Em um exercício só", ["dropset", "dropmecanico", "restpause", "myoreps", "parcialalongado", "cluster", "pausada", "umemeia", "negativa", "tempo", "falha", "unilateral", "gvt", "fst7"]],
  ["Exercícios em sequência", ["superset", "biset", "triset", "giantset"]],
];

// Resumo de uma linha ("Super-set, Drop set e mais 1 · intensidade moderada" ou "Sem métodos avançados").
export function resumoMetodos(v) {
  if (!v || !v.incluir || !v.metodos.length) return "Sem métodos avançados";
  const nomes = v.metodos.map((m) => METODOS[m]?.nome || m);
  const lista = nomes.length <= 2 ? nomes.join(" e ") : `${nomes.slice(0, 2).join(", ")} e mais ${nomes.length - 2}`;
  return `${lista} · intensidade ${v.intensidade}`;
}

// O que já foi aplicado a um programa existente (para o personal editar sem recomeçar).
export function metodosDosDias(dias) {
  const linhas = (dias || []).flatMap((d) => d.exercicios || []).filter((l) => l.metodoAuto && l.metodo);
  if (!linhas.length) return null;
  const porDia = Math.max(...(dias || []).map((d) => (d.exercicios || []).filter((l) => l.metodoAuto && l.metodo).length), 1);
  return { incluir: true, metodos: [...new Set(linhas.map((l) => l.metodo))], intensidade: porDia >= 4 ? "alta" : porDia >= 2 ? "moderada" : "leve" };
}

// Escolha do personal: incluir ou não métodos avançados na periodização. O sistema sugere pelo perfil (nível, objetivo,
// idade, cuidados) e explica o porquê; o personal aceita, muda ou desliga. Cada método tem explicação e base científica.
export default function MetodosAvancados({ valor, onChange, sugestao, onUsarSugestao }) {
  const v = valor || METODOS_VAZIO;
  const [aberto, setAberto] = useState(null);
  const mudar = (patch) => onChange({ ...v, ...patch });
  const alternar = (m) => mudar({ incluir: true, metodos: v.metodos.includes(m) ? v.metodos.filter((x) => x !== m) : [...v.metodos, m] });
  const igual = sugestao && v.incluir === !!sugestao.incluir && v.intensidade === sugestao.intensidade && [...v.metodos].sort().join() === [...(sugestao.metodos || [])].sort().join();
  return (
    <div data-testid="metodos-avancados">
      <div className="text-[0.8125rem] text-muted leading-relaxed">Dropset, super-set, rest-pause e outros. O app distribui nos treinos, o aluno vê como fazer cada um na hora e na semana leve eles saem. Você escolhe se entram.</div>

      {sugestao && (
        <div className="mt-3 rounded-[14px] px-3.5 py-3 bg-greenDim" role="status" data-testid="metodos-sugestao">
          <div className="text-[0.6875rem] font-extrabold tracking-wider uppercase text-greenText">{sugestao.incluir ? "Sugestão para este aluno" : "Para este aluno"}</div>
          <div className="text-[0.8125rem] mt-1 leading-relaxed">{sugestao.incluir ? resumoMetodos({ incluir: true, metodos: sugestao.metodos, intensidade: sugestao.intensidade }) : "Sem métodos avançados por enquanto."}</div>
          {sugestao.porque && <div className="text-[0.75rem] mt-1 leading-relaxed">{sugestao.porque}</div>}
          {sugestao.aviso && <div className="text-[0.75rem] mt-1 leading-relaxed font-bold">{sugestao.aviso}</div>}
          {!igual && (
            <button type="button" onClick={onUsarSugestao} className="mt-2 min-h-[40px] px-4 rounded-[12px] bg-green text-onGreen text-[0.8125rem] font-extrabold">
              {sugestao.incluir ? "Usar a sugestão" : "Usar a sugestão: sem métodos"}
            </button>
          )}
          {igual && <div className="text-[0.75rem] mt-1.5 font-bold text-greenText">Você está usando a sugestão.</div>}
        </div>
      )}

      <div className="flex items-center gap-3 py-3 border-t border-line mt-3">
        <div className="flex-1 min-w-0">
          <div className="font-bold text-[0.9375rem]">Incluir métodos avançados</div>
          <div className="text-[0.75rem] text-muted mt-0.5">Desligado, o treino fica só com a série tradicional.</div>
        </div>
        <Interruptor ligado={v.incluir} onChange={() => mudar({ incluir: !v.incluir })} rotulo="Incluir métodos avançados" />
      </div>

      {v.incluir && (
        <>
          <div className="text-[0.6875rem] font-extrabold tracking-wider uppercase text-muted mb-1.5">Intensidade</div>
          <div className="fileira flex-wrap gap-2" role="group" aria-label="Intensidade dos métodos">
            {INTENSIDADES.map(([k, r, d]) => (
              <Chip key={k} ativo={v.intensidade === k} onClick={() => mudar({ intensidade: k })} aria-label={`${r}: ${d}`}>{r}</Chip>
            ))}
          </div>
          <div className="text-[0.75rem] text-muted mt-1.5">{INTENSIDADES.find(([k]) => k === v.intensidade)?.[2]} (cada bloco em sequência conta como um).</div>

          {ESCOLHAS_METODOS.map(([titulo, chaves]) => (
            <div key={titulo} className="mt-4">
              <div className="text-[0.6875rem] font-extrabold tracking-wider uppercase text-muted mb-1.5">{titulo}</div>
              <div className="fileira flex-wrap gap-2">
                {chaves.map((m) => (
                  <Chip key={m} ativo={v.metodos.includes(m)} onClick={() => alternar(m)} data-testid={`metodo-${m}`}>{METODOS[m].nome}</Chip>
                ))}
              </div>
            </div>
          ))}
          {!v.metodos.length && <div className="text-[0.75rem] text-coral mt-3 font-bold">Escolha pelo menos um método ou desligue a opção.</div>}

          {v.metodos.length > 0 && (
            <div className="mt-4 space-y-1.5">
              <div className="text-[0.6875rem] font-extrabold tracking-wider uppercase text-muted">O que o aluno vai ver</div>
              {v.metodos.map((m) => (
                <div key={m} className="rounded-[14px] bg-surface2">
                  <button type="button" onClick={() => setAberto(aberto === m ? null : m)} aria-expanded={aberto === m} className="w-full min-h-[48px] px-3.5 py-2.5 text-left flex items-center gap-2">
                    <span className="flex-1 min-w-0">
                      <span className="block font-bold text-[0.875rem]">{METODOS[m].nome}</span>
                      <span className="block text-[0.75rem] text-muted leading-snug">{METODOS[m].resumo}</span>
                    </span>
                    <span className="text-[0.75rem] font-extrabold text-greenText flex-shrink-0">{aberto === m ? "Fechar" : "Ver"}</span>
                  </button>
                  {aberto === m && (
                    <div className="px-3.5 pb-3 text-[0.8125rem] leading-relaxed">
                      <ol className="list-decimal pl-4 space-y-1">
                        {METODOS[m].como.map((p, i) => <li key={i}>{p}</li>)}
                      </ol>
                      <div className="text-muted mt-2"><b className="text-ink">Quando usar:</b> {METODOS[m].quando}</div>
                      {BASE_CIENTIFICA[m] && <div className="text-muted mt-1.5"><b className="text-ink">Base científica:</b> {BASE_CIENTIFICA[m]}</div>}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
