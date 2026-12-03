import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "./useAuth";
import { apiGet, apiPost } from "../lib/api";
import { hojeISO } from "../lib/format";
import {
  demoAlunos,
  demoPeriodos,
  demoNotificacoes,
  demoPagamentos,
  demoPendencias,
  demoHRSessions,
  demoTreinadoresAdmin,
  demoAdminStats,
  demoExercicios,
  demoTreinosTemplates,
  demoTreinoAtribuido,
  demoRevisoesVideo,
  demoTreinoAtual,
  demoTrocarDia,
  demoRecados,
} from "../lib/demoData";

function useResource(demoValue, fetcher, deps) {
  const { isDemo } = useAuth();
  const [data, setData] = useState(isDemo ? (typeof demoValue === "function" ? demoValue() : demoValue) : null);
  const [loading, setLoading] = useState(!isDemo);
  const [error, setError] = useState(null);
  const ultimaRequisicao = useRef(0);

  // `silent` = recarregar sem trocar a lista por spinner (usado depois de
  // curtir, duplicar, resolver...). Sem isso a lista sumia e a rolagem pulava.
  const load = useCallback(async (silent = false) => {
    if (isDemo) {
      setData(typeof demoValue === "function" ? demoValue() : demoValue);
      setLoading(false);
      return;
    }
    const id = ++ultimaRequisicao.current;
    if (!silent) setLoading(true);
    setError(null);
    try {
      const resultado = await fetcher();
      if (id === ultimaRequisicao.current) setData(resultado);
    } catch (err) {
      if (id === ultimaRequisicao.current) setError(err.message || "Erro ao carregar.");
    } finally {
      if (id === ultimaRequisicao.current) setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    load();
  }, [load]);

  const refetch = useCallback(() => load(true), [load]);
  const reload = useCallback(() => load(false), [load]); // com spinner — para "Tentar de novo"

  return { data, loading, error, refetch, reload };
}

export function useAlunos() {
  const r = useResource(demoAlunos, async () => (await apiGet("/api/alunos")).alunos, []);
  return r;
}

export function useAlertas() {
  return useResource([], async () => (await apiGet("/api/alertas")).alertas, []);
}

export function usePeriodos(alunoId) {
  return useResource(
    demoPeriodos,
    async () => (await apiGet(`/api/periodos${alunoId ? `?alunoId=${alunoId}` : ""}`)).periodos,
    [alunoId]
  );
}

export function useNotificacoes() {
  return useResource(demoNotificacoes, async () => (await apiGet("/api/notificacoes")).notificacoes, []);
}

export function usePagamentos() {
  const { role } = useAuth();
  return useResource(
    role === "treinador" ? demoPendencias : demoPagamentos,
    async () => {
      const res = await apiGet("/api/pagamentos");
      return role === "treinador" ? res.pendencias : res.pagamentos;
    },
    [role]
  );
}

// Financeiro do treinador: pendências e últimos pagos.
export function useFinanceiro() {
  return useResource(
    { pendencias: demoPendencias, pagos: [], resumo: { recebidoMes: 45000, aReceber: 15000, atrasado: 15000, qtdAtrasadas: 1 } },
    async () => {
      const r = await apiGet("/api/pagamentos");
      return { pendencias: r.pendencias || [], pagos: r.pagos || [], resumo: r.resumo || null };
    },
    []
  );
}

// Pagamentos do aluno + chave Pix do treinador dele (tela Pagamentos).
export function usePagamentosAluno() {
  return useResource(
    { pagamentos: demoPagamentos, pix: null },
    async () => {
      const r = await apiGet("/api/pagamentos");
      return { pagamentos: r.pagamentos || [], pix: r.pix || null };
    },
    []
  );
}

// Números da semana do aluno logado (dias treinados, sequência, cardio, peso).
export function useResumo() {
  return useResource(
    { semana: { diasTreinados: 2, datasTreinadas: [hojeISO(-1), hojeISO(-2)], series: 18, volumeKg: 5400, cardioSessoes: 1, cardioKcal: 320, cardioMinutos: 35, diasSemanaAnterior: 3, volumeAnteriorKg: 5100 }, semanasSeguidas: 3, totalSessoes: 14, totalSessoes120d: 14, peso: { atual: 78.4, anterior: 79.1 } },
    async () => apiGet("/api/resumo"),
    []
  );
}

// Primeiros passos do treinador (calculado no servidor).
export function useChecklist() {
  return useResource(
    { identidade: false, pix: false, alunos: 0, convitesPendentes: 0, treinoAtribuido: false, cobranca: false },
    async () => apiGet("/api/checklist"),
    []
  );
}

export function useHRSessions(alunoId) {
  return useResource(
    demoHRSessions,
    async () => (await apiGet(`/api/hr-sessions${alunoId ? `?alunoId=${alunoId}` : ""}`)).sessoes,
    [alunoId]
  );
}

export function useCurtir() {
  const { isDemo } = useAuth();
  return useCallback(
    async (notificacaoId) => {
      if (isDemo) return { curtido: true };
      return apiPost("/api/notificacoes/curtir", { notificacaoId });
    },
    [isDemo]
  );
}

export function useEnviarCheckin() {
  const { isDemo } = useAuth();
  return useCallback(
    async (payload) => {
      if (isDemo) return { success: true };
      return apiPost("/api/checkin", payload);
    },
    [isDemo]
  );
}

// --- Unificação: admin + prescrição de treino ---

export function useAdminTreinadores() {
  return useResource(
    demoTreinadoresAdmin,
    async () => (await apiGet("/api/admin/treinadores")).treinadores,
    []
  );
}

export function useAdminStats() {
  const { isDemo } = useAuth();
  const [stats, setStats] = useState(isDemo ? demoAdminStats : null);
  useEffect(() => {
    if (isDemo) {
      setStats(demoAdminStats);
      return;
    }
    apiGet("/api/admin/treinadores").then((r) => setStats({ ...r.stats, funil: r.funil || [] })).catch(() => setStats(null));
  }, [isDemo]);
  return stats;
}

export function useInviteTreinador() {
  const { isDemo } = useAuth();
  return useCallback(
    async (payload) => {
      if (isDemo) return { success: true, link: "https://exemplo.com/link-demo" };
      return apiPost("/api/admin/invite-treinador", payload);
    },
    [isDemo]
  );
}

export function useExercicios() {
  return useResource(demoExercicios, async () => (await apiGet("/api/exercicios")).exercicios, []);
}

export function useTreinosTemplates() {
  return useResource(demoTreinosTemplates, async () => (await apiGet("/api/treinos-templates")).templates, []);
}

export function useDuplicarTemplate() {
  const { isDemo } = useAuth();
  return useCallback(
    async (id) => {
      if (isDemo) return { success: true };
      return apiPost(`/api/treinos-templates?duplicar=${id}`, {});
    },
    [isDemo]
  );
}

export function useTreinoAtribuido(alunoId) {
  return useResource(
    demoTreinoAtual,
    async () => (await apiGet(`/api/treinos-atribuidos${alunoId ? `?alunoId=${alunoId}` : ""}`)).treino,
    [alunoId]
  );
}

// Última sessão de cada exercício do aluno logado: { [nome]: { data, series } }.
export function useHistoricoTreino() {
  return useResource({ ultimas: {}, sugestoes: {} }, async () => {
    const r = await apiGet("/api/treinos-atribuidos?acao=historico");
    return { ultimas: r.ultimas || {}, sugestoes: r.sugestoes || {} };
  }, []);
}

export function useAtribuirTreino() {
  const { isDemo } = useAuth();
  return useCallback(
    async (payload) => {
      if (isDemo) return { success: true };
      return apiPost("/api/treinos-atribuidos", payload);
    },
    [isDemo]
  );
}

export function useMarcarSerie() {
  const { isDemo } = useAuth();
  return useCallback(
    async (payload) => {
      if (isDemo) return { success: true };
      return apiPost("/api/treinos-atribuidos?acao=marcar-serie", payload);
    },
    [isDemo]
  );
}

export function useConcluirExercicio() {
  const { isDemo } = useAuth();
  return useCallback(
    async (exercicioId) => {
      if (isDemo) return { success: true };
      return apiPost("/api/treinos-atribuidos?acao=concluir-exercicio", { exercicioId });
    },
    [isDemo]
  );
}

// Programa com vários dias: o aluno escolhe o dia ({ diaIndex }) ou avança para o próximo.
export function useTrocarDia() {
  const { isDemo } = useAuth();
  return useCallback(
    async (diaIndex) => {
      if (isDemo) return demoTrocarDia(diaIndex);
      return apiPost("/api/treinos-atribuidos?acao=trocar-dia", { diaIndex });
    },
    [isDemo]
  );
}

export function useProximoDia() {
  const { isDemo } = useAuth();
  return useCallback(async () => {
    if (isDemo) return demoTrocarDia(null);
    return apiPost("/api/treinos-atribuidos?acao=proximo-dia", {});
  }, [isDemo]);
}

// Começa uma nova sessão do mesmo treino (zera o progresso do dia).
export function useReiniciarTreino() {
  const { isDemo } = useAuth();
  return useCallback(async () => {
    if (isDemo) return { success: true };
    return apiPost("/api/treinos-atribuidos?acao=reiniciar", {});
  }, [isDemo]);
}

// Recado em vídeo do treinador: o aluno recebe os que valem para ele; o treinador, os que publicou.
export function useRecados() {
  return useResource(demoRecados, async () => apiGet("/api/recados"), []);
}

export function useRecadoAcoes() {
  const { isDemo } = useAuth();
  return {
    marcarVisto: useCallback(async (id) => (isDemo ? { success: true } : apiPost(`/api/recados?acao=visto&id=${encodeURIComponent(id)}`, {})), [isDemo]),
    linkDoArquivo: useCallback(async (id) => (isDemo ? { url: null } : apiGet(`/api/recados?acao=url&id=${encodeURIComponent(id)}`)), [isDemo]),
  };
}

export function useRevisoesVideo() {
  return useResource(demoRevisoesVideo, async () => (await apiGet("/api/revisoes-video")).revisoes, []);
}

export function useEnviarVideo() {
  const { isDemo } = useAuth();
  return useCallback(
    async (exercicioNome, videoPath) => {
      if (isDemo) return { success: true };
      return apiPost("/api/revisoes-video", { exercicioNome, videoPath });
    },
    [isDemo]
  );
}

export function useResolverRevisao() {
  const { isDemo } = useAuth();
  return useCallback(
    async (id, status, comentario) => {
      if (isDemo) return { success: true };
      return apiPost("/api/revisoes-video?acao=resolver", { id, status, comentario });
    },
    [isDemo]
  );
}

export function useCriarPeriodizacao() {
  const { isDemo } = useAuth();
  return useCallback(
    async (payload) => {
      if (isDemo) return { success: true, id: "demo-proposta" };
      return apiPost("/api/propostas-periodizacao", payload);
    },
    [isDemo]
  );
}

export function useAprovarPeriodizacao() {
  const { isDemo } = useAuth();
  return useCallback(
    async (id) => {
      if (isDemo) return { success: true };
      return apiPost("/api/propostas-periodizacao?acao=aprovar", { id });
    },
    [isDemo]
  );
}

// Ação genérica de escrita: no modo demonstração não chama a API.
// Uso: const post = useApiPost(); await post("/api/...", corpo);
export function useApiPost() {
  const { isDemo } = useAuth();
  return useCallback(
    async (path, body) => {
      if (isDemo) return { success: true, id: "demo", link: "https://exemplo.com/link-demo" };
      return apiPost(path, body);
    },
    [isDemo]
  );
}
