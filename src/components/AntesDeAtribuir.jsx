import React, { useMemo } from "react";
import { Link } from "react-router-dom";
import { Recolhe } from "./ui";
import AvisoSaude from "./AvisoSaude";
import AdaptarTreino from "./periodizacao/AdaptarTreino";
import ExtrasDoSistema from "./ExtrasDoSistema";
import { useSaude, useDiagnosticoDoAluno, useTreinoAtribuido } from "../hooks/useData";
import { avisosDeEncaixe } from "../lib/encaixe";
import { suave } from "../lib/tema";
import { IconCalendar } from "../icons";

// O que o personal precisa ver antes de enviar um programa a um aluno: saúde (PAR-Q), o que ele já tem em andamento,
// se o programa combina com o que o aluno contou e as trocas pelos cuidados. Tudo é aviso: o personal decide.
//   programa  { modalidade, nivel, dias, exercicios } do que está no editor · diasBase  treinos como estão ({ exercicios: [{ nome }] })
//   trocas / onTrocas  as trocas aplicadas (mesmo formato do AdaptarTreino)
//   extras  { complementos, onComplementos, metodos, onMetodos, onContexto } · mobilidade, alongamento, cardio e métodos (null: não oferece)
export default function AntesDeAtribuir({ alunoId, nome, programa, diasBase, trocas, onTrocas, extras }) {
  const { data: saude } = useSaude(alunoId);
  const { data: diag } = useDiagnosticoDoAluno(alunoId);
  const { data: atual } = useTreinoAtribuido(alunoId);
  const avisos = useMemo(() => avisosDeEncaixe({ perfil: diag?.perfil, itens: diag?.itens, programa }), [diag, programa]);
  const primeiro = String(nome || "O aluno").split(" ")[0];
  const emAndamento = atual && atual.blocoNome;
  const ciclo = emAndamento && atual.programa && atual.programa.periodizacao ? atual : null;
  const aberto = avisos.some((a) => a.tipo === "atencao") || !!(saude && saude.exigeLiberacao);
  const resumo = [avisos.length ? `${avisos.length} ${avisos.length === 1 ? "aviso" : "avisos"}` : "Combina com o perfil", emAndamento ? "já tem programa" : ""].filter(Boolean).join(" · ");
  const cor = "rgb(var(--cor-atencao-texto))";

  return (
    <Recolhe key={aberto ? "aviso" : "calmo"} titulo={`Antes de atribuir a ${primeiro}`} resumo={resumo} defaultAberto={aberto} id="antes-de-atribuir" className="!bg-superficie-2 mt-3" data-testid="antes-de-atribuir">
      <AvisoSaude saude={saude} alunoId={alunoId} nome={nome} />
      {emAndamento && (
        <div className="rounded-controle p-3 text-apoio leading-relaxed mt-2" style={{ background: suave(cor, 14), border: `1px solid ${suave(cor, 40)}` }} data-testid="aviso-programa-atual">
          <span className="font-bold">{primeiro} já treina “{atual.blocoNome}”</span>
          {atual.semanasTotais && atual.semanaNumero ? ` (semana ${atual.semanaNumero} de ${atual.semanasTotais})` : ""}. Atribuir este programa troca o treino atual.
          {ciclo && " O ciclo de periodização em andamento termina; para manter a progressão, monte o novo ciclo pelo assistente."}
        </div>
      )}
      {avisos.length > 0 && (
        <ul className="mt-2 space-y-1.5" data-testid="avisos-encaixe">
          {avisos.map((a) => (
            <li key={a.texto} className="text-apoio leading-snug flex gap-2">
              <span aria-hidden="true" className="font-extrabold" style={{ color: a.tipo === "atencao" ? cor : "rgb(var(--cor-texto-2))" }}>•</span>
              <span>{a.texto}</span>
            </li>
          ))}
        </ul>
      )}
      <AdaptarTreino alunoId={alunoId} dias={diasBase} trocas={trocas} onTrocas={onTrocas} />
      {extras && <ExtrasDoSistema alunoId={alunoId} perfil={diag?.perfil} {...extras} />}
      <Link to={`/treinador/alunos/${alunoId}/gerar-plano`} className="mt-3 flex items-center gap-2 min-h-[44px] text-apoio font-bold text-marca-texto" data-testid="ir-periodizacao">
        <IconCalendar size={16} /> Prefere montar uma periodização? Monte o ciclo completo com o assistente
      </Link>
    </Recolhe>
  );
}
