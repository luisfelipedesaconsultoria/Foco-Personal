import React from "react";
import { useOutletContext } from "react-router-dom";
import { useResumo, useProgressao, useTreinoSessoes } from "../hooks/useData";
import { Card, BarraProgresso } from "./ui";
import { calcularXP, nivelDoXP, diasDaSemana, montarCartaoAtleta } from "../lib/gamificacao";
import CompartilharImagem from "./CompartilharImagem";
import { identidadeDoAluno } from "../lib/cartaoImagem";
import { IconFlame, IconCheck } from "../icons";
import { CORES } from "../lib/cores";
import { faltaTexto, verboFaltar } from "../lib/format";

// Conquistas calculadas dos números do aluno (nada fica guardado: se o dado mudar, a conquista acompanha).
function conquistas(r) {
  if (!r) return [];
  const sessoes = r.totalSessoes ?? r.totalSessoes120d ?? 0;
  const lista = [];
  if (sessoes >= 1) lista.push("Primeiro treino");
  if (sessoes >= 10) lista.push("10 treinos");
  if (sessoes >= 30) lista.push("30 treinos");
  if (r.semanasSeguidas >= 2) lista.push("2 semanas seguidas");
  if (r.semanasSeguidas >= 4) lista.push("1 mês seguido");
  if ((r.semana?.diasTreinados || 0) >= 4) lista.push("Semana de ouro");
  return lista;
}

// Sequência, nível e conquistas. Saiu do Início (que fica só com o treino do dia) e vive em Evolução.
// O personal pode desligar tudo isso no perfil dele.
export default function Conquistas() {
  const { aluno } = useOutletContext() || {};
  const { data: resumo } = useResumo();
  const { data: progressao } = useProgressao();
  const { data: sessoes } = useTreinoSessoes();
  const meta = aluno?.metaSemanal || 3;
  const s = resumo?.semana;
  const dias = diasDaSemana(s?.datasTreinadas || []);
  const nivel = nivelDoXP(calcularXP(resumo));
  const gamificacao = aluno?.gamificacao !== false;
  const badges = conquistas(resumo);
  const faltamDias = Math.max(0, meta - (s?.diasTreinados || 0));
  const dadosSemana = {
    titulo: `${String(aluno?.nome || "").split(" ")[0]}, minha semana`,
    semanasSeguidas: resumo?.semanasSeguidas || 0,
    diasSemana: s?.diasTreinados || 0,
    meta,
    totalSessoes: resumo?.totalSessoes ?? resumo?.totalSessoes120d ?? 0,
    dias,
    identidade: identidadeDoAluno(aluno),
  };
  const dadosAtleta = { ...montarCartaoAtleta({ aluno, resumo, progressao, sessoes }), identidade: identidadeDoAluno(aluno) };

  if (!gamificacao) return <Card className="text-apoio text-texto-2 leading-relaxed">Seu personal desligou níveis e conquistas. Sua evolução continua nas outras abas.</Card>;

  return (
    <div className="space-y-3">
        {/* Card de atleta: o que o aluno posta */}
        {resumo && (
          <CompartilharImagem
            tipo="atleta"
            dados={dadosAtleta}
            nomeArquivo="card-de-atleta"
            titulo="Meu card de atleta"
            rotulo="Gerar meu card de atleta"
            className="w-full flex items-center justify-center gap-2.5 rounded-cartao bg-marca text-sobre-marca px-5 min-h-[56px] font-display font-extrabold text-corpo toque"
          />
        )}

        {/* Semana */}
        {s && (
          <Card>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-display font-bold text-corpo">
                <IconFlame size={18} color={CORES.alerta} />
                {resumo.semanasSeguidas > 0 ? `${resumo.semanasSeguidas} ${resumo.semanasSeguidas === 1 ? "semana" : "semanas"} seguidas` : "Comece sua sequência"}
              </div>
              <div className="text-apoio font-bold text-texto-2">
                {s.diasTreinados}/{meta} dias
              </div>
            </div>
            <div className="flex items-center justify-between mt-3.5" aria-label="Dias da semana">
              {dias.map((d, i) => (
                <div key={i} className="flex flex-col items-center gap-1.5">
                  <div
                    className={`w-9 h-9 rounded-controle flex items-center justify-center text-legenda font-extrabold border-2 ${
                      d.treinou ? "bg-marca border-marca text-sobre-marca" : d.hoje ? "border-marca text-marca-texto" : "border-linha text-texto-2"
                    }`}
                  >
                    {d.treinou ? <IconCheck size={15} color="rgb(var(--cor-on-marca))" /> : d.rotulo}
                  </div>
                </div>
              ))}
            </div>
            <div className="text-apoio text-texto-2 mt-3 leading-relaxed">
              {faltamDias === 0 ? "Meta da semana batida. Cada treino extra conta." : `${faltaTexto(faltamDias, "dia", "dias")} para bater a meta desta semana.`}
            </div>
            {(s.diasTreinados > 0 || resumo.semanasSeguidas > 0) && (
              <CompartilharImagem tipo="semana" dados={dadosSemana} nomeArquivo="minha-semana" titulo="Minha semana de treino" rotulo="Compartilhar minha semana" className="mt-3 inline-flex items-center gap-1.5 min-h-[44px] text-apoio font-bold text-marca-texto" />
            )}
          </Card>
        )}
  
        {/* Nível e conquistas */}
        {resumo && (
          <Card>
            <div className="flex items-center justify-between">
              <div className="font-display font-bold text-corpo">
                Nível {nivel.numero} <span className="text-texto-2 font-semibold">· {nivel.nome}</span>
              </div>
              <div className="text-apoio font-bold text-marca-texto">{nivel.xp} XP</div>
            </div>
            <div className="mt-2.5">
              <BarraProgresso pct={nivel.pct} rotulo="Progresso para o próximo nível" />
            </div>
            <div className="text-legenda text-texto-2 mt-2">{verboFaltar(nivel.faltam)} {nivel.faltam} XP para o próximo nível. Cada dia de treino vale 100 XP.</div>
            {badges.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-3" aria-label="Conquistas">
                {badges.map((b) => (
                  <span key={b} className="inline-flex items-center gap-1 text-legenda font-bold px-2.5 py-1 rounded-controle bg-marca-fraca text-marca-texto">
                    <IconCheck size={11} /> {b}
                  </span>
                ))}
              </div>
            )}
          </Card>
        )}
  
  
    </div>
  );
}
