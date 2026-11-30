import { useCallback, useEffect, useState } from "react";
import { useAuth } from "./useAuth";
import { apiGet, apiPost } from "../lib/api";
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
} from "../lib/demoData";

function useResource(demoValue, fetcher, deps) {
  const { isDemo } = useAuth();
  const [data, setData] = useState(isDemo ? demoValue : null);
  const [loading, setLoading] = useState(!isDemo);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    if (isDemo) {
      setData(demoValue);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      setData(await fetcher());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    load();
  }, [load]);

  return { data, loading, error, refetch: load };
}

export function useAlunos() {
  const r = useResource(demoAlunos, async () => (await apiGet("/api/alunos")).alunos, []);
  return r;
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
    apiGet("/api/admin/treinadores").then((r) => setStats(r.stats)).catch(() => setStats(null));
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
    demoTreinoAtribuido,
    async () => (await apiGet(`/api/treinos-atribuidos${alunoId ? `?alunoId=${alunoId}` : ""}`)).treino,
    [alunoId]
  );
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

export function useRevisoesVideo() {
  return useResource(demoRevisoesVideo, async () => (await apiGet("/api/revisoes-video")).revisoes, []);
}

export function useEnviarVideo() {
  const { isDemo } = useAuth();
  return useCallback(
    async (exercicioNome) => {
      if (isDemo) return { success: true };
      return apiPost("/api/revisoes-video", { exercicioNome });
    },
    [isDemo]
  );
}

export function useResolverRevisao() {
  const { isDemo } = useAuth();
  return useCallback(
    async (id, status) => {
      if (isDemo) return { success: true };
      return apiPost("/api/revisoes-video?acao=resolver", { id, status });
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
