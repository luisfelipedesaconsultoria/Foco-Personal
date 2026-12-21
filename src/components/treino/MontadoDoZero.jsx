import React, { useState } from "react";
import { Card, Chip, Recolhe, Spinner } from "../ui";
import { Sugerido, PorQue } from "../corrida/FiltrosManuais";
import { suave } from "../../lib/tema";
import { IconCheck } from "../../icons";

const MARCA = "rgb(var(--c-marca))";
const ROTULO_VOLUME = { menos: "Menos", padrao: "Padrão", mais: "Mais" };

// O que a literatura traz sobre cada escolha, em poucas linhas: o personal sabe o que está decidindo.
const LITERATURA = {
  divisao: { porque: "Treinar cada músculo duas vezes por semana rende mais hipertrofia do que uma vez, com o mesmo volume total. Com 2 a 3 dias, corpo todo ou superiores e inferiores cumprem isso; com 5 a 6, empurrar-puxar-pernas reparte o volume em treinos mais curtos.", fonte: "Schoenfeld, Ogborn e Krieger, Sports Medicine, 2016 (meta-análise de frequência)." },
  volume: { porque: "Mais séries semanais por músculo dão mais hipertrofia, numa relação graduada. As faixas do sistema (iniciante 6 a 10 séries, intermediário 10 a 16, avançado 16 a 20) são uma prática conservadora para caber na recuperação, não um número fixo da literatura.", fonte: "Schoenfeld, Ogborn e Krieger, Journal of Sports Sciences, 2017 (meta-análise dose-resposta); ACSM, Medicine & Science in Sports & Exercise, 2009 (iniciante: 2 a 3 dias por semana)." },
  minutos: { porque: "O tempo do treino limita séries e exercícios. O sistema tira primeiro o que menos pesa no resultado (acessórios e abdômen) e preserva os exercícios principais. Como o resultado depende do volume semanal, com menos tempo o que cai é o volume: mais minutos por treino devolvem séries.", fonte: "Schoenfeld, Ogborn e Krieger, Journal of Sports Sciences, 2017." },
  enfase: { porque: "Grupos que o aluno quer priorizar recebem cerca de 35% mais séries por semana, dentro do que dá para recuperar. É uma regra do sistema para dar mais volume onde o aluno quer evoluir, não um número fixo da literatura.", fonte: "Base da relação entre séries semanais e hipertrofia: Schoenfeld, Ogborn e Krieger, 2017." },
};

const Rotulo = ({ children }) => <div className="text-[0.75rem] font-extrabold tracking-wider uppercase text-muted mb-1.5">{children}</div>;

const resumoDeSeries = (e) => {
  const s = e.series || [];
  if (!s.length) return "";
  const un = /segundos/i.test(e.nome) ? " s" : /\(minutos\)/i.test(e.nome) ? " min" : "";
  return s.every((x) => x.reps === s[0].reps) ? `${s.length} × ${s[0].reps}${un}` : s.map((x) => `${x.reps}${un}`).join(" / ");
};

// O treino montado do zero para este aluno (functions/lib/treino-montagem.js): o sistema calcula o volume de cada músculo, escolhe a divisão
// dos dias, os exercícios, as séries e o descanso pelo perfil. Cada variável muda com um toque e o treino se refaz; o personal escolhe qualquer
// opção e ainda edita exercício por exercício em "Personalizar os treinos".
export default function MontadoDoZero({ montado, selecionado, ocupado, onEscolher, onAjustar }) {
  const [diaVisto, setDiaVisto] = useState(0);
  if (!montado) return null;
  const v = montado.variaveis;
  const op = montado.opcoes;
  const sugerida = op.divisoes.find((d) => d.sugerida);
  const divisaoAtual = op.divisoes.find((d) => d.id === v.divisao) || sugerida;
  const alternaGrupo = (id) => onAjustar({ enfase: v.enfase.includes(id) ? v.enfase.filter((g) => g !== id) : [...v.enfase, id] });
  const totalSeries = Object.values(montado.volumeSemanal).reduce((t, n) => t + n, 0);
  const maxMin = Math.max(...montado.minutosPorDia);
  const dia = montado.dias[Math.min(diaVisto, montado.dias.length - 1)];

  return (
    <div data-testid="montado-zero">
      <button type="button" role="radio" aria-checked={selecionado} onClick={onEscolher} className="w-full text-left" data-testid="treino-montado">
        <Card className="!p-3.5" style={selecionado ? { borderColor: suave(MARCA, 60) } : undefined}>
          <div className="flex items-center justify-between gap-2">
            <div className="font-bold text-[0.875rem]">Montado do zero para este aluno</div>
            {selecionado && (ocupado ? <Spinner size={16} color={MARCA} /> : <IconCheck size={16} color={MARCA} />)}
          </div>
          <div className="text-[0.75rem] text-muted mt-0.5 leading-snug">
            {divisaoAtual ? divisaoAtual.nome : "Divisão automática"} · {montado.dias.length} {montado.dias.length === 1 ? "treino" : "treinos"} de até {maxMin} min · {totalSeries} séries por semana. Calculado pelo perfil, não copiado de um modelo.
          </div>
        </Card>
      </button>

      {selecionado && (
        <div className="mt-2 space-y-3">
          <Recolhe titulo="Exercícios de cada treino" resumo={`${montado.dias.length} ${montado.dias.length === 1 ? "treino" : "treinos"}, com séries e descanso`} data-testid="montado-estrutura">
            <div className="flex flex-wrap gap-1.5 mb-3" role="group" aria-label="Treino a mostrar">
              {montado.dias.map((d, i) => <Chip key={d.nome} ativo={diaVisto === i} onClick={() => setDiaVisto(i)} className="!min-h-[44px]" data-testid={`montado-dia-${i}`}>{d.nome.split(" · ")[0]}</Chip>)}
            </div>
            <ul className="rounded-[12px] bg-surface2 divide-y divide-line overflow-hidden" data-testid="montado-exercicios">
              {dia.exercicios.map((e, i) => (
                <li key={`${e.nome}-${i}`} className="px-3 py-2 flex items-baseline justify-between gap-3">
                  <span className="text-[0.8125rem] font-bold leading-snug min-w-0">{e.nome}</span>
                  <span className="font-num text-[0.8125rem] text-muted flex-shrink-0">{resumoDeSeries(e)}{e.descanso ? ` · ${e.descanso}s` : ""}</span>
                </li>
              ))}
            </ul>
            <p className="text-[0.75rem] text-muted mt-2 leading-snug">Para trocar, tirar ou acrescentar exercícios, use Personalizar os treinos antes de atribuir.</p>
          </Recolhe>

          <Recolhe titulo="Ajustar com um toque" resumo={`${divisaoAtual ? divisaoAtual.nome : "Divisão"} · volume ${ROTULO_VOLUME[v.volume].toLowerCase()} · ${v.minutos} min${v.enfase.length ? ` · ênfase em ${v.enfase.length}` : ""}`} data-testid="montado-ajustes">
            <div className="space-y-4">
              <div>
                <Rotulo>Divisão dos treinos</Rotulo>
                <div className="flex flex-wrap gap-1.5" role="group" aria-label="Divisão dos treinos">
                  {op.divisoes.map((d) => (
                    <Chip key={d.id} ativo={v.divisao === d.id} disabled={ocupado} onClick={() => onAjustar({ divisao: d.id })} data-testid={`montado-divisao-${d.id}`}>{d.nome}</Chip>
                  ))}
                </div>
                {sugerida && <Sugerido texto={sugerida.nome} igual={v.divisao === sugerida.id} onUsar={() => onAjustar({ divisao: sugerida.id })} className="mt-1" />}
                <PorQue porque={LITERATURA.divisao.porque} fonte={LITERATURA.divisao.fonte} rotulo="O que a literatura diz" />
              </div>
              <div>
                <Rotulo>Volume por semana</Rotulo>
                <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Volume por semana">
                  {op.volumes.map((x) => <Chip key={x} ativo={v.volume === x} disabled={ocupado} onClick={() => onAjustar({ volume: x })} data-testid={`montado-volume-${x}`}>{ROTULO_VOLUME[x]}</Chip>)}
                </div>
                <PorQue porque={LITERATURA.volume.porque} fonte={LITERATURA.volume.fonte} rotulo="O que a literatura diz" />
              </div>
              <div>
                <Rotulo>Tempo por treino</Rotulo>
                <div className="flex flex-wrap gap-1.5" role="group" aria-label="Tempo por treino">
                  {op.minutos.map((m) => <Chip key={m} ativo={v.minutos === m} disabled={ocupado} onClick={() => onAjustar({ minutos: m })} data-testid={`montado-minutos-${m}`}>{m} min</Chip>)}
                </div>
                <PorQue porque={LITERATURA.minutos.porque} fonte={LITERATURA.minutos.fonte} rotulo="O que a literatura diz" />
              </div>
              <div>
                <Rotulo>Mais ênfase em</Rotulo>
                <div className="flex flex-wrap gap-1.5" role="group" aria-label="Grupos com ênfase">
                  {op.grupos.map((g) => <Chip key={g.id} ativo={v.enfase.includes(g.id)} disabled={ocupado} onClick={() => alternaGrupo(g.id)} data-testid={`montado-enfase-${g.id}`}>{g.nome}</Chip>)}
                </div>
                <PorQue porque={LITERATURA.enfase.porque} fonte={LITERATURA.enfase.fonte} rotulo="O que a literatura diz" />
              </div>
              <button type="button" disabled={ocupado} onClick={() => onAjustar({ variar: v.variar + 1 })} className="min-h-[44px] px-1 text-[0.8125rem] font-bold text-greenText underline underline-offset-2 toque" data-testid="montado-variar">Trocar os exercícios por outros equivalentes</button>
            </div>
          </Recolhe>

          <Recolhe titulo="Por que montei assim" resumo={`${montado.porque.length} decisões explicadas`} data-testid="montado-porque">
            <ul className="space-y-1.5">{montado.porque.map((m) => <li key={m} className="text-[0.8125rem] leading-snug">{m}</li>)}</ul>
            <div className="text-[0.75rem] text-muted mt-2 leading-snug">
              Séries por semana: {op.grupos.filter((g) => montado.volumeSemanal[g.id]).map((g) => `${g.nome.toLowerCase()} ${montado.volumeSemanal[g.id]}`).join(" · ")}.
            </div>
            <p className="text-[0.75rem] text-muted mt-1 leading-snug">Base: mais séries por semana e treinar cada músculo duas vezes dão mais hipertrofia, numa relação graduada (Schoenfeld, Ogborn e Krieger, 2016 e 2017). Iniciante começa com menos (ACSM, 2009).</p>
          </Recolhe>

          {montado.avisos.map((a) => <p key={a} className="text-[0.8125rem] leading-snug" style={{ color: "rgb(var(--c-atencao-texto))" }} role="note">{a}</p>)}
        </div>
      )}
    </div>
  );
}
