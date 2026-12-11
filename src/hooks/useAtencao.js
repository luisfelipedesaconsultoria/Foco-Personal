import { useMemo } from "react";
import { useAlunos, useAlertas, useFinanceiro, useRevisoesVideo, useCaixa, useAjustesResumo, useCuidados } from "./useData";
import { hojeLocal } from "../lib/agendaUi";
import { montarItensAlunos, resumoAtencao, totalAtencao } from "../lib/atencao";

// Tudo o que pede o personal, calculado uma vez no layout e repartido entre Hoje, Atenção e o menu (selo).
export function useAtencao() {
  const rAlunos = useAlunos();
  const rAlertas = useAlertas();
  const rFin = useFinanceiro();
  const rRev = useRevisoesVideo();
  const rCaixa = useCaixa();
  const rAjustes = useAjustesResumo();
  const rCuidados = useCuidados();

  const carregando = [rAlunos, rAlertas, rFin, rRev, rCaixa].some((r) => r.loading && r.data == null);
  const novidades = rCaixa.data?.naoLidos || 0;
  const videos = (rRev.data || []).filter((r) => r.status === "pendente").length;
  // Decisões (aumento para aprovar, dor) e avisos (volta de pausa, treino parado, fim de ciclo): os dois pedem o personal.
  const ajustes = (rAjustes.data?.pendentes || 0) + (rAjustes.data?.avisos || 0);
  const hojeIso = hojeLocal();

  const itensAlunos = useMemo(
    () => montarItensAlunos({ alertas: rAlertas.data || [], pendencias: rFin.data?.pendencias || [], alunos: rAlunos.data || [], hojeIso }),
    [rAlertas.data, rFin.data, rAlunos.data, hojeIso]
  );
  const cuidados = rCuidados.data || [];
  // Quem se cadastrou sozinho com o código e espera o personal aprovar.
  const aguardando = (rAlunos.data || []).filter((a) => a.status === "aguardando");
  const base = { itensAlunos, novidades, videos, ajustes, cuidados: cuidados.length, aguardando: aguardando.length };

  const refetch = () => {
    rAlunos.refetch();
    rAlertas.refetch();
    rFin.refetch();
    rRev.refetch();
    rCaixa.refetch();
    rAjustes.refetch();
    rCuidados.refetch();
  };

  return {
    carregando,
    itensAlunos,
    novidades,
    videos,
    ajustes,
    cuidados,
    aguardando,
    recarregarAlunos: () => rAlunos.refetch(true),
    agirCuidado: rCuidados.agir,
    total: totalAtencao(base),
    resumo: resumoAtencao(base),
    alunos: rAlunos.data || [],
    financeiro: rFin.data || null,
    refetch,
  };
}
