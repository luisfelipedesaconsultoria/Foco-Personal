import { useCallback, useMemo } from "react";
import { useAuth } from "./useAuth";
import { apiPost } from "../lib/api";
import { useProgresso, useResumoDe, useTreinoAtribuido, useNotificacoes } from "./useData";
import { fasesDaJornada } from "../lib/jornadaVisivel";
import { montarResultados } from "../lib/resultados";

// Relatório de resultados (e a jornada que ele usa): lê o que o app já tem e monta a página; o personal aprova em 1 toque.

export const DESTINO_RESULTADOS = "/aluno/resultados";

// O ciclo da periodização do aluno (vazio quando não há ciclo, como no aluno avulso).
export function useJornada(alunoId) {
  const treino = useTreinoAtribuido(alunoId);
  const ciclo = treino.data?.programa?.periodizacao?.ciclo;
  const jornada = useMemo(() => fasesDaJornada(ciclo), [ciclo]);
  return { jornada, carregando: treino.loading };
}

// Tudo do relatório de uma vez: `alunoId` é do personal olhando um aluno; o aluno não passa nada.
export function useResultados(aluno, alunoId) {
  const progresso = useProgresso(alunoId);
  const resumo = useResumoDe(alunoId);
  const { jornada, carregando: carregandoJornada } = useJornada(alunoId);
  const carregando = progresso.loading || resumo.loading || carregandoJornada;
  const erro = progresso.error || resumo.error || null;
  const resultados = useMemo(
    () => (aluno && !carregando && !erro ? montarResultados({ aluno, progresso: progresso.data, resumo: resumo.data, jornada }) : null),
    [aluno, carregando, erro, progresso.data, resumo.data, jornada]
  );
  return { resultados, carregando, erro, recarregar: progresso.reload };
}

// Aprovar e enviar: o servidor monta o aviso com a frase do próprio relatório. Na demonstração, só simula.
export function useAprovarResultados() {
  const { isDemo } = useAuth();
  return useCallback(async (alunoId) => (isDemo ? { success: true } : apiPost("/api/progresso?acao=aprovar", { alunoId })), [isDemo]);
}

// Do lado do aluno: o último aviso de relatório de resultados que o personal aprovou (ou null).
export function useResultadosEnviados() {
  const { data } = useNotificacoes();
  return useMemo(() => (data || []).filter((n) => n.destino === DESTINO_RESULTADOS).sort((a, b) => (a.enviadoEm < b.enviadoEm ? 1 : -1))[0] || null, [data]);
}
